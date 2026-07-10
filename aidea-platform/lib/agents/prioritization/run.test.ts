import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runPrioritizationAgent } = await import('./run');
const { PrioritizationInputSchema, PrioritizationOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  scored_use_cases: [
    {
      use_case_id: 'uc_1',
      title: 'AI-assisted ticket triage',
      weighted_score: 8.2,
      priority_band: 'QUICK_WIN' as const,
      scores: { businessValue: 8, executionComplexity: 3 },
    },
  ],
  engagement_context: 'SaaS company focused on reducing support costs.',
  strategic_priorities: ['Reduce cost to serve'],
};

const HAPPY_OUTPUT = {
  ranked_use_cases: [
    {
      use_case_id: 'uc_1',
      rank: 1,
      priority_category: 'quick_win' as const,
      rationale: 'High business value with low execution complexity makes this the clear first move.',
    },
  ],
  portfolio_narrative: 'x'.repeat(60),
  assumptions: [],
};

describe('prioritization agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runPrioritizationAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({ agentId: 'prioritization', artifactType: 'PRIORITIZATION' }),
    );
    expect(() => PrioritizationOutputSchema.parse(result.output)).not.toThrow();
  });

  it('rejects invalid input via Zod before calling the AI', async () => {
    await expect(runPrioritizationAgent({} as never, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas', () => {
    expect(PrioritizationInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(PrioritizationOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
  });

  it('QUICK_WIN priority_band maps to quick_win priority_category in the fixture (band never overridden)', () => {
    const inputBand = HAPPY_INPUT.scored_use_cases[0]!.priority_band;
    const outputCategory = HAPPY_OUTPUT.ranked_use_cases[0]!.priority_category;
    expect(inputBand.toLowerCase()).toBe(outputCategory);
  });
});
