import { beforeEach, describe, expect, it, vi } from 'vitest';

const getCalculatorTemplateByIdMock = vi.fn();
vi.mock('@/modules/knowledge-repository/service/content-service', () => ({
  getCalculatorTemplateById: (...args: unknown[]) => getCalculatorTemplateByIdMock(...args),
  getAllCalculatorTemplates: vi.fn(),
}));

const { runCalculator, CalculatorValidationError } = await import(
  '@/modules/calculator/service/calculator-template-service'
);

const roiTemplate = {
  id: 'calc_roi_standard',
  inputsSchemaJson: {
    totalInvestment: { type: 'currency', label: 'Total Investment', required: true },
    annualBenefit: { type: 'currency', label: 'Annual Benefit', required: true },
    projectDurationYears: { type: 'number', label: 'Duration', required: true, default: 3 },
    discountRate: { type: 'percentage', label: 'Discount Rate', required: false, default: 10 },
  },
  formulaJson: {
    netBenefit: 'annualBenefit * projectDurationYears - totalInvestment',
    roi: '((annualBenefit * projectDurationYears - totalInvestment) / totalInvestment) * 100',
    paybackMonths: '(totalInvestment / annualBenefit) * 12',
  },
};

describe('calculator-template-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('runCalculator produces correct ROI for known inputs', async () => {
    getCalculatorTemplateByIdMock.mockResolvedValue(roiTemplate);

    const result = await runCalculator(
      'calc_roi_standard',
      { totalInvestment: 500000, annualBenefit: 200000, projectDurationYears: 3 },
      'USD',
    );

    // netBenefit = 200000*3 - 500000 = 100000; roi = (100000/500000)*100 = 20
    expect(result.outputsJson.netBenefit).toBe(100000);
    expect(result.outputsJson.roi).toBe(20);
    expect(result.outputsJson.paybackMonths).toBeCloseTo(30, 5);
    expect(result.investmentLow).toBe(500000);
  });

  it('runCalculator throws VALIDATION_FAILED for missing required input', async () => {
    getCalculatorTemplateByIdMock.mockResolvedValue(roiTemplate);

    await expect(runCalculator('calc_roi_standard', {}, 'USD')).rejects.toThrow(CalculatorValidationError);
    await expect(runCalculator('calc_roi_standard', {}, 'USD')).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('runCalculator does not throw when a required field has a numeric default', async () => {
    getCalculatorTemplateByIdMock.mockResolvedValue(roiTemplate);

    // projectDurationYears is required but has default: 3, so omitting it must not throw
    await expect(
      runCalculator('calc_roi_standard', { totalInvestment: 100000, annualBenefit: 50000 }, 'USD'),
    ).resolves.toBeDefined();
  });

  it('formula steps are evaluated in order and later steps can reference earlier ones', async () => {
    getCalculatorTemplateByIdMock.mockResolvedValue({
      id: 'multi_step',
      inputsSchemaJson: { base: { type: 'number', label: 'Base', required: true } },
      formulaJson: { step1Result: 'base * 2', step2Result: 'step1Result + 10' },
    });

    const result = await runCalculator('multi_step', { base: 100 }, 'USD');

    expect(result.outputsJson.step1Result).toBe(200);
    expect(result.outputsJson.step2Result).toBe(210);
  });
});
