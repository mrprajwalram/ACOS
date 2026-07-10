import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { WorkshopSynthesisInputSchema, WorkshopSynthesisOutputSchema } from './schema';

export async function runWorkshopSynthesisAgent(
  rawInput: z.infer<typeof WorkshopSynthesisInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof WorkshopSynthesisOutputSchema>; artifactId: string }> {
  const input = WorkshopSynthesisInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'workshop-synthesis',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: WorkshopSynthesisOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'WORKSHOP_SYNTHESIS',
  });
}
