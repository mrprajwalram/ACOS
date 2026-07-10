import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { SimulationInputSchema, SimulationOutputSchema } from './schema';

export async function runSimulationAgent(
  rawInput: z.infer<typeof SimulationInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof SimulationOutputSchema>; artifactId: string }> {
  const input = SimulationInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'simulation',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: SimulationOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'SIMULATION',
  });
}
