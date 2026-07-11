import { beforeEach, describe, expect, it, vi } from 'vitest';

const sendMock = vi.fn();
vi.mock('@/lib/workflow/inngest', () => ({ inngest: { send: (...args: unknown[]) => sendMock(...args) } }));

const saveBlueprintMock = vi.fn();
vi.mock('@/modules/blueprint/repository/blueprint-repository', () => ({
  blueprintRepository: { saveBlueprint: (...args: unknown[]) => saveBlueprintMock(...args), getLatestBlueprintForEngagement: vi.fn() },
}));

const saveRoadmapItemsMock = vi.fn();
vi.mock('@/modules/blueprint/repository/roadmap-item-repository', () => ({
  roadmapItemRepository: {
    saveRoadmapItems: (...args: unknown[]) => saveRoadmapItemsMock(...args),
    getRoadmapItemsForEngagement: vi.fn(),
    updateRoadmapItemHorizon: vi.fn(),
  },
}));

const { blueprintService } = await import('@/modules/blueprint/service/blueprint-service');

const agentOutput = {
  roadmap: [
    {
      phase: '0-90 days' as const,
      initiatives: [
        {
          title: 'Quick Win Initiative',
          related_use_case_ids: ['uc_1'],
          estimated_budget_low: 10000,
          estimated_budget_high: 20000,
          currency: 'USD',
          expected_benefits: ['Faster processing'],
          maturity_impact: { dim_ai_adoption: 8 },
          dependencies: [],
          recommended_enablers: ['CAPTAIN'],
        },
      ],
      dependencies: [],
      success_metrics: ['Metric 1'],
    },
    {
      phase: '3-6 months' as const,
      initiatives: [
        {
          title: 'Foundation Initiative',
          related_use_case_ids: ['uc_2'],
          estimated_budget_low: 50000,
          estimated_budget_high: 100000,
          currency: 'USD',
          expected_benefits: [],
          maturity_impact: { dim_data_quality: 5 },
          dependencies: [],
          recommended_enablers: [],
        },
      ],
      dependencies: [],
      success_metrics: [],
    },
  ],
  budget_estimate: { low: 60000, high: 120000, currency: 'USD' },
  governance_model: 'x'.repeat(60),
  execution_pods: ['Pod 1'],
  kpis: ['KPI 1', 'KPI 2', 'KPI 3'],
  assumptions: ['Assumption 1'],
};

describe('blueprint-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('generateBlueprint sends the blueprint.generate event with the correct data', async () => {
    sendMock.mockResolvedValue({ ids: ['run_1'] });

    const result = await blueprintService.generateBlueprint('eng_1', 'tenant_1', 'user_1', ['uc_1'], undefined, 36);

    expect(sendMock).toHaveBeenCalledWith({
      name: 'aidea/blueprint.generate',
      data: {
        engagementId: 'eng_1',
        tenantId: 'tenant_1',
        triggeredBy: 'user_1',
        selectedUseCaseIds: ['uc_1'],
        selectedScenarioId: undefined,
        timeHorizonMonths: 36,
      },
    });
    expect(result).toEqual({ workflowRunId: 'run_1' });
  });

  it('saveBlueprintFromAgentOutput maps a Quick Win phase initiative to the ZERO_TO_90_DAYS horizon', async () => {
    saveBlueprintMock.mockResolvedValue({ id: 'blueprint_1' });
    saveRoadmapItemsMock.mockResolvedValue([{ id: 'item_1' }, { id: 'item_2' }]);

    await blueprintService.saveBlueprintFromAgentOutput('eng_1', 'tenant_1', agentOutput);

    expect(saveRoadmapItemsMock).toHaveBeenCalledWith([
      expect.objectContaining({ title: 'Quick Win Initiative', horizon: 'ZERO_TO_90_DAYS' }),
      expect.objectContaining({ title: 'Foundation Initiative', horizon: 'THREE_TO_SIX_MONTHS' }),
    ]);
  });

  it('saveBlueprintFromAgentOutput persists the blueprint summary with title-only initiatives', async () => {
    saveBlueprintMock.mockResolvedValue({ id: 'blueprint_1' });
    saveRoadmapItemsMock.mockResolvedValue([]);

    await blueprintService.saveBlueprintFromAgentOutput('eng_1', 'tenant_1', agentOutput);

    expect(saveBlueprintMock).toHaveBeenCalledWith(
      expect.objectContaining({
        roadmapJson: [
          expect.objectContaining({ phase: '0-90 days', initiatives: ['Quick Win Initiative'] }),
          expect.objectContaining({ phase: '3-6 months', initiatives: ['Foundation Initiative'] }),
        ],
      }),
    );
  });

  it('saveBlueprintFromAgentOutput returns the blueprintId and roadmapItemIds', async () => {
    saveBlueprintMock.mockResolvedValue({ id: 'blueprint_1' });
    saveRoadmapItemsMock.mockResolvedValue([{ id: 'item_1' }, { id: 'item_2' }]);

    const result = await blueprintService.saveBlueprintFromAgentOutput('eng_1', 'tenant_1', agentOutput);

    expect(result).toEqual({ blueprintId: 'blueprint_1', roadmapItemIds: ['item_1', 'item_2'] });
  });
});
