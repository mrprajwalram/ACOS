import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { ReportInputSchema, ReportOutputSchema } from './schema';

export async function runReportAgent(
  rawInput: z.infer<typeof ReportInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof ReportOutputSchema>; artifactId: string }> {
  const input = ReportInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'report',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: ReportOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'REPORT',
  });
}
