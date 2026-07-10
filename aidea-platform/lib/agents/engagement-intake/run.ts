import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { EngagementIntakeInputSchema, EngagementIntakeOutputSchema } from './schema';

/**
 * Like the orchestrator, this agent's output is an interactive intake aid rather than
 * a durable client-facing artifact — the frozen `artifactTypeEnum` has no matching slot.
 */
export async function runEngagementIntakeAgent(
  rawInput: z.infer<typeof EngagementIntakeInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof EngagementIntakeOutputSchema>; artifactId: string }> {
  const input = EngagementIntakeInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'engagement-intake',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: EngagementIntakeOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'ENGAGEMENT_INTAKE',
  });
}
