import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runUseCaseDiscoveryAgent } = await import('./run');
const { UseCaseDiscoveryInputSchema, UseCaseDiscoveryOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  industry: 'SAAS',
  value_chain_stages: [{ id: 'stage_1', name: 'Customer Success', description: 'Post-sale support and retention' }],
  maturity_gaps: [{ dimension_id: 'dim_data', dimension_name: 'Data & AI Readiness', score: 40, significance: 'high' as const }],
  pain_points: [{ title: 'Slow ticket triage', severity: 'high' as const, business_function: 'Support' }],
  business_objectives: ['Reduce time-to-resolution'],
  available_enablers: ['CAPTAIN Data Platform', 'ML Pipeline'],
};

const HAPPY_OUTPUT = {
  use_cases: [
    {
      title: 'AI-assisted ticket triage',
      business_function: 'Support',
      problem_solved: 'Automatically classifies and routes incoming support tickets to reduce triage time.',
      ai_pattern: 'AUTOMATION' as const,
      value_driver: 'SPEED' as const,
      complexity: 'MEDIUM' as const,
      data_requirements: ['support ticket history'],
      recommended_enablers: ['CAPTAIN Data Platform'],
      evidence_refs: ['Slow ticket triage'],
      confidence_score: 0.8,
      value_chain_stage: 'stage_1',
    },
  ],
  assumptions: [],
};

describe('use-case-discovery agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runUseCaseDiscoveryAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({ agentId: 'use-case-discovery', artifactType: 'USE_CASE_PORTFOLIO' }),
    );
    expect(() => UseCaseDiscoveryOutputSchema.parse(result.output)).not.toThrow();
  });

  it('rejects invalid input via Zod before calling the AI', async () => {
    await expect(runUseCaseDiscoveryAgent({} as never, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas', () => {
    expect(UseCaseDiscoveryInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(UseCaseDiscoveryOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
  });

  it('an enabler outside available_enablers would still be structurally valid Zod-wise (guardrail is prompt-level, not schema-level)', () => {
    const withHallucinatedEnabler = {
      ...HAPPY_OUTPUT,
      use_cases: [{ ...HAPPY_OUTPUT.use_cases[0]!, recommended_enablers: ['Some Made Up Enabler'] }],
    };
    // The Zod schema cannot enforce cross-field membership against available_enablers —
    // that constraint is a prompt-level guardrail. This test documents the boundary:
    // catching a hallucinated enabler requires a live-model eval, not a unit test.
    expect(UseCaseDiscoveryOutputSchema.safeParse(withHallucinatedEnabler).success).toBe(true);
  });
});
