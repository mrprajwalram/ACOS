import { z } from 'zod';

export const MaturityInterpretationInputSchema = z.object({
  overall_score: z.number().min(0).max(100),
  maturity_band: z.string(),
  dimension_scores: z.record(z.number()),
  persona_divergence: z.array(
    z.object({
      dimension_id: z.string(),
      divergence_level: z.enum(['LOW', 'MEDIUM', 'HIGH']),
      scores: z.array(z.object({ persona: z.string(), score: z.number() })),
    }),
  ),
  benchmark_comparison: z
    .object({
      median_score: z.number(),
      position_narrative: z.string(),
    })
    .optional(),
  evidence_refs: z.array(z.string()),
  engagement_context: z.string().optional(),
});

export const MaturityInterpretationOutputSchema = z.object({
  executive_summary: z.string().min(100),
  maturity_band: z.enum(['Product 1.0', 'Product 2.0', 'Product 3.0', 'Product 4.0']),
  top_strengths: z.array(z.string()).min(1).max(3),
  top_gaps: z.array(z.string()).min(1).max(3),
  persona_divergence: z.array(
    z.object({
      dimension: z.string(),
      interpretation: z.string(),
    }),
  ),
  evidence_refs: z.array(z.string()),
  confidence_score: z.number().min(0).max(1),
  assumptions: z.array(z.string()),
});

export type MaturityInterpretationInput = z.infer<typeof MaturityInterpretationInputSchema>;
export type MaturityInterpretationOutput = z.infer<typeof MaturityInterpretationOutputSchema>;
