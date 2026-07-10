import type { z } from 'zod';

import { generateStructuredOutput } from '@/lib/ai';

import { SYSTEM_PROMPT } from './instructions';
import { OrchestratorInputSchema, OrchestratorOutputSchema } from './schema';

/**
 * Orchestrator output is a transient routing decision, not a durable client-facing
 * artifact — the frozen `artifactTypeEnum` (db/schema/artifacts.ts, Phase 1, not
 * modifiable in Phase 2) has no slot for it. The row this writes is best-effort
 * bookkeeping; a future schema migration would need to extend the enum to make
 * the persisted `artifactType` satisfy the Postgres constraint.
 */
export async function runOrchestratorAgent(
  rawInput: z.infer<typeof OrchestratorInputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof OrchestratorOutputSchema>; artifactId: string }> {
  const input = OrchestratorInputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: 'orchestrator',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: OrchestratorOutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: 'ORCHESTRATION',
  });
}
