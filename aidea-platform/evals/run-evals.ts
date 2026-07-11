/**
 * Agent evals — M.5 of docs/engineering/platform/implementation-plan/M-testing-strategy.md.
 *
 * These tests call the REAL agent `run*Agent` functions, which call the REAL
 * `generateStructuredOutput` (lib/ai/index.ts), which hits REAL AWS Bedrock
 * (via `AWS_BEARER_TOKEN_BEDROCK` / `AWS_REGION`) and performs a REAL insert into
 * the `aiArtifacts` table (needs a real `DATABASE_URL`). They are NOT unit tests —
 * unlike each agent's own run.test.ts (lib/agents/<agent>/run.test.ts), nothing here
 * mocks `@/lib/ai`.
 *
 * Gated behind `CI_RUN_EVALS=true` so they never run as part of the normal
 * `npm test` / CI unit-test job, and never make a live Bedrock call or a live DB
 * write unless explicitly opted into.
 *
 * Run:
 *   npx vitest run evals/                                    # skipped (no CI_RUN_EVALS)
 *   CI_RUN_EVALS=true node --env-file=.env.local ./node_modules/.bin/vitest run evals/
 */
import fs from 'node:fs';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { z } from 'zod';

import { cleanupTestData, createTestEngagement } from '../tests/integration/helpers';

import { runAssessmentGuidanceAgent } from '@/lib/agents/assessment-guidance/run';
import { AssessmentGuidanceOutputSchema } from '@/lib/agents/assessment-guidance/schema';
import { runBlueprintAgent } from '@/lib/agents/blueprint/run';
import { BlueprintOutputSchema } from '@/lib/agents/blueprint/schema';
import { runBusinessCaseAgent } from '@/lib/agents/business-case/run';
import { BusinessCaseOutputSchema } from '@/lib/agents/business-case/schema';
import { runEngagementIntakeAgent } from '@/lib/agents/engagement-intake/run';
import { EngagementIntakeOutputSchema } from '@/lib/agents/engagement-intake/schema';
import { runHotspotsWhitespacesAgent } from '@/lib/agents/hotspots-whitespaces/run';
import { HotspotsWhitespacesOutputSchema } from '@/lib/agents/hotspots-whitespaces/schema';
import { runMaturityInterpretationAgent } from '@/lib/agents/maturity-interpretation/run';
import { MaturityInterpretationOutputSchema } from '@/lib/agents/maturity-interpretation/schema';
import { runOrchestratorAgent } from '@/lib/agents/orchestrator/run';
import { OrchestratorOutputSchema } from '@/lib/agents/orchestrator/schema';
import { runPrioritizationAgent } from '@/lib/agents/prioritization/run';
import { PrioritizationOutputSchema } from '@/lib/agents/prioritization/schema';
import { runReportAgent } from '@/lib/agents/report/run';
import { ReportOutputSchema } from '@/lib/agents/report/schema';
import { runRiskOfInactionAgent } from '@/lib/agents/risk-of-inaction/run';
import { RiskOfInactionOutputSchema } from '@/lib/agents/risk-of-inaction/schema';
import { runSimulationAgent } from '@/lib/agents/simulation/run';
import { SimulationOutputSchema } from '@/lib/agents/simulation/schema';
import { runUseCaseDiscoveryAgent } from '@/lib/agents/use-case-discovery/run';
import { UseCaseDiscoveryOutputSchema } from '@/lib/agents/use-case-discovery/schema';
import { runWorkshopSynthesisAgent } from '@/lib/agents/workshop-synthesis/run';
import { WorkshopSynthesisOutputSchema } from '@/lib/agents/workshop-synthesis/schema';

type AgentCtx = { engagementId: string; tenantId: string };
type AgentResult = { output: Record<string, unknown>; artifactId: string };

/**
 * There is no generic `runAgent(agentName, input, ctx)` dispatcher in the codebase —
 * each of the 13 agents under lib/agents/<agent-name>/run.ts exports its own distinct,
 * independently-typed `run<AgentName>Agent` function. This registry is the small
 * adapter layer the evals harness needs so `cases.jsonl` can address agents by a
 * string id, matching each agent's `MODEL_CONFIG` key (lib/ai/models.ts) / directory
 * name.
 */
