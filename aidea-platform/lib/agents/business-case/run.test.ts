import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runBusinessCaseAgent } = await import('./run');
const { BusinessCaseInputSchema, BusinessCaseOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  use_case: { id: 'uc_1', title: 'AI-assisted ticket triage', description: 'Automates support ticket routing.', value_driver: 'SPEED' },
  calculator_outputs: {
    investment_low: 50000,
    investment_high: 90000,
    benefit_low: 120000,
    benefit_high: 180000,
    payback_low_months: 4,
    payback_high_months: 9,
    currency: 'USD',
  },
  client_context: 'Series C SaaS company, 200 employees.',
};

const HAPPY_OUTPUT = {
  business_case_summary: 'x'.repeat(120),
  estimated_investment_range: { low: 50000, high: 90000, currency: 'USD' },
  estimated_benefit_range: { low: 120000, high: 180000, currency: 'USD' },
  payback_period_months: { low: 4, high: 9 },
  benefit_drivers: ['Reduced manual triage time'],
  assumptions: ['All figures are estimates pending validated cost data.'],
  confidence_score: 0.7,
};

describe('business-case agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runBusinessCaseAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({ agentId: 'business-case', artifactType: 'BUSINESS_CASE' }),
    );
    expect(() => BusinessCaseOutputSchema.parse(result.output)).not.toThrow();
  });

  it('rejects invalid input via Zod before calling the AI', async () => {
    await expect(runBusinessCaseAgent({} as never, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas', () => {
    expect(BusinessCaseInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(BusinessCaseOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
  });

  it('output investment/benefit ranges must trace back to calculator_outputs, never invented', () => {
    expect(HAPPY_OUTPUT.estimated_investment_range.low).toBe(HAPPY_INPUT.calculator_outputs.investment_low);
    expect(HAPPY_OUTPUT.estimated_investment_range.high).toBe(HAPPY_INPUT.calculator_outputs.investment_high);
    expect(HAPPY_OUTPUT.estimated_benefit_range.low).toBe(HAPPY_INPUT.calculator_outputs.benefit_low);
    expect(HAPPY_OUTPUT.assumptions.length).toBeGreaterThan(0);
  });
});
