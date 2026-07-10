import { z } from 'zod';

export const PrioritizationInputSchema = z.object({
  scored_use_cases: z.array(
    z.object({
      use_case_id: z.string(),
      title: z.string(),
      weighted_score: z.number(),
      priority_band: z.enum(['QUICK_WIN', 'STRATEGIC_BET', 'FOUNDATION', 'DEFER']),
      scores: z.record(z.number()),
    }),
  ),
  engagement_context: z.string(),
  strategic_priorities: z.array(z.string()),
});

export const PrioritizationOutputSchema = z.object({
  ranked_use_cases: z.array(
    z.object({
      use_case_id: z.string(),
      rank: z.number().int().positive(),
      priority_category: z.enum(['quick_win', 'strategic_bet', 'foundation', 'defer']),
      rationale: z.string().min(10),
    }),
  ),
  portfolio_narrative: z.string().min(50),
  assumptions: z.array(z.string()),
});

export type PrioritizationInput = z.infer<typeof PrioritizationInputSchema>;
export type PrioritizationOutput = z.infer<typeof PrioritizationOutputSchema>;
