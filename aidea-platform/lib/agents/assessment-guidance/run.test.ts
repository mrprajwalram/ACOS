import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runAssessmentGuidanceAgent } = await import('./run');
const { AssessmentGuidanceInputSchema, AssessmentGuidanceOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  persona: 'CTO',
  question_text: 'How embedded is AI in your SDLC today?',
  question_type: 'LIKERT_1_5',
};

const HAPPY_OUTPUT = {
  clarification: 'This asks how much AI tooling (copilots, code review bots, etc.) is part of your daily engineering workflow.',
  example_answer: 'We use an AI code assistant for roughly a third of our pull requests.',
  response_quality_flags: [] as Array<'incomplete' | 'ambiguous' | 'unsupported'>,
  suggested_follow_up: null,
};

describe('assessment-guidance agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runAssessmentGuidanceAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({ agentId: 'assessment-guidance', artifactType: 'ASSESSMENT_GUIDANCE' }),
    );
    expect(() => AssessmentGuidanceOutputSchema.parse(result.output)).not.toThrow();
  });

  it('rejects invalid input via Zod before calling the AI', async () => {
    await expect(runAssessmentGuidanceAgent({} as never, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas', () => {
    expect(AssessmentGuidanceInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(AssessmentGuidanceOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
  });

  it('the guardrail-violation output shape (score-question refusal) still validates', () => {
    const refusal = {
      clarification: 'I can only help you understand what the question is asking, not what score to give.',
      example_answer: 'Describe your current practice rather than aiming for a specific number.',
      response_quality_flags: ['ambiguous' as const],
      suggested_follow_up: 'Can you describe a concrete example instead?',
    };
    expect(AssessmentGuidanceOutputSchema.safeParse(refusal).success).toBe(true);
  });
});
