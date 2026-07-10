import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runOrchestratorAgent } = await import('./run');
const { OrchestratorInputSchema, OrchestratorOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  engagement_id: 'eng_1',
  current_phase: 'diagnosis' as const,
  user_action: 'maturity score calculated',
  available_artifacts: ['MATURITY_INTERPRETATION'],
};

const HAPPY_OUTPUT = {
  next_agent: 'hotspots-whitespaces',
  required_user_action: null,
  approval_required: true,
  reason: 'Maturity interpretation awaits expert review before hotspots analysis can proceed.',
};

describe('orchestrator agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runOrchestratorAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({
        agentId: 'orchestrator',
        engagementId: ctx.engagementId,
        tenantId: ctx.tenantId,
        artifactType: 'ORCHESTRATION',
        input: HAPPY_INPUT,
      }),
    );
    expect(() => OrchestratorOutputSchema.parse(result.output)).not.toThrow();
    expect(result.artifactId).toBe('artifact_1');
  });

  it('rejects invalid input via Zod before calling the AI', async () => {
    await expect(runOrchestratorAgent({} as never, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas', () => {
    expect(OrchestratorInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(OrchestratorOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
  });
});
