import { z } from 'zod';

export const GenerateUseCasesSchema = z.object({
  focusStages: z.array(z.string()).optional(),
  prioritizeGaps: z.boolean().default(true),
  useWorkshopNotes: z.boolean().default(true),
  maxUseCases: z.number().int().min(5).max(30).default(15),
});

export const ValidateUseCaseSchema = z.object({
  status: z.enum(['VALIDATED', 'REJECTED']),
  reviewNotes: z.string().max(2000).optional(),
});
