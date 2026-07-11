/**
 * Real-database integration test (M.3 of
 * docs/engineering/platform/implementation-plan/M-testing-strategy.md) that drives the
 * actual chain: create engagement -> launch assessment run -> submit responses ->
 * calculate maturity score -> verify persisted with correct tenant isolation.
 *
 * This intentionally does NOT mock `@/lib/db` — it runs against the real Neon Postgres
 * database configured via `DATABASE_URL` (see `.env.local`), using the same helpers
 * (`tests/integration/helpers.ts`) that already exercise the real service layer end to
 * end. `tests/setup.ts` only globally mocks Clerk/Inngest/audit, so `@/lib/db` and every
 * real service call below hits the live DB exactly as production code would.
 *
 * There is no `calculateAndSave`-style single-call helper in the codebase — the real
 * production path (workflows/generate-maturity-report.ts) explicitly splits
 * calculation and persistence into two steps:
 *   1. assessmentRunService.getResponsesForScoring(...)
 *   2. scoringService.calculateMaturityScore(...)
 *   3. maturityRepository.saveMaturityScore(...)
 * This test calls those same three real functions, in the same order, rather than
 * inventing a method that doesn't exist.
 *
 * Because this needs a real `DATABASE_URL`, run it with:
 *   node --env-file=.env.local node_modules/.bin/vitest run tests/integration/assessment-to-score.test.ts --config vitest.config.ts
 * (plain `npx vitest run ...` will NOT have `DATABASE_URL` set unless your shell
 * already exports it, since Vitest itself does not load `.env.local`.)
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { maturityScores } from '@/db/schema';
import { getDb } from '@/lib/db';
import { assessmentRunService } from '@/modules/assessment/service/assessment-run-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { scoringService } from '@/modules/maturity-index/service/scoring-service';
import { and, eq } from 'drizzle-orm';

import {
  cleanupTestData,
  createTestEngagement,
  launchTestAssessmentRun,
  submitAllTestResponses,
  type TestEngagementFixture,
} from './helpers';

describe('assessment-to-score integration (real DB)', () => {
  let fixture: TestEngagementFixture;
  let runId: string;

  beforeAll(async () => {
    fixture = await createTestEngagement();
    runId = await launchTestAssessmentRun(fixture.engagementId, fixture.tenantId, fixture.userId);
  }, 30_000);

  afterAll(async () => {
    // Guard against `beforeAll` itself failing (e.g. missing `DATABASE_URL`) — in that
    // case `fixture` never got assigned, and there is nothing to clean up.
    if (fixture) {
      await cleanupTestData(fixture.engagementId, fixture.tenantId);
    }
  }, 30_000);

  // `submitAllTestResponses` drives `responseService.saveResponses`, which does a
  // sequential (question lookup + existing-response lookup + insert/update) round trip
  // per question over the Neon HTTP driver (no connection pooling) — for the seeded
  // ~46-question template that's ~130+ sequential network round trips, comfortably
  // exceeding Vitest's default 30s test timeout under real network latency even though
  // nothing is actually stuck.
  it('submitting all responses drives the run to SUBMITTED', async () => {
    await submitAllTestResponses(runId, fixture.tenantId);

    const run = await assessmentRunService.getAssessmentRun(runId, fixture.tenantId);

    expect(run.status).toBe('SUBMITTED');
    expect(run.id).toBe(runId);
    expect(run.tenantId).toBe(fixture.tenantId);
  }, 90_000);

  it('calculateMaturityScore (via the real load -> calculate -> save chain) produces a valid score', async () => {
    const { responses, dimensions, stakeholders, clientIndustry, clientSegment } =
      await assessmentRunService.getResponsesForScoring(runId, fixture.tenantId);

    expect(responses.length).toBeGreaterThan(0);
    expect(dimensions.length).toBeGreaterThan(0);

    const result = await scoringService.calculateMaturityScore(
      runId,
      responses,
      dimensions,
      stakeholders,
      clientIndustry,
      clientSegment,
      false,
    );

    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(result.maturityBand).toMatch(/Product [1-4]\.0/);
    expect(result.confidenceScore).toBeGreaterThan(0);

    const saved = await maturityRepository.saveMaturityScore({
      engagementId: fixture.engagementId,
      tenantId: fixture.tenantId,
      assessmentRunId: runId,
      overallScore: result.overallScore,
      maturityBand: result.maturityBand,
      dimensionScoresJson: Object.fromEntries(
        result.dimensionScores.map((d) => [d.dimensionId, d.normalizedScore]),
      ),
      personaScoresJson: result.personaScores,
      benchmarkComparisonJson: result.benchmarkComparison ?? null,
      confidenceScore: result.confidenceScore,
      calculationVersion: result.calculationVersion,
    });

    expect(saved.id).toBeTruthy();
    expect(saved.overallScore).toBe(result.overallScore);

    await assessmentRunService.markRunScored(runId, fixture.tenantId);
  }, 30_000);

  it('persists the maturity score to the DB with correct tenant isolation', async () => {
    const db = getDb();

    const rows = await db
      .select()
      .from(maturityScores)
      .where(
        and(eq(maturityScores.engagementId, fixture.engagementId), eq(maturityScores.tenantId, fixture.tenantId)),
      );

    expect(rows).toHaveLength(1);

    const row = rows[0]!;
    expect(row.tenantId).toBe(fixture.tenantId);
    expect(row.engagementId).toBe(fixture.engagementId);
    expect(row.assessmentRunId).toBe(runId);
    expect(row.overallScore).toBeGreaterThanOrEqual(0);
    expect(row.overallScore).toBeLessThanOrEqual(100);
    expect(row.maturityBand).toMatch(/Product [1-4]\.0/);
    expect(row.confidenceScore).toBeGreaterThan(0);

    // Tenant isolation: the same DB read scoped to a different (bogus) tenant id must
    // return nothing for this engagement.
    const wrongTenantRows = await db
      .select()
      .from(maturityScores)
      .where(and(eq(maturityScores.engagementId, fixture.engagementId), eq(maturityScores.tenantId, 'test_tenant_someone_else')));

    expect(wrongTenantRows).toHaveLength(0);

    const latest = await maturityRepository.getLatestMaturityScore(fixture.engagementId, fixture.tenantId);
    expect(latest?.id).toBe(row.id);
    expect(latest?.tenantId).toBe(fixture.tenantId);
  }, 30_000);
});
