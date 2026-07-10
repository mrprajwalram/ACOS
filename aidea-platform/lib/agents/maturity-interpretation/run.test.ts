import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runMaturityInterpretationAgent } = await import('./run');
const { MaturityInterpretationInputSchema, MaturityInterpretationOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  overall_score: 80,
  maturity_band: 'Product 4.0',
  dimension_scores: { dim_strategy: 90, dim_data: 60 },
  persona_divergence: [
    {
      dimension_id: 'dim_data',
      divergence_level: 'HIGH' as const,
      scores: [
        { persona: 'CTO', score: 80 },
        { persona: 'CFO', score: 40 },
      ],
    },
  ],
  evidence_refs: ['resp_1', 'resp_2'],
};

const HAPPY_OUTPUT = {
  executive_summary: 'x'.repeat(120),
  maturity_band: 'Product 4.0' as const,
  top_strengths: ['Strategy'],
  top_gaps: ['Data'],
  persona_divergence: [{ dimension: 'Data', interpretation: 'CTO and CFO diverge sharply on data maturity.' }],
  evidence_refs: ['resp_1', 'resp_2'],
  confidence_score: 0.85,
  assumptions: [],
};

const SPARSE_OUTPUT = {
  ...HAPPY_OUTPUT,
  executive_summary: 'y'.repeat(120) + ' Limited evidence was available for this assessment.',
  evidence_refs: [] as string[],
  confidence_score: 0.4,
  assumptions: ['Interpretation is lower-confidence due to sparse evidence_refs.'],
};

describe('maturity-interpretation agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runMaturityInterpretationAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({ agentId: 'maturity-interpretation', artifactType: 'MATURITY_INTERPRETATION' }),
    );
    expect(() => MaturityInterpretationOutputSchema.parse(result.output)).not.toThrow();
  });

  it('rejects invalid input via Zod before calling the AI', async () => {
    await expect(runMaturityInterpretationAgent({} as never, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas', () => {
    expect(MaturityInterpretationInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(MaturityInterpretationOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
  });

  it('sparse-evidence output (confidence < 0.6) still satisfies the schema', () => {
    expect(MaturityInterpretationOutputSchema.safeParse(SPARSE_OUTPUT).success).toBe(true);
    expect(SPARSE_OUTPUT.confidence_score).toBeLessThan(0.6);
  });
});
