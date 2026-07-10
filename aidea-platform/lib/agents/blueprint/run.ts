import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { BlueprintInputSchema, BlueprintOutputSchema } from './schema';

export async function runBlueprintAgent(
  rawInput: z.infer<typeof BlueprintInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof BlueprintOutputSchema>; artifactId: string }> {
  const input = BlueprintInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'blueprint',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: BlueprintOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'BLUEPRINT',
  });
}
