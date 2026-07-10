import { z } from 'zod';

export const CompleteReviewSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED', 'NEEDS_REVISION']),
  comments: z.string().max(5000).optional(),
  requiredEdits: z.array(z.string().max(500)).max(50).optional(),
});

export const UpdateReviewTaskSchema = z.object({
  comments: z.string().max(5000).optional(),
  requiredEdits: z.array(z.string().max(500)).max(50).optional(),
});
