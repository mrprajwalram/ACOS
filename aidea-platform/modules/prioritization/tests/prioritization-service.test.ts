import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthContext } from '@/lib/auth';
import { DEFAULT_SCORING_WEIGHTS } from '@/modules/prioritization/domain/types';

const auditMock = vi.fn();
vi.mock('@/lib/utils/audit', () => ({ logAuditEvent: (...args: unknown[]) => auditMock(...args) }));

vi.mock('@/lib/ai/rate-limit', () => ({ checkAiRateLimit: vi.fn().mockResolvedValue(undefined) }));

const selectMock = vi.fn();
vi.mock('@/lib/db', () => ({
  getDb: () => ({ select: selectMock }),
}));

const runPrioritizationAgentMock = vi.fn();
vi.mock('@/lib/agents/prioritization/run', () => ({
  runPrioritizationAgent: (...args: unknown[]) => runPrioritizationAgentMock(...args),
}));

const upsertUseCaseScoreMock = vi.fn();
const listForEngagementMock = vi.fn();
vi.mock('@/modules/prioritization/repository/prioritization-repository', () => ({
  useCaseScoreRepository: {
    upsertUseCaseScore: (...args: unknown[]) => upsertUseCaseScoreMock(...args),
    listForEngagement: (...args: unknown[]) => listForEngagementMock(...args),
    getScoreForUseCase: vi.fn(),
  },
}));

const getUseCaseByIdMock = vi.fn();
vi.mock('@/modules/use-case-discovery/repository/use-case-repository', () => ({
  useCaseRepository: { getUseCaseById: (...args: unknown[]) => getUseCaseByIdMock(...args) },
}));

const getEngagementMock = vi.fn();
vi.mock('@/modules/engagement/repository/engagement-repository', () => ({
  engagementRepository: { getEngagement: (...args: unknown[]) => getEngagementMock(...args) },
}));

const { prioritizationService, scoreUseCaseSync, assignPriorityBand } = await import(
  '@/modules/prioritization/service/prioritization-service'
);

function mockAuthContext(role: AuthContext['role'] = 'CONSULTANT'): AuthContext {
  return { userId: 'user_1', clerkUserId: 'clerk_1', tenantId: 'tenant_1', role, orgId: 'org_1' };
}

const highScoreCriteria = {
  businessValue: 9,
  revenueImpact: 8,
  costReduction: 7,
  marginImprovement: 6,
  customerImpact: 8,
  strategicImportance: 9,
  dataReadiness: 8,
  techReadiness: 7,
  executionComplexity: 3,
  risk: 2,
  timeToValue: 9,
};

const lowScoreCriteria = {
  businessValue: 3,
  revenueImpact: 2,
  costReduction: 2,
  marginImprovement: 2,
  customerImpact: 3,
  strategicImportance: 2,
  dataReadiness: 3,
  techReadiness: 3,
  executionComplexity: 8,
  risk: 7,
  timeToValue: 3,
};

