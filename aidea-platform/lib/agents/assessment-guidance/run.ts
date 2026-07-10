import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { AssessmentGuidanceInputSchema, AssessmentGuidanceOutputSchema } from './schema';

/**
 * Like the orchestrator, this agent's output is in-the-moment respondent guidance rather
 * than a durable client-facing artifact — the frozen `artifactTypeEnum` has no matching slot.
 */
export async function runAssessmentGuidanceAgent(
  rawInput: z.infer<typeof AssessmentGuidanceInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof AssessmentGuidanceOutputSchema>; artifactId: string }> {
  const input = AssessmentGuidanceInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'assessment-guidance',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: AssessmentGuidanceOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'ASSESSMENT_GUIDANCE',
  });
}
