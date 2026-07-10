import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runWorkshopSynthesisAgent } = await import('./run');
const { WorkshopSynthesisInputSchema, WorkshopSynthesisOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  notes: 'The support team said tickets take too long to triage. Engineers spend hours on manual regression testing.',
  engagement_objectives: ['Reduce time-to-resolution', 'Increase engineering throughput'],
};

const HAPPY_OUTPUT = {
  themes: [{ title: 'Manual toil', description: 'Both support and engineering cite repetitive manual work.' }],
  pain_points: [
    {
      title: 'Slow ticket triage',
      severity: 'high' as const,
      evidence_refs: ['"tickets take too long to triage"'],
    },
  ],
  open_questions: ['What tooling is currently used for triage?'],
  recommended_follow_ups: ['Shadow a support triage session'],
  assumptions: [],
};

describe('workshop-synthesis agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runWorkshopSynthesisAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({ agentId: 'workshop-synthesis', artifactType: 'WORKSHOP_SYNTHESIS' }),
    );
    expect(() => WorkshopSynthesisOutputSchema.parse(result.output)).not.toThrow();
  });

  it('rejects notes below the minimum length via Zod before calling the AI', async () => {
    await expect(runWorkshopSynthesisAgent({ notes: 'hi', engagement_objectives: [] }, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas', () => {
    expect(WorkshopSynthesisInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(WorkshopSynthesisOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
  });

  it('every pain point in the fixture carries at least one evidence ref', () => {
    for (const pp of HAPPY_OUTPUT.pain_points) {
      expect(pp.evidence_refs.length).toBeGreaterThan(0);
    }
  });
});
