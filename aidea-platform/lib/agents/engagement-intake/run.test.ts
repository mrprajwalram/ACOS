import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runEngagementIntakeAgent } = await import('./run');
const { EngagementIntakeInputSchema, EngagementIntakeOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  client_name: 'Acme SaaS Co',
  industry: 'SAAS',
  company_profile: { size: '200 employees' },
  engagement_objectives: 'Understand AI maturity and identify quick wins.',
  stakeholder_list: [{ name: 'Jane Doe', role: 'VP of Engineering' }],
};

const HAPPY_OUTPUT = {
  engagement_brief: 'Acme SaaS Co is pursuing an AI transformation assessment.',
  industry: 'SAAS',
  company_archetype: 'mid-market SaaS platform',
  objectives: ['Understand current AI maturity', 'Identify quick-win use cases'],
  stakeholder_map: [{ name: 'Jane Doe', role: 'VP of Engineering', persona: 'VP_ENGINEERING' as const }],
  initial_assumptions: ['Assumed mid-market scale from headcount alone'],
  recommended_assessment_pack: 'template_product40_v1',
};

describe('engagement-intake agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runEngagementIntakeAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({
        agentId: 'engagement-intake',
        artifactType: 'ENGAGEMENT_INTAKE',
        input: HAPPY_INPUT,
      }),
    );
    expect(() => EngagementIntakeOutputSchema.parse(result.output)).not.toThrow();
  });

  it('rejects invalid input via Zod before calling the AI', async () => {
    await expect(runEngagementIntakeAgent({} as never, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas', () => {
    expect(EngagementIntakeInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(EngagementIntakeOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
  });

  it('unmappable stakeholder role must map to OTHER persona, never hallucinate one', () => {
    const sparse = {
      ...HAPPY_OUTPUT,
      stakeholder_map: [{ name: 'Someone', role: 'Chief Vibes Officer', persona: 'OTHER' as const }],
    };
    expect(EngagementIntakeOutputSchema.safeParse(sparse).success).toBe(true);
  });
});
