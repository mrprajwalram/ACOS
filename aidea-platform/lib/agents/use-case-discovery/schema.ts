import { z } from 'zod';

export const UseCaseDiscoveryInputSchema = z.object({
  industry: z.string(),
  value_chain_stages: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string(),
    }),
  ),
  maturity_gaps: z.array(
    z.object({
      dimension_id: z.string(),
      dimension_name: z.string(),
      score: z.number(),
      significance: z.enum(['low', 'medium', 'high']),
    }),
  ),
  pain_points: z.array(
    z.object({
      title: z.string(),
      severity: z.enum(['low', 'medium', 'high']),
      business_function: z.string().optional(),
    }),
  ),
  business_objectives: z.array(z.string()),
  available_enablers: z.array(z.string()),
});

export const UseCaseDiscoveryOutputSchema = z.object({
  use_cases: z
    .array(
      z.object({
        title: z.string().min(5),
        business_function: z.string(),
        problem_solved: z.string().min(20),
        ai_pattern: z.enum(['COPILOT', 'AGENT', 'AUTOMATION', 'ANALYTICS', 'KNOWLEDGE_INTELLIGENCE', 'SIMULATION']),
        value_driver: z.enum(['REVENUE', 'COST', 'PRODUCTIVITY', 'EXPERIENCE', 'RISK', 'SPEED']),
        complexity: z.enum(['LOW', 'MEDIUM', 'HIGH']),
        data_requirements: z.array(z.string()),
        recommended_enablers: z.array(z.string()),
        evidence_refs: z.array(z.string()),
        confidence_score: z.number().min(0).max(1),
        value_chain_stage: z.string(),
      }),
    )
    .min(1)
    .max(30),
  assumptions: z.array(z.string()),
});

export type UseCaseDiscoveryInput = z.infer<typeof UseCaseDiscoveryInputSchema>;
export type UseCaseDiscoveryOutput = z.infer<typeof UseCaseDiscoveryOutputSchema>;
