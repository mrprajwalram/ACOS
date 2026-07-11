import { beforeEach, describe, expect, it, vi } from 'vitest';

const sendMock = vi.fn();
vi.mock('@/lib/workflow/inngest', () => ({ inngest: { send: (...args: unknown[]) => sendMock(...args) } }));

const getRiskAnalysesForEngagementMock = vi.fn();
const getLatestRiskAnalysisMock = vi.fn();
vi.mock('@/modules/risk-of-inaction/repository/risk-repository', () => ({
  riskRepository: {
    saveRiskAnalysis: vi.fn(),
    getRiskAnalysesForEngagement: (...args: unknown[]) => getRiskAnalysesForEngagementMock(...args),
    getLatestRiskAnalysis: (...args: unknown[]) => getLatestRiskAnalysisMock(...args),
  },
}));

const { riskAssessmentService } = await import('@/modules/risk-of-inaction/service/risk-assessment-service');

const sampleRow = {
  id: 'risk_1',
  riskSummary: 'summary',
  valueAtRiskLow: 1_000_000,
  valueAtRiskHigh: 5_000_000,
  currency: 'USD',
  riskScore: 72,
  riskCategoriesJson: [{ category: 'revenue' as const, severity: 'high' as const, rationale: 'r' }],
  partialTransformationRisksJson: ['risk 1'],
  status: 'GENERATED' as const,
  version: '1',
  generatedAt: new Date('2026-01-01'),
};

describe('risk-assessment-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('triggerRiskAnalysis sends the risk-view.generate event with the correct data', async () => {
    sendMock.mockResolvedValue({ ids: ['run_1'] });

    const result = await riskAssessmentService.triggerRiskAnalysis('eng_1', 'tenant_1', 'user_1', 3);

    expect(sendMock).toHaveBeenCalledWith({
      name: 'aidea/risk-view.generate',
      data: { engagementId: 'eng_1', tenantId: 'tenant_1', triggeredBy: 'user_1', timeHorizonYears: 3 },
    });
    expect(result).toEqual({ workflowRunId: 'run_1' });
  });

  it('getLatestRiskAnalysis returns null when no row exists', async () => {
    getLatestRiskAnalysisMock.mockResolvedValue(null);

    const result = await riskAssessmentService.getLatestRiskAnalysis('eng_1', 'tenant_1');

    expect(result).toBeNull();
  });

  it('getLatestRiskAnalysis maps the row into the domain result shape', async () => {
    getLatestRiskAnalysisMock.mockResolvedValue(sampleRow);

    const result = await riskAssessmentService.getLatestRiskAnalysis('eng_1', 'tenant_1');

    expect(result?.riskCategories).toEqual(sampleRow.riskCategoriesJson);
    expect(result?.valueAtRiskLow).toBe(1_000_000);
  });

  it('getRiskAnalysesForEngagement maps every row', async () => {
    getRiskAnalysesForEngagementMock.mockResolvedValue([sampleRow]);

    const result = await riskAssessmentService.getRiskAnalysesForEngagement('eng_1', 'tenant_1');

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe('risk_1');
  });
});
