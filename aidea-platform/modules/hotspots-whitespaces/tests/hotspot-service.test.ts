import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthContext } from '@/lib/auth';

const auditMock = vi.fn();
vi.mock('@/lib/utils/audit', () => ({ logAuditEvent: (...args: unknown[]) => auditMock(...args) }));

vi.mock('@/lib/ai/rate-limit', () => ({ checkAiRateLimit: vi.fn().mockResolvedValue(undefined) }));

const findFirstMock = vi.fn();
const orderByLimitMock = vi.fn();
vi.mock('@/lib/db', () => ({
  getDb: () => ({
    query: { aiArtifacts: { findFirst: findFirstMock } },
    select: () => ({
      from: () => ({
        where: () => ({
          orderBy: () => ({ limit: orderByLimitMock }),
        }),
      }),
    }),
  }),
}));

const runHotspotsAgentMock = vi.fn();
vi.mock('@/lib/agents/hotspots-whitespaces/run', () => ({
  runHotspotsWhitespacesAgent: (...args: unknown[]) => runHotspotsAgentMock(...args),
}));

const getUseCasesForEngagementMock = vi.fn();
vi.mock('@/modules/use-case-discovery/repository/use-case-repository', () => ({
  useCaseRepository: { getUseCasesForEngagement: (...args: unknown[]) => getUseCasesForEngagementMock(...args) },
}));

const getLatestMaturityScoreMock = vi.fn();
vi.mock('@/modules/maturity-index/repository/maturity-repository', () => ({
  maturityRepository: { getLatestMaturityScore: (...args: unknown[]) => getLatestMaturityScoreMock(...args) },
}));

const listPainPointsMock = vi.fn();
vi.mock('@/modules/workshop-input/repository/workshop-repository', () => ({
  workshopRepository: { listPainPointsForEngagement: (...args: unknown[]) => listPainPointsMock(...args) },
}));

const getEngagementMock = vi.fn();
vi.mock('@/modules/engagement/repository/engagement-repository', () => ({
  engagementRepository: { getEngagement: (...args: unknown[]) => getEngagementMock(...args) },
}));

const { hotspotService } = await import('@/modules/hotspots-whitespaces/service/hotspot-service');

function mockAuthContext(role: AuthContext['role'] = 'CONSULTANT'): AuthContext {
  return { userId: 'user_1', clerkUserId: 'clerk_1', tenantId: 'tenant_1', role, orgId: 'org_1' };
}

const sampleAgentOutput = {
  hotspots: [{ name: 'Order Fulfillment', value_leakage: 'Manual re-keying', severity: 'high' as const }],
  whitespaces: [{ name: 'Predictive Restocking', growth_angle: 'New revenue', strategic_relevance: 'high' as const }],
  heatmap: [{ area: 'Order Fulfillment', pain: 80, future_value: 70 }],
  assumptions: ['Assumption 1'],
};

describe('hotspot-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getEngagementMock.mockResolvedValue({ id: 'eng_1', client: { industry: 'RETAIL' } });
  });

  it('generateHotspotsAnalysis throws MATURITY_SCORE_REQUIRED when no maturity score exists', async () => {
    getLatestMaturityScoreMock.mockResolvedValue(null);
    getUseCasesForEngagementMock.mockResolvedValue([{ id: 'uc_1' }]);
    listPainPointsMock.mockResolvedValue([]);

    await expect(
      hotspotService.generateHotspotsAnalysis('eng_1', mockAuthContext()),
    ).rejects.toMatchObject({ code: 'MATURITY_SCORE_REQUIRED' });
  });

  it('generateHotspotsAnalysis throws USE_CASES_REQUIRED when no validated use cases exist', async () => {
    getLatestMaturityScoreMock.mockResolvedValue({ dimensionScoresJson: { dim_1: 50 } });
    getUseCasesForEngagementMock.mockResolvedValue([]);
    listPainPointsMock.mockResolvedValue([]);

    await expect(
      hotspotService.generateHotspotsAnalysis('eng_1', mockAuthContext()),
    ).rejects.toMatchObject({ code: 'USE_CASES_REQUIRED' });
  });

  it('generateHotspotsAnalysis returns a schema-valid mapped result on success', async () => {
    getLatestMaturityScoreMock.mockResolvedValue({ dimensionScoresJson: { dim_1: 50 } });
    getUseCasesForEngagementMock.mockResolvedValue([
      { id: 'uc_1', valueChainStage: 'FULFILLMENT', valueDriver: 'COST', complexity: 'MEDIUM' },
    ]);
    listPainPointsMock.mockResolvedValue([]);
    runHotspotsAgentMock.mockResolvedValue({ output: sampleAgentOutput, artifactId: 'artifact_1' });
    findFirstMock.mockResolvedValue({
      id: 'artifact_1',
      outputJson: sampleAgentOutput,
      assumptionsJson: sampleAgentOutput.assumptions,
      status: 'GENERATED',
      createdAt: new Date('2026-01-01'),
    });

    const result = await hotspotService.generateHotspotsAnalysis('eng_1', mockAuthContext());

    expect(result.hotspots).toEqual([{ name: 'Order Fulfillment', valueLeakage: 'Manual re-keying', severity: 'high' }]);
    expect(result.heatmap).toEqual([{ area: 'Order Fulfillment', pain: 80, futureValue: 70 }]);
    expect(auditMock).toHaveBeenCalledWith(expect.objectContaining({ action: 'AI_GENERATION_RUN' }));
  });

  it('getLatestAnalysis returns null when no artifact exists', async () => {
    orderByLimitMock.mockResolvedValue([]);

    const result = await hotspotService.getLatestAnalysis('eng_1', 'tenant_1');

    expect(result).toBeNull();
  });

  it('getLatestAnalysis maps the latest artifact row', async () => {
    orderByLimitMock.mockResolvedValue([
      {
        id: 'artifact_1',
        outputJson: sampleAgentOutput,
        assumptionsJson: sampleAgentOutput.assumptions,
        status: 'GENERATED',
        createdAt: new Date('2026-01-01'),
      },
    ]);

    const result = await hotspotService.getLatestAnalysis('eng_1', 'tenant_1');

    expect(result?.artifactId).toBe('artifact_1');
    expect(result?.whitespaces).toEqual([{ name: 'Predictive Restocking', growthAngle: 'New revenue', strategicRelevance: 'high' }]);
  });
});
