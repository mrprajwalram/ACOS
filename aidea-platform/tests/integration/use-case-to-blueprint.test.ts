/**
 * Real-DB integration test (M.3 of
 * docs/engineering/platform/implementation-plan/M-testing-strategy.md) chaining the
 * Phase 3 (MVP2-4) pipeline: engagement -> use-case generation -> validation -> scoring
 * -> prioritization narrative -> blueprint generation -> roadmap items, all against the
 * REAL Neon Postgres DB (see tests/integration/helpers.ts) exactly like
 * scripts/verify-phase3.ts drives it — except every AI agent call is replaced with a
 * mocked golden fixture (per the non-negotiable "agent evals non-flaky: mock or
 * golden-file where live model calls are not required"), so this test is deterministic
 * and doesn't depend on live Bedrock availability/latency/cost.
 *
 * Mocking strategy: each agent's `run.ts` module (`runUseCaseDiscoveryAgent`,
 * `runPrioritizationAgent`, `runBlueprintAgent`) is mocked directly, rather than mocking
 * the shared `@/lib/ai` `generateStructuredOutput` with agentId-branching logic — this is
 * cleaner because each agent's real return shape (`{ output, artifactId }`) is asserted
 * against its own Zod schema by construction, and callers (the real, unmocked service
 * layer) exercise all of their own real logic (permission checks, deterministic scoring,
 * persistence) around the mocked call. The prioritization and blueprint fixtures are
 * built from the *actual* input the real service passes in (real use-case ids/titles/
 * priority bands persisted earlier in this same test), so downstream assertions about
 * "the right use cases ended up in the roadmap" are meaningful rather than coincidental.
 *
 * Every AI agent call in this flow (`generateStructuredOutput`) normally also inserts an
 * `ai_artifacts` row — mocking at the `run.ts` level means that insert never happens here,
 * so no `ai_artifacts` rows are created by this test. `aiArtifacts` cleanup below is
 * therefore expected to be a no-op; it's kept anyway per this suite's own FK-safe-cleanup
 * requirement so this file doesn't silently rely on that mocking detail remaining true.
 *
 * `beforeAll`/`afterAll` reuse `createTestEngagement()`/`cleanupTestData()` from
 * ./helpers. `cleanupTestData()` does not touch `use_cases`/`use_case_scores`/
 * `blueprints`/`roadmap_items`/`ai_artifacts`, so this file cleans those up itself, in
 * FK-safe order, with the same per-statement `.catch(() => {})` pattern helpers.ts uses,
 * before delegating to `cleanupTestData()` for the rest.
 *
 * Run with: npx vitest run tests/integration/use-case-to-blueprint.test.ts
 * Needs a real `DATABASE_URL` (Neon dev DB) and real Upstash Redis creds in `.env.local`
 * (the deterministic `generatePortfolioNarrative` call still goes through the real
 * `checkAiRateLimit` — only the model call itself is mocked).
 */
