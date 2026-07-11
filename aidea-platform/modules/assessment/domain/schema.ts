import { z } from 'zod';

export const LaunchAssessmentSchema = z.object({
  assessmentTemplateId: z.string().min(1),
  stakeholderIds: z.array(z.string().min(1)).min(1),
});

export const SaveResponsesSchema = z.object({
  responses: z
    .array(
      z.object({
        questionId: z.string().min(1),
        rawResponse: z.unknown(),
        comment: z.string().max(2000).optional(),
        evidenceRefs: z.array(z.string()).default([]),
      }),
    )
    .min(1),
  submit: z.boolean().default(false),
  /** Required for facilitator entry when the caller is not linked as a stakeholder. */
  stakeholderId: z.string().min(1).optional(),
});
