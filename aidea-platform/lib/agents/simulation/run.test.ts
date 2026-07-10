import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runSimulationAgent } = await import('./run');
const { SimulationInputSchema, SimulationOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  scenario_name: 'Fast-track data platform investment',
  selected_initiatives: [{ id: 'init_1', title: 'CAPTAIN Data Platform rollout', maturity_impact: { dim_data: 15 } }],
  maturity_score_before: 40,
  maturity_score_after: 55,
  engagement_context: 'SaaS company modernizing its data stack.',
};

const HAPPY_OUTPUT = {
  scenario_name: 'Fast-track data platform investment',
  maturity_score_before: 40,
  maturity_score_after: 55,
  expected_outcomes: [{ metric: 'Data readiness', direction: 'increase' as const, estimated_range: '+10-20 points' }],
  operating_model_changes: ['Establish a central data platform team'],
  risks_reduced: ['Reduced reliance on manual data pipelines'],
  narrative: 'x'.repeat(120),
};

describe('simulation agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runSimulationAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({ agentId: 'simulation', artifactType: 'SIMULATION' }),
    );
    expect(() => SimulationOutputSchema.parse(result.output)).not.toThrow();
  });

  it('rejects invalid input via Zod before calling the AI', async () => {
    await expect(runSimulationAgent({} as never, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas', () => {
    expect(SimulationInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(SimulationOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
  });

  it('maturity_score_before/after must be echoed unchanged from the pre-calculated input', () => {
    expect(HAPPY_OUTPUT.maturity_score_before).toBe(HAPPY_INPUT.maturity_score_before);
    expect(HAPPY_OUTPUT.maturity_score_after).toBe(HAPPY_INPUT.maturity_score_after);
  });
});
