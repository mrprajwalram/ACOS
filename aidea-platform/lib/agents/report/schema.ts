import { z } from 'zod';

export const ReportInputSchema = z.object({
  report_type: z.enum(['MATURITY', 'OPPORTUNITY', 'BLUEPRINT', 'EXECUTIVE', 'RISK']),
  approved_artifacts: z.array(
    z.object({
      artifact_type: z.string(),
      output_json: z.record(z.unknown()),
      narrative_markdown: z.string().optional(),
    }),
  ),
  engagement_context: z.object({
    client_name: z.string(),
    industry: z.string(),
    engagement_name: z.string(),
  }),
});

export const ReportOutputSchema = z.object({
  executive_summary: z.string().min(200),
  section_narratives: z
    .array(
      z.object({
        section: z.string(),
        content: z.string().min(50),
      }),
    )
    .min(2),
  boardroom_talking_points: z.array(z.string()).min(3).max(7),
  appendix_notes: z.array(z.string()),
  assumptions: z.array(z.string()),
});

export type ReportInput = z.infer<typeof ReportInputSchema>;
export type ReportOutput = z.infer<typeof ReportOutputSchema>;
