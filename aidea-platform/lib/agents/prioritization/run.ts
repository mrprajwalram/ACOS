import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { PrioritizationInputSchema, PrioritizationOutputSchema } from './schema';

export async function runPrioritizationAgent(
  rawInput: z.infer<typeof PrioritizationInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof PrioritizationOutputSchema>; artifactId: string }> {
  const input = PrioritizationInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'prioritization',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: PrioritizationOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'PRIORITIZATION',
  });
}
