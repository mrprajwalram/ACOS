import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { MaturityInterpretationInputSchema, MaturityInterpretationOutputSchema } from './schema';

export async function runMaturityInterpretationAgent(
  rawInput: z.infer<typeof MaturityInterpretationInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof MaturityInterpretationOutputSchema>; artifactId: string }> {
  const input = MaturityInterpretationInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'maturity-interpretation',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: MaturityInterpretationOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'MATURITY_INTERPRETATION',
  });
}
