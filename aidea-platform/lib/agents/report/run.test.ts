import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateStructuredOutputMock = vi.fn();
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: unknown[]) => generateStructuredOutputMock(...args),
}));

const { runReportAgent } = await import('./run');
const { ReportInputSchema, ReportOutputSchema } = await import('./schema');

const ctx = { engagementId: 'test-engagement-id', tenantId: 'test-tenant-id' };

const HAPPY_INPUT = {
  report_type: 'EXECUTIVE' as const,
  approved_artifacts: [
    { artifact_type: 'MATURITY_INTERPRETATION', output_json: { executive_summary: 'Solid AI foundation.' } },
  ],
  engagement_context: { client_name: 'Acme Corp', industry: 'SAAS', engagement_name: 'Acme AI Transformation' },
};

const HAPPY_OUTPUT = {
  executive_summary: 'x'.repeat(220),
  section_narratives: [
    { section: 'Maturity', content: 'y'.repeat(60) },
    { section: 'Next Steps', content: 'z'.repeat(60) },
  ],
  boardroom_talking_points: ['Strong foundation', 'Clear next steps', 'Quick wins identified'],
  appendix_notes: [],
  assumptions: [],
};

describe('report agent', () => {
  beforeEach(() => {
    generateStructuredOutputMock.mockReset();
    generateStructuredOutputMock.mockResolvedValue({ output: HAPPY_OUTPUT, artifactId: 'artifact_1' });
  });

  it('happy path — parses input, forwards correct wiring, returns schema-valid output', async () => {
    const result = await runReportAgent(HAPPY_INPUT, ctx);

    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({ agentId: 'report', artifactType: 'REPORT' }),
    );
    expect(() => ReportOutputSchema.parse(result.output)).not.toThrow();
  });

  it('rejects invalid input via Zod before calling the AI', async () => {
    await expect(runReportAgent({} as never, ctx)).rejects.toThrow();
    expect(generateStructuredOutputMock).not.toHaveBeenCalled();
  });

  it('schema compliance — happy-path fixtures match their schemas', () => {
    expect(ReportInputSchema.safeParse(HAPPY_INPUT).success).toBe(true);
    expect(ReportOutputSchema.safeParse(HAPPY_OUTPUT).success).toBe(true);
  });

  it('rejects a report with fewer than 2 section_narratives', () => {
    const tooFewSections = { ...HAPPY_OUTPUT, section_narratives: [HAPPY_OUTPUT.section_narratives[0]!] };
    expect(ReportOutputSchema.safeParse(tooFewSections).success).toBe(false);
  });
});