import { and, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { aiArtifacts, assessmentRuns, blueprints, maturityScores, roadmapItems, useCaseScores, useCases } from '@/db/schema';
import { getDb } from '@/lib/db';

import type { BlueprintOutput } from '@/lib/agents/blueprint/schema';
import type { PrioritizationOutput } from '@/lib/agents/prioritization/schema';
import type { UseCaseDiscoveryOutput } from '@/lib/agents/use-case-discovery/schema';

import { blueprintService } from '@/modules/blueprint/service/blueprint-service';
import { roadmapItemRepository } from '@/modules/blueprint/repository/roadmap-item-repository';
import { prioritizationService } from '@/modules/prioritization/service/prioritization-service';
import { useCaseScoreRepository } from '@/modules/prioritization/repository/prioritization-repository';
import { useCaseDiscoveryService } from '@/modules/use-case-discovery/service/use-case-discovery-service';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';

import { cleanupTestData, createTestEngagement, TEST_TEMPLATE_ID, type TestEngagementFixture } from './helpers';

// ── Mock each agent's run.ts directly (golden fixtures, no live Bedrock calls) ────────

const runUseCaseDiscoveryAgentMock = vi.fn();
vi.mock('@/lib/agents/use-case-discovery/run', () => ({
  runUseCaseDiscoveryAgent: (...args: unknown[]) => runUseCaseDiscoveryAgentMock(...args),
}));

const runPrioritizationAgentMock = vi.fn();
vi.mock('@/lib/agents/prioritization/run', () => ({
  runPrioritizationAgent: (...args: unknown[]) => runPrioritizationAgentMock(...args),
}));

const runBlueprintAgentMock = vi.fn();
vi.mock('@/lib/agents/blueprint/run', () => ({
  runBlueprintAgent: (...args: unknown[]) => runBlueprintAgentMock(...args),
}));

// Imported dynamically (top-level await) AFTER the vi.mock registrations above, matching
// the established pattern in lib/agents/*/run.test.ts — these resolve to the mocked
// implementations, but keep the real function's type signature for the call sites below.
const { runUseCaseDiscoveryAgent } = await import('@/lib/agents/use-case-discovery/run');
const { runBlueprintAgent } = await import('@/lib/agents/blueprint/run');

// ── Golden fixtures ─────────────────────────────────────────────────────────────────

const USE_CASE_DISCOVERY_FIXTURE: UseCaseDiscoveryOutput = {
  use_cases: [
    {
      title: 'AI-assisted customer onboarding triage',
      business_function: 'Customer Success',
      problem_solved:
        'Automatically classifies and routes new customer onboarding requests to reduce manual review time.',
      ai_pattern: 'AUTOMATION',
      value_driver: 'SPEED',
      complexity: 'MEDIUM',
      data_requirements: ['onboarding request history', 'CRM account data'],
      recommended_enablers: ['CAPTAIN'],
      evidence_refs: ['Manual customer onboarding'],
      confidence_score: 0.82,
      value_chain_stage: 'stage_customer_success',
    },
    {
      title: 'Predictive churn risk scoring copilot',
      business_function: 'Customer Success',
      problem_solved:
        'Surfaces at-risk accounts to CSMs ahead of renewal using usage and support signal data.',
      ai_pattern: 'ANALYTICS',
      value_driver: 'RISK',
      complexity: 'HIGH',
      data_requirements: ['product usage telemetry', 'support ticket history'],
      recommended_enablers: ['AWS SageMaker'],
      evidence_refs: ['Manual customer onboarding'],
      confidence_score: 0.75,
      value_chain_stage: 'stage_customer_success',
    },
    {
      title: 'Sales proposal generation agent',
      business_function: 'Sales',
      problem_solved:
        'Drafts first-pass customer proposals from CRM opportunity data, cutting proposal turnaround time.',
      ai_pattern: 'AGENT',
      value_driver: 'PRODUCTIVITY',
      complexity: 'MEDIUM',
      data_requirements: ['CRM opportunity data', 'pricing catalog'],
      recommended_enablers: ['Anthropic'],
      evidence_refs: ['Manual customer onboarding'],
      confidence_score: 0.7,
      value_chain_stage: 'stage_sales',
    },
    {
      title: 'Knowledge base semantic search assistant',
      business_function: 'Support',
      problem_solved:
        'Lets support agents retrieve accurate internal documentation with natural-language queries instead of manual search.',
      ai_pattern: 'KNOWLEDGE_INTELLIGENCE',
      value_driver: 'EXPERIENCE',
      complexity: 'LOW',
      data_requirements: ['internal knowledge base articles'],
      recommended_enablers: ['CAPTAIN'],
      evidence_refs: ['Manual customer onboarding'],
      confidence_score: 0.88,
      value_chain_stage: 'stage_support',
    },
  ],
  assumptions: ['Enabler catalog reflects the current approved vendor list.'],
};

const PORTFOLIO_NARRATIVE_FIXTURE =
  'This portfolio balances quick wins with strategic bets, sequencing execution to compound ' +
  'early wins into durable capability investments across the engagement roadmap.';

const GOVERNANCE_MODEL_FIXTURE =
  'A cross-functional steering committee reviews initiative progress monthly, with a dedicated ' +
  'transformation office coordinating delivery pods and tracking maturity uplift against the ' +
  'roadmap baseline.';

// ── Test fixture state ──────────────────────────────────────────────────────────────

describe('use-case-to-blueprint integration (real DB, mocked agent calls)', () => {
  let fixture: TestEngagementFixture;
  let assessmentRunId: string;
  let maturityScoreId: string;

  beforeAll(async () => {
    fixture = await createTestEngagement();
    const db = getDb();

    // A maturity score is a prerequisite several downstream services assume exists.
    // Inserted directly via Drizzle, matching the exact fixture shape
    // scripts/verify-phase3.ts uses (assessment_runs row + maturity_scores row — the FK
    // on maturity_scores.assessmentRunId requires the former).
    assessmentRunId = `test_run_${nanoid(8)}`;
    maturityScoreId = `test_score_${nanoid(8)}`;

    await db.insert(assessmentRuns).values({
      id: assessmentRunId,
      engagementId: fixture.engagementId,
      tenantId: fixture.tenantId,
      assessmentTemplateId: TEST_TEMPLATE_ID,
      status: 'SCORED',
      createdBy: fixture.userId,
    });

    await db.insert(maturityScores).values({
      id: maturityScoreId,
      engagementId: fixture.engagementId,
      tenantId: fixture.tenantId,
      assessmentRunId,
      overallScore: 42,
      maturityBand: 'Product 2.0',
      dimensionScoresJson: {
        dim_ai_adoption: 30,
        dim_eng_productivity: 55,
        dim_intelligent_ops: 45,
        dim_platformization: 40,
        dim_commercial_model: 50,
        dim_business_resilience: 48,
        dim_data_knowledge: 35,
        dim_security_governance: 60,
        dim_operating_model: 42,
      },
      personaScoresJson: {},
      confidenceScore: 0.8,
    });
  });

  afterAll(async () => {
    if (!fixture) return;
    const db = getDb();
    const { engagementId, tenantId } = fixture;

    // FK-safe order: use_case_scores (references use_cases) before use_cases; the
    // rest (roadmap_items / blueprints / ai_artifacts) only reference engagements, so
    // relative order among them doesn't matter. use_case_scores has no engagementId
    // column of its own, so it's scoped by tenantId only — safe because this tenantId
    // is exclusive to this test's fixtures (see helpers.ts's own precedent for
        // clients/users cleanup by tenantId alone).
    await db.delete(useCaseScores).where(eq(useCaseScores.tenantId, tenantId)).catch(() => {});
    await db
      .delete(useCases)
      .where(and(eq(useCases.engagementId, engagementId), eq(useCases.tenantId, tenantId)))
      .catch(() => {});
    await db
      .delete(roadmapItems)
      .where(and(eq(roadmapItems.engagementId, engagementId), eq(roadmapItems.tenantId, tenantId)))
      .catch(() => {});
    await db
      .delete(blueprints)
      .where(and(eq(blueprints.engagementId, engagementId), eq(blueprints.tenantId, tenantId)))
      .catch(() => {});
    await db
      .delete(aiArtifacts)
      .where(and(eq(aiArtifacts.engagementId, engagementId), eq(aiArtifacts.tenantId, tenantId)))
      .catch(() => {});

    // Shared teardown for the rest (assessment runs/responses, maturity scores,
    // stakeholders, engagement, client, user, tenant).
    await cleanupTestData(engagementId, tenantId);
  });

  it(
    'chains engagement -> use-case generation -> validation -> scoring -> prioritization narrative -> blueprint -> roadmap items in DB',
    async () => {
      const { engagementId, tenantId, ctx } = fixture;

      // ── Step 1: use-case discovery (mocked agent + REAL persistence) ──────────────
      runUseCaseDiscoveryAgentMock.mockResolvedValue({
        output: USE_CASE_DISCOVERY_FIXTURE,
        artifactId: `artifact_ucd_fixture_${nanoid(6)}`,
      });

      const agentResult = await runUseCaseDiscoveryAgent(
        {
          industry: 'SAAS',
          value_chain_stages: [
            { id: 'stage_customer_success', name: 'Customer Success', description: 'Post-sale support and retention' },
          ],
          maturity_gaps: [
            { dimension_id: 'dim_ai_adoption', dimension_name: 'AI Adoption Maturity', score: 30, significance: 'high' },
          ],
          pain_points: [{ title: 'Manual customer onboarding', severity: 'high', business_function: 'Customer Success' }],
          business_objectives: ['Improve AI maturity', 'Reduce operational cost'],
          available_enablers: ['CAPTAIN', 'AWS SageMaker', 'Anthropic'],
        },
        { engagementId, tenantId },
      );

      expect(runUseCaseDiscoveryAgentMock).toHaveBeenCalledTimes(1);
      expect(agentResult.output.use_cases).toHaveLength(4);

      const savedUseCases = await useCaseRepository.saveUseCases(engagementId, tenantId, agentResult.output.use_cases);
      expect(savedUseCases).toHaveLength(4);
      for (const uc of savedUseCases) {
        expect(uc.engagementId).toBe(engagementId);
        expect(uc.tenantId).toBe(tenantId);
        expect(uc.status).toBe('GENERATED');
      }

      // ── Step 2: validate at least 3 of them (real service, real DB update) ────────
      const toValidate = savedUseCases.slice(0, 3);
      for (const uc of toValidate) {
        const validated = await useCaseDiscoveryService.validateUseCase(uc.id, { status: 'VALIDATED' }, ctx);
        expect(validated?.status).toBe('VALIDATED');
      }

      // ── Step 3: score them (real deterministic scoring, no AI) ────────────────────
      const scoringCriteria = {
        businessValue: 8,
        revenueImpact: 7,
        costReduction: 6,
        marginImprovement: 5,
        customerImpact: 7,
        strategicImportance: 8,
        dataReadiness: 7,
        techReadiness: 6,
        executionComplexity: 4,
        risk: 3,
        timeToValue: 7,
      };
      for (const uc of toValidate) {
        const scored = await prioritizationService.scoreUseCase(uc.id, scoringCriteria, ctx);
        expect(scored.priorityBand).toBeTruthy();
        expect(scored.useCaseId).toBe(uc.id);
      }

      const scoresForEngagement = await useCaseScoreRepository.listForEngagement(engagementId, tenantId);
      expect(scoresForEngagement).toHaveLength(3);

      // ── Step 4: portfolio narrative (mocked agent, built from the REAL scored rows) ─
      runPrioritizationAgentMock.mockImplementation(async (input: { scored_use_cases: Array<{ use_case_id: string; title: string; weighted_score: number; priority_band: string }> }) => ({
        output: {
          ranked_use_cases: input.scored_use_cases.map((s, idx) => ({
            use_case_id: s.use_case_id,
            rank: idx + 1,
            priority_category: s.priority_band.toLowerCase() as PrioritizationOutput['ranked_use_cases'][number]['priority_category'],
            rationale: `${s.title} scored ${s.weighted_score.toFixed(1)} under the deterministic weighting model.`,
          })),
          portfolio_narrative: PORTFOLIO_NARRATIVE_FIXTURE,
          assumptions: ['Scores reflect the deterministic weighting model; the agent narrative is advisory only.'],
        } satisfies PrioritizationOutput,
        artifactId: `artifact_prioritization_fixture_${nanoid(6)}`,
      }));

      const portfolio = await prioritizationService.generatePortfolioNarrative(engagementId, ctx);

      expect(runPrioritizationAgentMock).toHaveBeenCalledTimes(1);
      expect(portfolio.portfolioNarrative).toBe(PORTFOLIO_NARRATIVE_FIXTURE);
      expect(portfolio.scoredUseCases).toHaveLength(3);
      // The agent narrative must never override the deterministic priorityBand already
      // persisted on each use_case_scores row.
      for (const scored of portfolio.scoredUseCases) {
        const persisted = scoresForEngagement.find((s) => s.useCaseId === scored.useCaseId);
        expect(scored.priorityBand).toBe(persisted?.priorityBand);
      }

      // ── Step 5: blueprint generation (mocked agent + REAL persistence) ─────────────
      runBlueprintAgentMock.mockImplementation(async (input: { prioritized_use_cases: Array<{ id: string; title: string }> }) => {
        const initiatives = input.prioritized_use_cases.map((uc) => ({
          title: uc.title,
          description: `Deliver ${uc.title} as a funded initiative within the transformation roadmap.`,
          related_use_case_ids: [uc.id],
          estimated_budget_low: 50000,
          estimated_budget_high: 120000,
          currency: 'USD',
          expected_benefits: ['Reduced operational cost', 'Faster cycle time'],
          maturity_impact: { dim_ai_adoption: 8, dim_data_knowledge: 5 },
          dependencies: [] as string[],
          recommended_enablers: ['CAPTAIN'],
        }));

        return {
          output: {
            roadmap: [
              {
                phase: '0-90 days' as const,
                initiatives,
                dependencies: [],
                success_metrics: ['Cycle time reduced by 20%', 'Adoption rate above 60%'],
              },
            ],
            budget_estimate: { low: initiatives.length * 50000, high: initiatives.length * 120000, currency: 'USD' },
            governance_model: GOVERNANCE_MODEL_FIXTURE,
            execution_pods: ['Transformation Delivery Pod'],
            kpis: ['Time-to-value', 'Maturity uplift', 'Adoption rate'],
            assumptions: ['Budget ranges are indicative and will be refined during initiative chartering.'],
          } satisfies BlueprintOutput,
          artifactId: `artifact_blueprint_fixture_${nanoid(6)}`,
        };
      });

      const blueprintAgentResult = await runBlueprintAgent(
        {
          prioritized_use_cases: toValidate.map((uc) => ({
            id: uc.id,
            title: uc.title,
            priority_band: scoresForEngagement.find((s) => s.useCaseId === uc.id)?.priorityBand ?? 'FOUNDATION',
            complexity: uc.complexity,
            dependencies: [],
          })),
          business_cases: [],
          time_horizon_months: 36,
          engagement_context: 'SaaS company, enterprise segment, improving AI maturity.',
        },
        { engagementId, tenantId },
      );

      expect(runBlueprintAgentMock).toHaveBeenCalledTimes(1);
      expect(blueprintAgentResult.output.roadmap[0]?.initiatives).toHaveLength(3);

      const { blueprintId, roadmapItemIds } = await blueprintService.saveBlueprintFromAgentOutput(
        engagementId,
        tenantId,
        blueprintAgentResult.output,
      );

      expect(blueprintId).toBeTruthy();
      expect(roadmapItemIds.length).toBeGreaterThan(0);

      // ── Step 6: roadmap items really exist in the DB for this engagement/tenant ────
      const roadmapItemsInDb = await roadmapItemRepository.getRoadmapItemsForEngagement(engagementId, tenantId);

      expect(roadmapItemsInDb.length).toBeGreaterThan(0);
      expect(roadmapItemsInDb.length).toBe(roadmapItemIds.length);
      for (const item of roadmapItemsInDb) {
        expect(item.engagementId).toBe(engagementId);
        expect(item.tenantId).toBe(tenantId);
      }
    },
    60_000,
  );
});