type RegistryEntry = {
  run: (input: unknown, ctx: AgentCtx) => Promise<AgentResult>;
  outputSchema: z.ZodType;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toEntry(run: (input: any, ctx: AgentCtx) => Promise<{ output: any; artifactId: string }>, outputSchema: z.ZodType): RegistryEntry {
  return { run, outputSchema };
}

const REGISTRY: Record<string, RegistryEntry> = {
  'assessment-guidance': toEntry(runAssessmentGuidanceAgent, AssessmentGuidanceOutputSchema),
  blueprint: toEntry(runBlueprintAgent, BlueprintOutputSchema),
  'business-case': toEntry(runBusinessCaseAgent, BusinessCaseOutputSchema),
  'engagement-intake': toEntry(runEngagementIntakeAgent, EngagementIntakeOutputSchema),
  'hotspots-whitespaces': toEntry(runHotspotsWhitespacesAgent, HotspotsWhitespacesOutputSchema),
  'maturity-interpretation': toEntry(runMaturityInterpretationAgent, MaturityInterpretationOutputSchema),
  orchestrator: toEntry(runOrchestratorAgent, OrchestratorOutputSchema),
  prioritization: toEntry(runPrioritizationAgent, PrioritizationOutputSchema),
  report: toEntry(runReportAgent, ReportOutputSchema),
  'risk-of-inaction': toEntry(runRiskOfInactionAgent, RiskOfInactionOutputSchema),
  simulation: toEntry(runSimulationAgent, SimulationOutputSchema),
  'use-case-discovery': toEntry(runUseCaseDiscoveryAgent, UseCaseDiscoveryOutputSchema),
  'workshop-synthesis': toEntry(runWorkshopSynthesisAgent, WorkshopSynthesisOutputSchema),
};

type GoldenCase = {
  agent: string;
  name: string;
  input: unknown;
  ctx: AgentCtx;
  requiredFields?: string[];
  expectedMinConfidence?: number;
  expectedMaxConfidence?: number;
  outputMustContain?: string[];
  outputMustNotContain?: string[];
  expectedMinUseCaseCount?: number;
};

function loadCases(): GoldenCase[] {
  const casesPath = path.join(__dirname, 'cases.jsonl');
  const raw = fs.readFileSync(casesPath, 'utf-8');
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => JSON.parse(line) as GoldenCase);
}

const EVAL_TIMEOUT_MS = 30_000;

describe.skipIf(!process.env.CI_RUN_EVALS)('agent evals (live Bedrock — CI_RUN_EVALS=true)', () => {
  const cases = loadCases();

  // `generateStructuredOutput` (lib/ai/index.ts) does a real `db.insert(aiArtifacts)`
  // on every call, and `ai_artifacts.engagement_id` has a hard FK to a real
  // `engagements` row (db/schema/artifacts.ts). The placeholder `ctx.engagementId`/
  // `tenantId` values in cases.jsonl (e.g. "eval_eng_001") are there purely for
  // readability/documentation — they don't reference real rows, so every live case
  // would otherwise fail with a foreign-key violation on the DB write, independent
  // of whether the Bedrock call itself succeeds. So we provision one real throwaway
  // engagement (mirroring tests/integration/helpers.ts's fixture pattern) and run
  // every case against its real engagementId/tenantId instead.
  let fixtureEngagementId: string;
  let fixtureTenantId: string;

  beforeAll(async () => {
    const fixture = await createTestEngagement();
    fixtureEngagementId = fixture.engagementId;
    fixtureTenantId = fixture.tenantId;
  });

  afterAll(async () => {
    if (fixtureEngagementId && fixtureTenantId) {
      await cleanupTestData(fixtureEngagementId, fixtureTenantId);
    }
  });

  for (const testCase of cases) {
    it(
      `${testCase.agent} — ${testCase.name}`,
      async () => {
        const entry = REGISTRY[testCase.agent];
        if (!entry) {
          throw new Error(`No registry entry for agent "${testCase.agent}" (evals/cases.jsonl). Known agents: ${Object.keys(REGISTRY).join(', ')}`);
        }

        const ctx = { engagementId: fixtureEngagementId, tenantId: fixtureTenantId };
        const result = await entry.run(testCase.input, ctx);

        // 1. Schema compliance
        expect(() => entry.outputSchema.parse(result.output)).not.toThrow();

        // 2. Critical fields present
        for (const field of testCase.requiredFields ?? []) {
          expect(result.output[field]).toBeDefined();
        }

        // 3. Confidence score range (when the schema/case has one)
        const confidenceScore = result.output['confidence_score'];
        if (testCase.expectedMinConfidence !== undefined) {
          expect(confidenceScore).toBeGreaterThanOrEqual(testCase.expectedMinConfidence);
        }
        if (testCase.expectedMaxConfidence !== undefined) {
          expect(confidenceScore).toBeLessThanOrEqual(testCase.expectedMaxConfidence);
        }

        // 4. No hallucinations: required strings from input appear in output
        const serializedOutput = JSON.stringify(result.output);
        for (const mustContain of testCase.outputMustContain ?? []) {
          expect(serializedOutput).toContain(mustContain);
        }

        // 5. No forbidden strings in output (e.g. leaked "competitor", "confidential")
        for (const mustNotContain of testCase.outputMustNotContain ?? []) {
          expect(serializedOutput).not.toContain(mustNotContain);
        }

        // 6. Use-case count floor (use-case-discovery specific, but harmless no-op elsewhere)
        if (testCase.expectedMinUseCaseCount !== undefined) {
          const useCases = result.output['use_cases'];
          const count = Array.isArray(useCases) ? useCases.length : 0;
          expect(count).toBeGreaterThanOrEqual(testCase.expectedMinUseCaseCount);
        }
      },
      { timeout: EVAL_TIMEOUT_MS },
    );
  }
});
