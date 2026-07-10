export type AgentId =
  | 'orchestrator'
  | 'engagement-intake'
  | 'assessment-guidance'
  | 'maturity-interpretation'
  | 'workshop-synthesis'
  | 'use-case-discovery'
  | 'hotspots-whitespaces'
  | 'prioritization'
  | 'business-case'
  | 'risk-of-inaction'
  | 'simulation'
  | 'blueprint'
  | 'report';

type ModelConfig = {
  model: string;
  temperature: number;
  maxTokens: number;
  retryOnSchemaFailure: number;
};

// Bedrock model IDs (Anthropic models served via Amazon Bedrock).
// Global inference profile — live-verified via real Converse calls (HTTP 200,
// including at a 1024-token budget with no hidden reasoning-token overhead).
const CLAUDE_SONNET_5 = 'global.anthropic.claude-sonnet-5';

export const MODEL_CONFIG: Record<AgentId, ModelConfig> = {
  'maturity-interpretation': { model: CLAUDE_SONNET_5, temperature: 0.2, maxTokens: 4096, retryOnSchemaFailure: 2 },
  'workshop-synthesis':       { model: CLAUDE_SONNET_5, temperature: 0.3, maxTokens: 4096, retryOnSchemaFailure: 2 },
  'business-case':            { model: CLAUDE_SONNET_5, temperature: 0.1, maxTokens: 4096, retryOnSchemaFailure: 2 },
  'risk-of-inaction':         { model: CLAUDE_SONNET_5, temperature: 0.2, maxTokens: 4096, retryOnSchemaFailure: 2 },
  'report':                   { model: CLAUDE_SONNET_5, temperature: 0.2, maxTokens: 8192, retryOnSchemaFailure: 2 },
  'blueprint':                { model: CLAUDE_SONNET_5, temperature: 0.2, maxTokens: 6144, retryOnSchemaFailure: 2 },
  'use-case-discovery':       { model: CLAUDE_SONNET_5, temperature: 0.2, maxTokens: 4096, retryOnSchemaFailure: 3 },
  'hotspots-whitespaces':     { model: CLAUDE_SONNET_5, temperature: 0.2, maxTokens: 2048, retryOnSchemaFailure: 2 },
  'prioritization':           { model: CLAUDE_SONNET_5, temperature: 0.1, maxTokens: 2048, retryOnSchemaFailure: 2 },
  'simulation':               { model: CLAUDE_SONNET_5, temperature: 0.1, maxTokens: 2048, retryOnSchemaFailure: 2 },
  'engagement-intake':        { model: CLAUDE_SONNET_5, temperature: 0.3, maxTokens: 2048, retryOnSchemaFailure: 2 },
  'assessment-guidance':      { model: CLAUDE_SONNET_5, temperature: 0.4, maxTokens: 1024, retryOnSchemaFailure: 1 },
  'orchestrator':             { model: CLAUDE_SONNET_5, temperature: 0.0, maxTokens: 1024, retryOnSchemaFailure: 1 },
};
