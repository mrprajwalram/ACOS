import { z } from 'zod';

export const ScoreUseCaseSchema = z.object({
  businessValue: z.number().int().min(1).max(10),
  revenueImpact: z.number().int().min(1).max(10),
  costReduction: z.number().int().min(1).max(10),
  marginImprovement: z.number().int().min(1).max(10),
  customerImpact: z.number().int().min(1).max(10),
  strategicImportance: z.number().int().min(1).max(10),
  dataReadiness: z.number().int().min(1).max(10),
  techReadiness: z.number().int().min(1).max(10),
  executionComplexity: z.number().int().min(1).max(10),
  risk: z.number().int().min(1).max(10),
  timeToValue: z.number().int().min(1).max(10),
});
