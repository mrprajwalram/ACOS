import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { RiskOfInactionInputSchema, RiskOfInactionOutputSchema } from './schema';

export async function runRiskOfInactionAgent(
  rawInput: z.infer<typeof RiskOfInactionInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof RiskOfInactionOutputSchema>; artifactId: string }> {
  const input = RiskOfInactionInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'risk-of-inaction',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: RiskOfInactionOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'RISK_ANALYSIS',
  });
}