describe('prioritization-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('scoring weights sum to exactly 1.0', () => {
    const sum = Object.values(DEFAULT_SCORING_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1.0, 5);
  });

  it('scoreUseCaseSync calculates a QUICK_WIN band for a high-scoring, low-complexity use case', () => {
    const result = scoreUseCaseSync(highScoreCriteria);
    expect(result.weightedScore).toBeGreaterThan(70);
    expect(result.priorityBand).toBe('QUICK_WIN');
  });

  it('scoreUseCaseSync respects a custom weights override, changing the weightedScore', () => {
    const defaultResult = scoreUseCaseSync(highScoreCriteria);

    // Zero out marginImprovement and techReadiness and move their weight into
    // executionComplexity — still sums to 1.0, but heavily overweights complexity.
    const customWeights = {
      ...DEFAULT_SCORING_WEIGHTS,
      marginImprovement: 0,
      techReadiness: 0,
      executionComplexity: 0.24,
    };
    expect(Object.values(customWeights).reduce((a, b) => a + b, 0)).toBeCloseTo(1.0, 5);

    const customResult = scoreUseCaseSync(highScoreCriteria, customWeights);

    // Prove the override actually changes the outcome, not just that it runs without throwing.
    expect(customResult.weightedScore).not.toBe(defaultResult.weightedScore);
    expect(customResult.weightedScore).toBeCloseTo(82.4, 2);
  });

  it('high complexity + moderate (not "high") value becomes FOUNDATION, not STRATEGIC_BET (band boundary: complexityOk gate)', () => {
    // businessValue=6 keeps `valueHigh` false (threshold is >=7), so STRATEGIC_BET's gate
    // fails even though the overall score clears 60 — this isolates the complexity gate
    // from the STRATEGIC_BET branch, which is checked first and would otherwise mask it.
    const criteria = { ...highScoreCriteria, businessValue: 6, executionComplexity: 9 };
    const result = scoreUseCaseSync(criteria);
    expect(result.priorityBand).toBe('FOUNDATION');
  });

  it('low data readiness prevents QUICK_WIN even with high score and low complexity (band boundary: dataReady gate)', () => {
    const criteria = { ...highScoreCriteria, dataReadiness: 3 };
    const result = scoreUseCaseSync(criteria);
    expect(result.priorityBand).not.toBe('QUICK_WIN');
  });

  it('DEFER band for a low-scoring use case', () => {
    const result = scoreUseCaseSync(lowScoreCriteria);
    expect(result.priorityBand).toBe('DEFER');
  });

  it('assignPriorityBand: score below 40 is always DEFER regardless of complexity', () => {
    expect(assignPriorityBand(35, { ...lowScoreCriteria, executionComplexity: 9 })).toBe('DEFER');
  });

  it('assignPriorityBand: STRATEGIC_BET is reached via the valueHigh gate even when the QUICK_WIN gate would otherwise pass on score alone', () => {
    // score (75) clears the QUICK_WIN score threshold (>=70) and dataReady is satisfied
    // (dataReadiness=8 >= 6), but executionComplexity=9 fails complexityOk (<=5), so the
    // QUICK_WIN gate (score>=70 && complexityOk && dataReady) is false as a whole. This
    // isolates STRATEGIC_BET's own gate (score>=60 && valueHigh, businessValue=8>=7) from
    // being confused with QUICK_WIN, calling assignPriorityBand directly to avoid any
    // floating-point boundary flakiness from scoreUseCaseSync's weighted-score math.
    const criteria = { ...highScoreCriteria, businessValue: 8, executionComplexity: 9 };
    expect(assignPriorityBand(75, criteria)).toBe('STRATEGIC_BET');
  });

  it('scoreUseCase requires CONSULTANT+ permission', async () => {
    const viewerCtx = mockAuthContext('VIEWER');
    await expect(
      prioritizationService.scoreUseCase('uc_1', highScoreCriteria, viewerCtx),
    ).rejects.toThrow(/cannot create useCaseScore/i);
    expect(upsertUseCaseScoreMock).not.toHaveBeenCalled();
  });

  it('scoreUseCase persists the deterministic score and band', async () => {
    getUseCaseByIdMock.mockResolvedValue({ id: 'uc_1', title: 'Test Use Case' });
    const ctx = mockAuthContext('CONSULTANT');

    const result = await prioritizationService.scoreUseCase('uc_1', highScoreCriteria, ctx);

    expect(upsertUseCaseScoreMock).toHaveBeenCalledWith(
      expect.objectContaining({ useCaseId: 'uc_1', tenantId: 'tenant_1', priorityBand: 'QUICK_WIN' }),
    );
    expect(result.title).toBe('Test Use Case');
  });

  it('generatePortfolioNarrative throws USE_CASE_SCORES_REQUIRED when no scores exist', async () => {
    listForEngagementMock.mockResolvedValue([]);
    const ctx = mockAuthContext('CONSULTANT');

    await expect(prioritizationService.generatePortfolioNarrative('eng_1', ctx)).rejects.toMatchObject({
      code: 'USE_CASE_SCORES_REQUIRED',
    });
  });

  it('generatePortfolioNarrative never lets the agent override the deterministic priorityBand', async () => {
    listForEngagementMock.mockResolvedValue([
      { useCaseId: 'uc_1', title: 'UC1', priorityBand: 'DEFER', weightedScore: 20, ...lowScoreCriteria },
    ]);
    getEngagementMock.mockResolvedValue({ scope: 'scope', objectivesJson: [] });
    runPrioritizationAgentMock.mockResolvedValue({
      output: {
        ranked_use_cases: [{ use_case_id: 'uc_1', rank: 1, priority_category: 'quick_win', rationale: 'Great ROI' }],
        portfolio_narrative: 'narrative text that is long enough',
        assumptions: [],
      },
      artifactId: 'artifact_1',
    });
    const ctx = mockAuthContext('CONSULTANT');

    const result = await prioritizationService.generatePortfolioNarrative('eng_1', ctx);

    // Even though the agent categorized this as 'quick_win', the persisted deterministic
    // band (DEFER) must be preserved — only the rationale text is merged in.
    expect(result.scoredUseCases[0]?.priorityBand).toBe('DEFER');
    expect(result.scoredUseCases[0]?.rationale).toBe('Great ROI');
    expect(result.deferred).toHaveLength(1);
    expect(result.quickWins).toHaveLength(0);
  });

  describe('getLatestNarrative', () => {
    function mockSelectChain(rows: unknown[]) {
      const limitMock = vi.fn().mockResolvedValue(rows);
      const orderByMock = vi.fn().mockReturnValue({ limit: limitMock });
      const whereMock = vi.fn().mockReturnValue({ orderBy: orderByMock });
      const fromMock = vi.fn().mockReturnValue({ where: whereMock });
      selectMock.mockReturnValue({ from: fromMock });
      return { limitMock, orderByMock, whereMock, fromMock };
    }

    it('returns null when no prioritization artifact exists', async () => {
      mockSelectChain([]);

      const result = await prioritizationService.getLatestNarrative('eng_1', 'tenant_1');

      expect(result).toBeNull();
    });

    it('returns the portfolio_narrative from the latest artifact row', async () => {
      mockSelectChain([{ outputJson: { portfolio_narrative: 'Latest narrative text' } }]);

      const result = await prioritizationService.getLatestNarrative('eng_1', 'tenant_1');

      expect(result).toBe('Latest narrative text');
    });
  });
});
