import { z } from 'zod';

export const BusinessCaseInputSchema = z.object({
  use_case: z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    value_driver: z.string(),
  }),
  calculator_outputs: z.object({
    investment_low: z.number().nullable(),
    investment_high: z.number().nullable(),
    benefit_low: z.number().nullable(),
    benefit_high: z.number().nullable(),
    payback_low_months: z.number().nullable(),
    payback_high_months: z.number().nullable(),
    currency: z.string(),
  }),
  client_context: z.string(),
});

export const BusinessCaseOutputSchema = z.object({
  business_case_summary: z.string().min(100),
  estimated_investment_range: z.object({ low: z.number(), high: z.number(), currency: z.string() }),
  estimated_benefit_range: z.object({ low: z.number(), high: z.number(), currency: z.string() }),
  payback_period_months: z.object({ low: z.number(), high: z.number() }),
  benefit_drivers: z.array(z.string()).min(1),
  assumptions: z.array(z.string()).min(1),
  confidence_score: z.number().min(0).max(1),
});

export type BusinessCaseInput = z.infer<typeof BusinessCaseInputSchema>;
export type BusinessCaseOutput = z.infer<typeof BusinessCaseOutputSchema>;
