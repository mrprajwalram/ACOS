import { z } from 'zod';

export const EngagementIntakeInputSchema = z.object({
  client_name: z.string(),
  industry: z.string(),
  company_profile: z.record(z.unknown()),
  engagement_objectives: z.string(),
  stakeholder_list: z.array(z.object({ name: z.string(), role: z.string() })).optional(),
  transformation_ambition: z.string().optional(),
  known_constraints: z.string().optional(),
});

export const EngagementIntakeOutputSchema = z.object({
  engagement_brief: z.string().min(10),
  industry: z.string(),
  company_archetype: z.string(),
  objectives: z.array(z.string()).min(1),
  stakeholder_map: z.array(
    z.object({
      name: z.string(),
      role: z.string(),
      persona: z.enum([
        'CEO',
        'CTO',
        'CIO',
        'CPO',
        'COO',
        'CFO',
        'CISO',
        'VP_ENGINEERING',
        'HEAD_SUPPORT',
        'HEAD_CS',
        'TRANSFORMATION_OFFICE',
        'OTHER',
      ]),
    }),
  ),
  initial_assumptions: z.array(z.string()),
  recommended_assessment_pack: z.string(),
});

export type EngagementIntakeInput = z.infer<typeof EngagementIntakeInputSchema>;
export type EngagementIntakeOutput = z.infer<typeof EngagementIntakeOutputSchema>;
