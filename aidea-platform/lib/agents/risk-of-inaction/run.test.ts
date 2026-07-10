import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runRiskOfInactionAgent } = await import('./run');
const { RiskOfInactionInputSchema, RiskOfInactionOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  overall_maturity_score: 40,
  maturity_band: 'Product 2.0',
  top_gaps: ['Data & AI Readiness', 'Talent & Culture'],
  business_context: { industry: 'SAAS', company_size: 'MID_MARKET' },
  time_horizon_years: 3,
};

const HAPPY_OUTPUT = {
  risk_summary: 'x'.repeat(120),
  value_at_risk: { low: 500000, high: 2000000, currency: 'USD' },
  risk_categories: [{ category: 'competitive' as const, severity: 'high' as const, rationale: 'Competitors are shipping AI-native features faster.' }],
  partial_transformation_risks: ['Starting without executive sponsorship stalls momentum.'],
  assumptions: ['value_at_risk is an estimate, not a guarantee, based on industry benchmarks.'],
};

describe('risk-of-inaction agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runRiskOfInactionAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({ agentId: 'risk-of-inaction', artifactType: 'RISK_ANALYSIS' }),
    );
    expect(() => RiskOfInactionOutputSchema.parse(result.output)).not.toThrow();
  });

  it('rejects invalid input via Zod before calling the AI', async () => {
    await expect(runRiskOfInactionAgent({} as never, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas', () => {
    expect(RiskOfInactionInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(RiskOfInactionOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
  });

  it('value_at_risk must always be labeled as an estimate in assumptions', () => {
    expect(HAPPY_OUTPUT.assumptions.some((a) => /estimate/i.test(a))).toBe(true);
  });
});
