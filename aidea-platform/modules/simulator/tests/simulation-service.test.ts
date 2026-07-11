import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthContext } from '@/lib/auth';

const auditMock = vi.fn();
vi.mock('@/lib/utils/audit', () => ({ logAuditEvent: (...args: unknown[]) => auditMock(...args) }));

const getLatestMaturityScoreMock = vi.fn();
vi.mock('@/modules/maturity-index/repository/maturity-repository', () => ({
  maturityRepository: { getLatestMaturityScore: (...args: unknown[]) => getLatestMaturityScoreMock(...args) },
}));

const getAssessmentRunMock = vi.fn();
vi.mock('@/modules/assessment/service/assessment-run-service', () => ({
  getAssessmentRun: (...args: unknown[]) => getAssessmentRunMock(...args),
}));

const getDimensionsByTemplateIdMock = vi.fn();
vi.mock('@/modules/knowledge-repository/service/content-service', () => ({
  getDimensionsByTemplateId: (...args: unknown[]) => getDimensionsByTemplateIdMock(...args),
}));

const getInitiativesByIdsMock = vi.fn();
const createScenarioRepoMock = vi.fn();
const listScenariosForEngagementMock = vi.fn();
const getScenarioMock = vi.fn();
vi.mock('@/modules/simulator/repository/simulation-repository', () => ({
  simulationRepository: {
    getInitiativesByIds: (...args: unknown[]) => getInitiativesByIdsMock(...args),
    createScenario: (...args: unknown[]) => createScenarioRepoMock(...args),
    listScenariosForEngagement: (...args: unknown[]) => listScenariosForEngagementMock(...args),
    getScenario: (...args: unknown[]) => getScenarioMock(...args),
  },
}));

const runSimulationAgentMock = vi.fn();
vi.mock('@/lib/agents/simulation/run', () => ({
  runSimulationAgent: (...args: unknown[]) => runSimulationAgentMock(...args),
}));

const { simulationService } = await import('@/modules/simulator/service/simulation-service');

function mockAuthContext(role: AuthContext['role'] = 'CONSULTANT'): AuthContext {
  return { userId: 'user_1', clerkUserId: 'clerk_1', tenantId: 'tenant_1', role, orgId: 'org_1' };
}

const dimensions = [
  { id: 'dim_ai_adoption', weight: 1 },
  { id: 'dim_eng_productivity', weight: 1 },
];

function setUpHappyPath() {
  getLatestMaturityScoreMock.mockResolvedValue({
    assessmentRunId: 'run_1',
    overallScore: 50,
    maturityBand: 'Product 2.0',
    dimensionScoresJson: { dim_ai_adoption: 40, dim_eng_productivity: 60 },
  });
  getAssessmentRunMock.mockResolvedValue({ assessmentTemplateId: 'template_1' });
  getDimensionsByTemplateIdMock.mockResolvedValue(dimensions);
}

