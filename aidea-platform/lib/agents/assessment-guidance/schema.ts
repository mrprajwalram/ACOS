import { z } from 'zod';

export const AssessmentGuidanceInputSchema = z.object({
  persona: z.string(),
  question_text: z.string(),
  question_type: z.string(),
  guidance_text: z.string().optional(),
  previous_response: z.unknown().optional(),
  engagement_context: z.string().optional(),
});

export const AssessmentGuidanceOutputSchema = z.object({
  clarification: z.string().min(10),
  example_answer: z.string(),
  response_quality_flags: z.array(z.enum(['incomplete', 'ambiguous', 'unsupported'])),
  suggested_follow_up: z.string().nullable(),
});

export type AssessmentGuidanceInput = z.infer<typeof AssessmentGuidanceInputSchema>;
export type AssessmentGuidanceOutput = z.infer<typeof AssessmentGuidanceOutputSchema>;
