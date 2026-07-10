import { z } from 'zod';

export const OrchestratorInputSchema = z.object({
  engagement_id: z.string(),
  current_phase: z.enum([
    'intake',
    'assessment',
    'diagnosis',
    'discovery',
    'prioritization',
    'business_case',
    'risk',
    'simulation',
    'blueprint',
    'review',
    'report',
  ]),
  user_action: z.string(),
  available_artifacts: z.array(z.string()),
});

export const OrchestratorOutputSchema = z.object({
  next_agent: z.string().nullable(),
  handoff_payload: z.record(z.unknown()).optional(),
  required_user_action: z.string().nullable(),
  approval_required: z.boolean(),
  reason: z.string(),
});

export type OrchestratorInput = z.infer<typeof OrchestratorInputSchema>;
export type OrchestratorOutput = z.infer<typeof OrchestratorOutputSchema>;
