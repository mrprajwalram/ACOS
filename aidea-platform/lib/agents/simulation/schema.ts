import { z } from 'zod';

export const SimulationInputSchema = z.object({
  scenario_name: z.string(),
  selected_initiatives: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      maturity_impact: z.record(z.number()),
    }),
  ),
  maturity_score_before: z.number(),
  maturity_score_after: z.number(),
  engagement_context: z.string(),
});

export const SimulationOutputSchema = z.object({
  scenario_name: z.string(),
  maturity_score_before: z.number(),
  maturity_score_after: z.number(),
  expected_outcomes: z.array(
    z.object({
      metric: z.string(),
      direction: z.enum(['increase', 'decrease']),
      estimated_range: z.string(),
    }),
  ),
  operating_model_changes: z.array(z.string()),
  risks_reduced: z.array(z.string()),
  narrative: z.string().min(100),
});

export type SimulationInput = z.infer<typeof SimulationInputSchema>;
export type SimulationOutput = z.infer<typeof SimulationOutputSchema>;
