import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { BusinessCaseInputSchema, BusinessCaseOutputSchema } from './schema';

export async function runBusinessCaseAgent(
  rawInput: z.infer<typeof BusinessCaseInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof BusinessCaseOutputSchema>; artifactId: string }> {
  const input = BusinessCaseInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'business-case',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: BusinessCaseOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'BUSINESS_CASE',
  });
}
