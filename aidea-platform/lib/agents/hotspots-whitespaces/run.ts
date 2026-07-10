import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { HotspotsWhitespacesInputSchema, HotspotsWhitespacesOutputSchema } from './schema';

export async function runHotspotsWhitespacesAgent(
  rawInput: z.infer<typeof HotspotsWhitespacesInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof HotspotsWhitespacesOutputSchema>; artifactId: string }> {
  const input = HotspotsWhitespacesInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'hotspots-whitespaces',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: HotspotsWhitespacesOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'HOTSPOTS_WHITESPACES',
  });
}
