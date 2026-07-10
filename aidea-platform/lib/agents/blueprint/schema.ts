import { z } from 'zod';

export const BlueprintInputSchema = z.object({
  prioritized_use_cases: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      priority_band: z.string(),
      complexity: z.string(),
      dependencies: z.array(z.string()),
    }),
  ),
  business_cases: z.array(
    z.object({
      use_case_id: z.string(),
      investment_low: z.number(),
      investment_high: z.number(),
    }),
  ),
  simulation_scenario: z.object({ maturity_score_after: z.number() }).optional(),
  time_horizon_months: z.number().default(36),
  engagement_context: z.string(),
});

export const BlueprintOutputSchema = z.object({
  roadmap: z.array(
    z.object({
      phase: z.enum(['0-90 days', '3-6 months', '6-12 months', '12-36 months']),
      initiatives: z.array(z.string()),
      dependencies: z.array(z.string()),
      success_metrics: z.array(z.string()),
    }),
  ),
  budget_estimate: z.object({ low: z.number(), high: z.number(), currency: z.string() }),
  governance_model: z.string().min(50),
  execution_pods: z.array(z.string()),
  kpis: z.array(z.string()).min(3),
  assumptions: z.array(z.string()).min(1),
});

export type BlueprintInput = z.infer<typeof BlueprintInputSchema>;
export type BlueprintOutput = z.infer<typeof BlueprintOutputSchema>;
