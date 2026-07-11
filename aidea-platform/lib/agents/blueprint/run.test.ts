import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runBlueprintAgent } = await import('./run');
const { BlueprintInputSchema, BlueprintOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  prioritized_use_cases: [{ id: 'uc_1', title: 'AI-assisted ticket triage', priority_band: 'QUICK_WIN', complexity: 'MEDIUM', dependencies: [] }],
  business_cases: [{ use_case_id: 'uc_1', investment_low: 50000, investment_high: 90000 }],
  time_horizon_months: 36,
  engagement_context: 'SaaS company, 200 employees.',
};

const HAPPY_OUTPUT = {
  roadmap: [
    {
      phase: '0-90 days' as const,
      initiatives: [
        {
          title: 'AI-assisted ticket triage',
          related_use_case_ids: ['uc_1'],
          estimated_budget_low: 50000,
          estimated_budget_high: 90000,
          currency: 'USD',
          expected_benefits: ['Faster resolution'],
          maturity_impact: { dim_ai_adoption: 8 },
          dependencies: [],
          recommended_enablers: [],
        },
      ],
      dependencies: [],
      success_metrics: ['Time-to-resolution reduced by 20%'],
    },
  ],
  budget_estimate: { low: 50000, high: 90000, currency: 'USD' },
  governance_model: 'x'.repeat(60),
  execution_pods: ['Support Automation Pod'],
  kpis: ['Time-to-resolution', 'Ticket deflection rate', 'CSAT'],
  assumptions: ['Budget derived from the single business case provided.'],
};

describe('blueprint agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runBlueprintAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({ agentId: 'blueprint', artifactType: 'BLUEPRINT' }),
    );
    expect(() => BlueprintOutputSchema.parse(result.output)).not.toThrow();
  });

  it('rejects invalid input via Zod before calling the AI', async () => {
    await expect(runBlueprintAgent({} as never, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas', () => {
    expect(BlueprintInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(BlueprintOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
  });

  it('a QUICK_WIN use case lands in the 0-90 days phase in the fixture', () => {
    const quickWinPhase = HAPPY_OUTPUT.roadmap.find((r) =>
      r.initiatives.some((i) => i.title === 'AI-assisted ticket triage'),
    );
    expect(quickWinPhase?.phase).toBe('0-90 days');
  });
});
