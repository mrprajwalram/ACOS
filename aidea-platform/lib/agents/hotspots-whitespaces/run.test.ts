import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runHotspotsWhitespacesAgent } = await import('./run');
const { HotspotsWhitespacesInputSchema, HotspotsWhitespacesOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  use_cases: [{ id: 'uc_1', value_chain_stage: 'Customer Success', value_driver: 'SPEED', complexity: 'MEDIUM' }],
  pain_points: [{ business_function: 'Support', severity: 'high' }],
  maturity_scores: { dim_data: 40 },
  industry: 'SAAS',
};

const HAPPY_OUTPUT = {
  hotspots: [{ name: 'Support triage', value_leakage: 'Slow resolution drives churn risk', severity: 'high' as const }],
  whitespaces: [{ name: 'Proactive churn prevention', growth_angle: 'Predict at-risk accounts', strategic_relevance: 'high' as const }],
  heatmap: [{ area: 'Support', pain: 80, future_value: 70 }],
  assumptions: [],
};

describe('hotspots-whitespaces agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runHotspotsWhitespacesAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({ agentId: 'hotspots-whitespaces', artifactType: 'HOTSPOTS_WHITESPACES' }),
    );
    expect(() => HotspotsWhitespacesOutputSchema.parse(result.output)).not.toThrow();
  });

  it('rejects invalid input via Zod before calling the AI', async () => {
    await expect(runHotspotsWhitespacesAgent({} as never, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas, heatmap scores stay in [0,100]', () => {
    expect(HotspotsWhitespacesInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(HotspotsWhitespacesOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
    for (const cell of HAPPY_OUTPUT.heatmap) {
      expect(cell.pain).toBeGreaterThanOrEqual(0);
      expect(cell.pain).toBeLessThanOrEqual(100);
      expect(cell.future_value).toBeGreaterThanOrEqual(0);
      expect(cell.future_value).toBeLessThanOrEqual(100);
    }
  });
});
