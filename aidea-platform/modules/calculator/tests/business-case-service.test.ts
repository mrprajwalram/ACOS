import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CalculatorResult } from '@/modules/calculator/service/calculator-template-service';
import type { BusinessCaseOutput } from '@/lib/agents/business-case/schema';
import type { SaveBusinessCaseInput } from '@/modules/calculator/service/business-case-service';

const createBusinessCaseMock = vi.fn();
const listBusinessCasesForEngagementMock = vi.fn();
vi.mock('@/modules/calculator/repository/calculator-repository', () => ({
  businessCaseRepository: {
    createBusinessCase: (...args: unknown[]) => createBusinessCaseMock(...args),
    listBusinessCasesForEngagement: (...args: unknown[]) => listBusinessCasesForEngagementMock(...args),
  },
}));

const { businessCaseService } = await import('@/modules/calculator/service/business-case-service');

const calculatorOutput: CalculatorResult = {
  inputsJson: { totalInvestment: 500000, annualBenefit: 200000 },
  outputsJson: { roi: 20, netBenefit: 100000 },
  investmentLow: 500000,
  investmentHigh: 500000,
  benefitLow: 200000,
  benefitHigh: 200000,
  paybackLowMonths: 30,
  paybackHighMonths: 30,
  currency: 'USD',
  confidenceLevel: 0.7,
};

const agentOutput: BusinessCaseOutput = {
  business_case_summary: 'A'.repeat(120),
  estimated_investment_range: { low: 450000, high: 550000, currency: 'USD' },
  estimated_benefit_range: { low: 180000, high: 220000, currency: 'USD' },
  payback_period_months: { low: 28, high: 32 },
  benefit_drivers: ['efficiency gains'],
  assumptions: ['assumption 1'],
  confidence_score: 0.82,
};

const saveInput: SaveBusinessCaseInput = {
  engagementId: 'eng_1',
  tenantId: 'tenant_1',
  useCaseId: 'uc_1',
  calculatorTemplateId: 'calc_roi_standard',
  calculatorOutput,
  agentOutput,
  artifactId: 'artifact_1',
};

describe('business-case-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('save() maps agent output and calculator output into the repository create call', async () => {
    createBusinessCaseMock.mockResolvedValue({ id: 'bc_1', ...saveInput });

    await businessCaseService.save(saveInput);

    expect(createBusinessCaseMock).toHaveBeenCalledTimes(1);
    expect(createBusinessCaseMock).toHaveBeenCalledWith({
      engagementId: 'eng_1',
      tenantId: 'tenant_1',
      useCaseId: 'uc_1',
      calculatorTemplateId: 'calc_roi_standard',
      inputsJson: calculatorOutput.inputsJson,
      outputsJson: calculatorOutput.outputsJson,
      assumptionsJson: agentOutput.assumptions,
      investmentLow: agentOutput.estimated_investment_range.low,
      investmentHigh: agentOutput.estimated_investment_range.high,
      benefitLow: agentOutput.estimated_benefit_range.low,
      benefitHigh: agentOutput.estimated_benefit_range.high,
      currency: calculatorOutput.currency,
      paybackLowMonths: agentOutput.payback_period_months.low,
      paybackHighMonths: agentOutput.payback_period_months.high,
      narrative: agentOutput.business_case_summary,
      confidenceLevel: agentOutput.confidence_score,
      status: 'GENERATED',
      version: '1',
    });
  });

  it('save() returns whatever the repository create call resolves to', async () => {
    const persisted = { id: 'bc_1', status: 'GENERATED' };
    createBusinessCaseMock.mockResolvedValue(persisted);

    const result = await businessCaseService.save(saveInput);

    expect(result).toBe(persisted);
  });

  it('getBusinessCasesForEngagement passes through to the repository listing function', async () => {
    const rows = [{ id: 'bc_1', engagementId: 'eng_1', tenantId: 'tenant_1' }];
    listBusinessCasesForEngagementMock.mockResolvedValue(rows);

    const result = await businessCaseService.getBusinessCasesForEngagement('eng_1', 'tenant_1');

    expect(listBusinessCasesForEngagementMock).toHaveBeenCalledWith('eng_1', 'tenant_1');
    expect(result).toBe(rows);
  });
});
