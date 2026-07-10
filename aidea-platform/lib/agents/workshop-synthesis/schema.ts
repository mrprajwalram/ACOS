import { z } from 'zod';

export const WorkshopSynthesisInputSchema = z.object({
  notes: z.string().min(10),
  transcript_snippets: z.array(z.string()).optional(),
  consultant_observations: z.string().optional(),
  industry_context: z.string().optional(),
  engagement_objectives: z.array(z.string()),
});

export const WorkshopSynthesisOutputSchema = z.object({
  themes: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
      }),
    )
    .min(1),
  pain_points: z
    .array(
      z.object({
        title: z.string(),
        severity: z.enum(['low', 'medium', 'high']),
        evidence_refs: z.array(z.string()),
      }),
    )
    .min(1),
  open_questions: z.array(z.string()),
  recommended_follow_ups: z.array(z.string()),
  assumptions: z.array(z.string()),
});

export type WorkshopSynthesisInput = z.infer<typeof WorkshopSynthesisInputSchema>;
export type WorkshopSynthesisOutput = z.infer<typeof WorkshopSynthesisOutputSchema>;
