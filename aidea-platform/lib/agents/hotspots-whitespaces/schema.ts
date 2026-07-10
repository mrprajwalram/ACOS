import { z } from 'zod';

export const HotspotsWhitespacesInputSchema = z.object({
  use_cases: z.array(
    z.object({
      id: z.string(),
      value_chain_stage: z.string(),
      value_driver: z.string(),
      complexity: z.string(),
    }),
  ),
  pain_points: z.array(
    z.object({
      business_function: z.string(),
      severity: z.string(),
    }),
  ),
  maturity_scores: z.record(z.number()),
  industry: z.string(),
});

export const HotspotsWhitespacesOutputSchema = z.object({
  hotspots: z.array(
    z.object({
      name: z.string(),
      value_leakage: z.string(),
      severity: z.enum(['low', 'medium', 'high']),
    }),
  ),
  whitespaces: z.array(
    z.object({
      name: z.string(),
      growth_angle: z.string(),
      strategic_relevance: z.enum(['low', 'medium', 'high']),
    }),
  ),
  heatmap: z.array(
    z.object({
      area: z.string(),
      pain: z.number().min(0).max(100),
      future_value: z.number().min(0).max(100),
    }),
  ),
  assumptions: z.array(z.string()),
});

export type HotspotsWhitespacesInput = z.infer<typeof HotspotsWhitespacesInputSchema>;
export type HotspotsWhitespacesOutput = z.infer<typeof HotspotsWhitespacesOutputSchema>;