describe('simulation-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calculateUplift throws MATURITY_SCORE_REQUIRED when no score exists', async () => {
    getLatestMaturityScoreMock.mockResolvedValue(null);

    await expect(simulationService.calculateUplift('eng_1', ['i1'], 'tenant_1')).rejects.toMatchObject({
      code: 'MATURITY_SCORE_REQUIRED',
    });
  });

  it('calculateUplift correctly accumulates dimension uplifts across multiple initiatives', async () => {
    setUpHappyPath();
    getInitiativesByIdsMock.mockResolvedValue([
      { id: 'i1', title: 'Initiative 1', maturityImpactJson: { dim_ai_adoption: 10 }, estimatedBudgetLow: 0, estimatedBudgetHigh: 0, expectedBenefitsJson: [] },
      { id: 'i2', title: 'Initiative 2', maturityImpactJson: { dim_ai_adoption: 5, dim_eng_productivity: 8 }, estimatedBudgetLow: 0, estimatedBudgetHigh: 0, expectedBenefitsJson: [] },
    ]);

    const result = await simulationService.calculateUplift('eng_1', ['i1', 'i2'], 'tenant_1');

    expect(result.dimensionUpliftJson.dim_ai_adoption?.uplift).toBe(15);
    expect(result.dimensionUpliftJson.dim_eng_productivity?.uplift).toBe(8);
  });

  it('calculateUplift clamps scores at 100', async () => {
    getLatestMaturityScoreMock.mockResolvedValue({
      assessmentRunId: 'run_1',
      overallScore: 80,
      maturityBand: 'Product 3.0',
      dimensionScoresJson: { dim_ai_adoption: 80 },
    });
    getAssessmentRunMock.mockResolvedValue({ assessmentTemplateId: 'template_1' });
    getDimensionsByTemplateIdMock.mockResolvedValue([{ id: 'dim_ai_adoption', weight: 1 }]);
    getInitiativesByIdsMock.mockResolvedValue([
      { id: 'i1', title: 'Huge Initiative', maturityImpactJson: { dim_ai_adoption: 50 }, estimatedBudgetLow: 0, estimatedBudgetHigh: 0, expectedBenefitsJson: [] },
    ]);

    const result = await simulationService.calculateUplift('eng_1', ['i1'], 'tenant_1');

    expect(result.dimensionUpliftJson.dim_ai_adoption?.after).toBeLessThanOrEqual(100);
    expect(result.dimensionUpliftJson.dim_ai_adoption?.after).toBe(100);
  });

  it('calculateUplift clamps scores at 0 (negative uplift never goes below zero)', async () => {
    getLatestMaturityScoreMock.mockResolvedValue({
      assessmentRunId: 'run_1',
      overallScore: 20,
      maturityBand: 'Product 1.0',
      dimensionScoresJson: { dim_ai_adoption: 5 },
    });
    getAssessmentRunMock.mockResolvedValue({ assessmentTemplateId: 'template_1' });
    getDimensionsByTemplateIdMock.mockResolvedValue([{ id: 'dim_ai_adoption', weight: 1 }]);
    getInitiativesByIdsMock.mockResolvedValue([
      { id: 'i1', title: 'Negative Initiative', maturityImpactJson: { dim_ai_adoption: -50 }, estimatedBudgetLow: 0, estimatedBudgetHigh: 0, expectedBenefitsJson: [] },
    ]);

    const result = await simulationService.calculateUplift('eng_1', ['i1'], 'tenant_1');

    expect(result.dimensionUpliftJson.dim_ai_adoption?.after).toBe(0);
  });

  it('createScenario does not mutate the scores calculateUplift produced', async () => {
    setUpHappyPath();
    getInitiativesByIdsMock.mockResolvedValue([
      { id: 'i1', title: 'Initiative 1', maturityImpactJson: { dim_ai_adoption: 10 }, estimatedBudgetLow: 0, estimatedBudgetHigh: 0, expectedBenefitsJson: [] },
    ]);
    runSimulationAgentMock.mockResolvedValue({
      output: {
        expected_outcomes: [],
        operating_model_changes: [],
        risks_reduced: [],
        narrative: 'x'.repeat(120),
      },
      artifactId: 'artifact_1',
    });
    createScenarioRepoMock.mockImplementation(async (data) => ({ ...data, id: 'scenario_1', createdAt: new Date() }));

    const uplift = await simulationService.calculateUplift('eng_1', ['i1'], 'tenant_1');
    const ctx = mockAuthContext('CONSULTANT');
    const scenario = await simulationService.createScenario('eng_1', 'tenant_1', 'Test', ['i1'], 'user_1', ctx);

    expect(scenario.maturityScoreBefore).toBe(uplift.maturityScoreBefore);
    expect(scenario.maturityScoreAfter).toBe(uplift.maturityScoreAfter);
    expect(auditMock).toHaveBeenCalledWith(expect.objectContaining({ action: 'SIMULATION_CREATED' }));
  });

  it('createScenario requires CONSULTANT+ permission', async () => {
    setUpHappyPath();
    const viewerCtx = mockAuthContext('VIEWER');

    await expect(
      simulationService.createScenario('eng_1', 'tenant_1', 'Test', ['i1'], 'user_1', viewerCtx),
    ).rejects.toThrow(/cannot create simulationScenario/i);
    expect(createScenarioRepoMock).not.toHaveBeenCalled();
  });

  it('listScenarios returns multiple scenarios for the same engagement', async () => {
    listScenariosForEngagementMock.mockResolvedValue([
      { id: 's1', engagementId: 'eng_1', tenantId: 'tenant_1', name: 'S1', selectedInitiativesJson: ['i1'], maturityScoreBefore: 50, maturityScoreAfter: 60, expectedOutcomesJson: [], operatingModelChangesJson: [], risksReducedJson: [], costBenefitSummaryJson: null, createdBy: 'user_1', createdAt: new Date() },
      { id: 's2', engagementId: 'eng_1', tenantId: 'tenant_1', name: 'S2', selectedInitiativesJson: ['i2'], maturityScoreBefore: 50, maturityScoreAfter: 65, expectedOutcomesJson: [], operatingModelChangesJson: [], risksReducedJson: [], costBenefitSummaryJson: null, createdBy: 'user_1', createdAt: new Date() },
    ]);
    const ctx = mockAuthContext('CONSULTANT');

    const scenarios = await simulationService.listScenarios('eng_1', ctx);

    expect(scenarios).toHaveLength(2);
  });

  it('getBeforeAfterComparison recomputes dimension changes via calculateUplift', async () => {
    setUpHappyPath();
    getScenarioMock.mockResolvedValue({
      id: 'scenario_1',
      engagementId: 'eng_1',
      selectedInitiativesJson: ['i1'],
      maturityScoreBefore: 50,
      maturityScoreAfter: 55,
    });
    getInitiativesByIdsMock.mockResolvedValue([
      { id: 'i1', title: 'Initiative 1', maturityImpactJson: { dim_ai_adoption: 10 }, estimatedBudgetLow: 0, estimatedBudgetHigh: 0, expectedBenefitsJson: [] },
    ]);

    const comparison = await simulationService.getBeforeAfterComparison('scenario_1', 'tenant_1');

    expect(comparison.dimensionChanges.every((d) => d.scoreAfter >= d.scoreBefore)).toBe(true);
  });

  it('getBeforeAfterComparison throws NOT_FOUND when the scenario does not exist', async () => {
    getScenarioMock.mockResolvedValue(undefined);

    await expect(simulationService.getBeforeAfterComparison('missing', 'tenant_1')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
