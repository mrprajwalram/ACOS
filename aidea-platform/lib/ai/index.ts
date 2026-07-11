import { generateObject } from 'ai';
import { z } from 'zod';
import { nanoid } from 'nanoid';
import { createHash } from 'crypto';
import { getDb } from '@/db/index';
import { aiArtifacts } from '@/db/schema';
import { createBedrockBearerModel } from './bedrock-bearer-provider';
import { MODEL_CONFIG, type AgentId } from './models';

// `@ai-sdk/amazon-bedrock@1.1.6` (pinned to match this project's `ai@^4.0.0`)
// only resolves classic AWS SigV4 credentials — it has no code path for the
// Bedrock API key (bearer token) this project actually has. Bearer-token
// support only exists upstream in the package's v5 line, which needs `ai@^5`.
// `createBedrockBearerModel` is a minimal hand-rolled `LanguageModelV1` that
// talks to Bedrock's Converse API directly with the bearer token, so we don't
// need that breaking upgrade. See lib/ai/bedrock-bearer-provider.ts.
const region = process.env.AWS_REGION!;
const bearerToken = process.env.AWS_BEARER_TOKEN_BEDROCK!;

export type GenerateOptions<TOutput> = {
  agentId: AgentId;
  engagementId: string;
  tenantId: string;
  input: Record<string, unknown>;
  outputSchema: z.ZodType<TOutput>;
  systemPrompt: string;
  artifactType: string;
};

export async function generateStructuredOutput<TOutput>({
  agentId,
  engagementId,
  tenantId,
  input,
  outputSchema,
  systemPrompt,
  artifactType,
}: GenerateOptions<TOutput>): Promise<{ output: TOutput; artifactId: string }> {
  const config = MODEL_CONFIG[agentId];
  const inputHash = createHash('sha256').update(JSON.stringify(input)).digest('hex').slice(0, 16);

  const model = createBedrockBearerModel({ modelId: config.model, region, bearerToken });

  // `retryOnSchemaFailure` was previously declared per-agent in MODEL_CONFIG but never
  // actually consumed here — a single transient schema mismatch (the model's response
  // not validating against `outputSchema`) hard-failed the call for every agent, with no
  // retry. Bedrock/Claude schema mismatches are occasionally transient (observed live),
  // so retry up to the configured count before giving up.
  const maxAttempts = Math.max(1, config.retryOnSchemaFailure + 1);
  let result: { object: TOutput } | undefined;
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      // `temperature` is intentionally NOT forwarded here: Bedrock's Converse API
      // rejects it outright for this model ("`temperature` is deprecated for this
      // model") — confirmed live. The per-agent `temperature` values in
      // MODEL_CONFIG (models.ts) are unused while every agent shares this one
      // Bedrock model; kept in the config in case a future model/provider
      // supports per-agent temperature tuning again.
      result = await generateObject({
        model,
        schema: outputSchema,
        system: systemPrompt,
        prompt: JSON.stringify(input),
        maxTokens: config.maxTokens,
      });
      break;
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts) {
        console.warn(`[generateStructuredOutput] Agent ${agentId} attempt ${attempt}/${maxAttempts} failed, retrying:`, err);
      }
    }
  }
  if (!result) {
    throw new AgentGenerationError(agentId, String(lastErr));
  }

  const validated = outputSchema.parse(result.object);

  const db = getDb();
  const artifactId = nanoid();
  await db.insert(aiArtifacts).values({
    id: artifactId,
    engagementId,
    tenantId,
    agentId,
    artifactType: artifactType as 'MATURITY_INTERPRETATION' | 'WORKSHOP_SYNTHESIS' | 'USE_CASE_PORTFOLIO' | 'HOTSPOTS_WHITESPACES' | 'PRIORITIZATION' | 'BUSINESS_CASE' | 'RISK_ANALYSIS' | 'SIMULATION' | 'BLUEPRINT' | 'REPORT',
    inputHash,
    outputJson: validated as Record<string, unknown>,
    confidenceScore: (validated as Record<string, unknown>)['confidence_score'] as number ?? 0.7,
    evidenceRefsJson: (validated as Record<string, unknown>)['evidence_refs'] as string[] ?? [],
    assumptionsJson: (validated as Record<string, unknown>)['assumptions'] as string[] ?? [],
    status: 'GENERATED',
    version: '1',
  });

  return { output: validated, artifactId };
}

export class AgentGenerationError extends Error {
  readonly code = 'AGENT_GENERATION_FAILED';
  constructor(agentId: string, cause: string) {
    super(`Agent ${agentId} failed: ${cause}`);
    this.name = 'AgentGenerationError';
  }
}
