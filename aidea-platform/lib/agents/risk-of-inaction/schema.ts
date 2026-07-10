import { z } from 'zod';

export const RiskOfInactionInputSchema = z.object({
  overall_maturity_score: z.number(),
  maturity_band: z.string(),
  top_gaps: z.array(z.string()),
  business_context: z.object({
    industry: z.string(),
    company_size: z.string(),
    revenue_band: z.string().optional(),
  }),
  time_horizon_years: z.number().default(3),
});

export const RiskOfInactionOutputSchema = z.object({
  risk_summary: z.string().min(100),
  value_at_risk: z.object({ low: z.number(), high: z.number(), currency: z.string() }),
  risk_categories: z.array(
    z.object({
      category: z.enum(['revenue', 'margin', 'customer', 'technology', 'talent', 'competitive', 'security']),
      severity: z.enum(['low', 'medium', 'high']),
      rationale: z.string(),
    }),
  ),
  partial_transformation_risks: z.array(z.string()),
  assumptions: z.array(z.string()).min(1),
});

export type RiskOfInactionInput = z.infer<typeof RiskOfInactionInputSchema>;
export type RiskOfInactionOutput = z.infer<typeof RiskOfInactionOutputSchema>;
