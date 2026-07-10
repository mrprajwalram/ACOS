import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { UseCaseDiscoveryInputSchema, UseCaseDiscoveryOutputSchema } from './schema';

export async function runUseCaseDiscoveryAgent(
  rawInput: z.infer<typeof UseCaseDiscoveryInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof UseCaseDiscoveryOutputSchema>; artifactId: string }> {
  const input = UseCaseDiscoveryInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'use-case-discovery',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: UseCaseDiscoveryOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'USE_CASE_PORTFOLIO',
  });
}
