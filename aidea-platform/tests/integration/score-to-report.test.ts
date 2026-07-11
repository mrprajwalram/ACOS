/**
 * Real-database integration test (M.3 of
 * docs/engineering/platform/implementation-plan/M-testing-strategy.md) that chains the
 * back half of the maturity-report journey: a maturity score (inserted directly,
 * bypassing the full assessment-taking flow — that chain is already covered by
 * `tests/integration/assessment-to-score.test.ts`) -> AI interpretation artifact ->
 * expert approval -> report generation -> report approval -> HTML export.
 *
 * Real DB writes throughout (same live Neon Postgres as every other integration test
 * here, via `getDb()` / `DATABASE_URL`). Per the non-negotiable constraint "agent evals
 * non-flaky: mock or golden-file where live model calls are not required", the only
 * things mocked are:
 *   - `@/lib/ai`'s `generateStructuredOutput` — swaps out the real Bedrock call for a
 *     hand-written, schema-valid golden fixture per agent, but still performs the exact
 *     same `ai_artifacts` persistence write that `lib/ai/index.ts` itself does (matching
 *     `workflows/generate-maturity-report.ts`'s real call shape), because the
 *     review/approval/report chain below needs a REAL row to operate on.
 *   - `@vercel/blob`'s `put` — never hits real Vercel Blob storage; returns a
 *     `PutBlobResult`-shaped fake.
 * `@/lib/db` is NOT mocked — every service call below hits the live DB exactly as
 * production code would. `tests/setup.ts` globally mocks Clerk/Inngest/audit only.
 *
 * Because this needs a real `DATABASE_URL`, run it with:
 *   node --env-file=.env.local node_modules/.bin/vitest run tests/integration/score-to-report.test.ts
 * (plain `npx vitest run ...` will NOT have `DATABASE_URL` set unless your shell already
 * exports it, since Vitest itself does not load `.env.local`.)
 */
import { and, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { aiArtifacts, assessmentRuns, maturityScores, reports, reviews } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { getDb } from '@/lib/db';

import { cleanupTestData, createTestEngagement, TEST_ID_PREFIX, TEST_TEMPLATE_ID, type TestEngagementFixture } from './helpers';

// ── Golden fixtures ─────────────────────────────────────────────────────────────────
// Hand-written, schema-valid stand-ins for real Bedrock output — one per agent this
// chain touches. Kept inline (rather than a separate .json) since each needs to satisfy
// a specific Zod schema and is easiest to eyeball alongside that schema's constraints.

/** Matches `MaturityInterpretationOutputSchema` in lib/agents/maturity-interpretation/schema.ts. */
const MATURITY_INTERPRETATION_GOLDEN_FIXTURE = {
  executive_summary:
    "The engagement's overall AI maturity score of 42 places this organization firmly in the " +
    'Product 2.0 band — foundational AI initiatives exist but are not yet systematized across ' +
    'the business. Security and governance practices are notably ahead of the broader profile, ' +
    'while AI adoption and data readiness remain the two most significant constraints on scaling ' +
    'AI-driven value. Persona divergence on AI adoption is high, with technical leadership (CTO) ' +
    'reporting meaningfully higher confidence than the CFO, suggesting business-side stakeholders ' +
    'are not yet seeing tangible AI-driven outcomes even where technical experimentation is underway.',
  maturity_band: 'Product 2.0' as const,
  top_strengths: [
    'Security & governance practices exceed the peer benchmark',
    'Business resilience processes are well-documented and operationally embedded',
    'Commercial model shows early, credible AI monetization signals',
  ],
  top_gaps: [
    'AI adoption remains nascent and concentrated in a handful of teams',
    'Data & knowledge readiness lags what AI initiatives at this scale require',
  ],
  persona_divergence: [
    {
      dimension: 'AI Adoption Maturity',
      interpretation:
        'CTO and CFO perspectives diverge sharply on AI adoption — the CTO rates in-flight pilots ' +
        'as promising while the CFO sees limited evidence of business impact so far.',
    },
  ],
  evidence_refs: ['resp_placeholder_1', 'resp_placeholder_2'],
  confidence_score: 0.8,
  assumptions: [
    'Interpretation assumes the persona sample size is representative of the broader stakeholder population.',
  ],
};

/** Matches `ReportOutputSchema` in lib/agents/report/schema.ts. */
const REPORT_GOLDEN_FIXTURE = {
  executive_summary:
    "This maturity report synthesizes the engagement's AI maturity assessment and expert-approved " +
    'interpretation into a boardroom-ready narrative. The organization scored 42 overall, landing ' +
    'in the Product 2.0 band, with clear strengths in security and governance and a well-documented ' +
    'business resilience posture. The most consequential gaps sit in AI adoption and data & ' +
    "knowledge readiness — both of which materially gate the organization's ability to scale " +
    'AI-driven initiatives beyond isolated pilots. Closing these gaps over the next 12-18 months ' +
    'would meaningfully de-risk the roadmap and accelerate time-to-value on planned AI investments.',
  section_narratives: [
    {
      section: 'Maturity Overview',
      content:
        'The organization currently sits at Product 2.0 maturity, with the strongest capabilities ' +
        'in security & governance and business resilience, and the clearest constraints in AI ' +
        'adoption and data readiness.',
    },
    {
      section: 'Recommended Next Steps',
      content:
        'Prioritize closing the AI adoption and data readiness gaps first, since they gate nearly ' +
        'every downstream AI initiative and currently limit the organization to isolated, ' +
        'non-repeatable pilots.',
    },
  ],
  boardroom_talking_points: [
    'Overall maturity score of 42 places the organization in the Product 2.0 band',
    'Security & governance is a genuine differentiator versus peers',
    'AI adoption and data readiness are the two gating constraints on scaling AI value',
  ],
  appendix_notes: [] as string[],
  assumptions: [] as string[],
};

const GOLDEN_FIXTURES_BY_AGENT: Record<string, Record<string, unknown>> = {
  'maturity-interpretation': MATURITY_INTERPRETATION_GOLDEN_FIXTURE,
  report: REPORT_GOLDEN_FIXTURE,
};

/**
 * Replaces the real Bedrock call in `lib/ai/index.ts`'s `generateStructuredOutput` with
 * a golden fixture lookup by `agentId`, while still performing the exact same
 * `ai_artifacts` insert that function does — so every real caller in this chain
 * (`runMaturityInterpretationAgent`, and `reportService.generateReport`'s internal
 * `runReportAgent` call) gets back a REAL, schema-shaped row to operate on, with only
 * the actual model call faked out.
 */
const generateStructuredOutputMock = vi.fn(
  async (opts: { agentId: string; engagementId: string; tenantId: string; artifactType: string }) => {
    const output = GOLDEN_FIXTURES_BY_AGENT[opts.agentId];
    if (!output) {
      throw new Error(`score-to-report.test.ts: no golden fixture registered for agentId "${opts.agentId}"`);
    }

    const db = getDb();
    const artifactId = nanoid();
    await db.insert(aiArtifacts).values({
      id: artifactId,
      engagementId: opts.engagementId,
      tenantId: opts.tenantId,
      agentId: opts.agentId,
      artifactType: opts.artifactType as (typeof aiArtifacts.$inferInsert)['artifactType'],
      inputHash: `test_hash_${nanoid(8)}`,
      outputJson: output,
      confidenceScore: (output['confidence_score'] as number) ?? 0.7,
      evidenceRefsJson: (output['evidence_refs'] as string[]) ?? [],
      assumptionsJson: (output['assumptions'] as string[]) ?? [],
      status: 'GENERATED',
      version: '1',
    });

    return { output, artifactId };
  },
);

vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: (...args: Parameters<typeof generateStructuredOutputMock>) =>
    generateStructuredOutputMock(...args),
}));

const putMock = vi.fn();
vi.mock('@vercel/blob', () => ({ put: (...args: unknown[]) => putMock(...args) }));

const { runMaturityInterpretationAgent } = await import('@/lib/agents/maturity-interpretation/run');
const { reviewTaskService } = await import('@/modules/expert-audit/service/review-task-service');
const { approvalService } = await import('@/modules/expert-audit/service/approval-service');
const { reportService, ArtifactNotApprovedError } = await import('@/modules/reporting/service/report-service');
const { exportService } = await import('@/modules/reporting/service/export-service');

const FAKE_BLOB_URL = 'https://fake.blob.test/report.html';

const DIMENSION_SCORES = {
  dim_ai_adoption: 30,
  dim_eng_productivity: 55,
  dim_intelligent_ops: 45,
  dim_platformization: 40,
  dim_commercial_model: 50,
  dim_business_resilience: 48,
  dim_data_knowledge: 35,
  dim_security_governance: 60,
  dim_operating_model: 42,
};

describe('score-to-report integration (real DB, mocked AI + blob storage)', () => {
  let fixture: TestEngagementFixture;
  let reviewerCtx: AuthContext;
  let assessmentRunId: string;
  let maturityScoreId: string;
  let artifactId: string;
  let reportId: string;

  beforeAll(async () => {
    fixture = await createTestEngagement();
    reviewerCtx = {
      userId: `${TEST_ID_PREFIX}reviewer_${nanoid(8)}`,
      clerkUserId: `clerk_reviewer_${nanoid(8)}`,
      tenantId: fixture.tenantId,
      role: 'REVIEWER',
      orgId: fixture.tenantId,
    };

    const db = getDb();

    // Maturity score row inserted directly (bypassing the full assessment-taking flow,
    // which `assessment-to-score.test.ts` already covers) — matching the exact fixture
    // shape scripts/verify-phase3.ts inserts, including the assessment_runs row its
    // `assessmentRunId` FK requires.
    assessmentRunId = `${TEST_ID_PREFIX}run_${nanoid(8)}`;
    await db.insert(assessmentRuns).values({
      id: assessmentRunId,
      engagementId: fixture.engagementId,
      tenantId: fixture.tenantId,
      assessmentTemplateId: TEST_TEMPLATE_ID,
      status: 'SCORED',
      createdBy: fixture.userId,
    });

    maturityScoreId = `${TEST_ID_PREFIX}score_${nanoid(8)}`;
    await db.insert(maturityScores).values({
      id: maturityScoreId,
      engagementId: fixture.engagementId,
      tenantId: fixture.tenantId,
      assessmentRunId,
      overallScore: 42,
      maturityBand: 'Product 2.0',
      dimensionScoresJson: DIMENSION_SCORES,
      personaScoresJson: {},
      confidenceScore: 0.8,
    });
  }, 30_000);

  afterAll(async () => {
    // `cleanupTestData` (helpers.ts) doesn't know about `reviews`/`ai_artifacts`/
    // `reports` — clean those up ourselves first, in FK-safe order (reviews reference
    // ai_artifacts.id with no cascade), matching the shared helper's per-statement
    // `.catch(() => {})` style, then hand off to it for everything else.
    const db = getDb();
    await db
      .delete(reviews)
      .where(and(eq(reviews.engagementId, fixture.engagementId), eq(reviews.tenantId, fixture.tenantId)))
      .catch(() => {});
    await db
      .delete(reports)
      .where(and(eq(reports.engagementId, fixture.engagementId), eq(reports.tenantId, fixture.tenantId)))
      .catch(() => {});
    await db
      .delete(aiArtifacts)
      .where(and(eq(aiArtifacts.engagementId, fixture.engagementId), eq(aiArtifacts.tenantId, fixture.tenantId)))
      .catch(() => {});

    await cleanupTestData(fixture.engagementId, fixture.tenantId);
  }, 30_000);

  it('persists the maturity score row directly, bypassing the assessment flow', async () => {
    const db = getDb();
    const rows = await db
      .select()
      .from(maturityScores)
      .where(and(eq(maturityScores.id, maturityScoreId), eq(maturityScores.tenantId, fixture.tenantId)));

    expect(rows).toHaveLength(1);
    expect(rows[0]!.overallScore).toBe(42);
    expect(rows[0]!.maturityBand).toBe('Product 2.0');
  });

  it('runMaturityInterpretationAgent (AI call mocked) writes a real, schema-shaped ai_artifacts row', async () => {
    const result = await runMaturityInterpretationAgent(
      {
        overall_score: 42,
        maturity_band: 'Product 2.0',
        dimension_scores: DIMENSION_SCORES,
        persona_divergence: [
          {
            dimension_id: 'dim_ai_adoption',
            divergence_level: 'HIGH',
            scores: [
              { persona: 'CTO', score: 45 },
              { persona: 'CFO', score: 15 },
            ],
          },
        ],
        evidence_refs: ['resp_placeholder_1', 'resp_placeholder_2'],
      },
      { engagementId: fixture.engagementId, tenantId: fixture.tenantId },
    );

    artifactId = result.artifactId;
    expect(result.output.maturity_band).toBe('Product 2.0');
    expect(generateStructuredOutputMock).toHaveBeenCalledWith(
      expect.objectContaining({ agentId: 'maturity-interpretation', artifactType: 'MATURITY_INTERPRETATION' }),
    );

    const db = getDb();
    const [row] = await db
      .select()
      .from(aiArtifacts)
      .where(and(eq(aiArtifacts.id, artifactId), eq(aiArtifacts.tenantId, fixture.tenantId)));

    expect(row).toBeTruthy();
    expect(row!.artifactType).toBe('MATURITY_INTERPRETATION');
    expect(row!.status).toBe('GENERATED');
    expect(row!.outputJson).toMatchObject({ maturity_band: 'Product 2.0' });
  }, 30_000);

  it('generateReport throws ArtifactNotApprovedError before the artifact is approved (negative path)', async () => {
    await expect(
      reportService.generateReport(fixture.engagementId, 'MATURITY', [artifactId], fixture.ctx),
    ).rejects.toThrow(ArtifactNotApprovedError);
  });

  it('moves the artifact through the real expert-approval flow to APPROVED', async () => {
    const task = await reviewTaskService.createReviewTask({
      engagementId: fixture.engagementId,
      tenantId: fixture.tenantId,
      artifactId,
      assignedTo: reviewerCtx.userId,
    });

    const updatedTask = await reviewTaskService.completeReview(task.id, { decision: 'APPROVED' }, reviewerCtx);
    expect(updatedTask.status).toBe('APPROVED');

    const isApproved = await approvalService.isArtifactApproved(artifactId, fixture.tenantId);
    expect(isApproved).toBe(true);
    await expect(approvalService.assertArtifactApproved(artifactId, fixture.tenantId)).resolves.not.toThrow();
  }, 30_000);

  it('generateReport succeeds once the artifact is approved, persisting a GENERATED report', async () => {
    const report = await reportService.generateReport(fixture.engagementId, 'MATURITY', [artifactId], fixture.ctx);

    reportId = report.id;
    expect(report.status).toBe('GENERATED');
    expect(report.reportType).toBe('MATURITY');
    expect(report.sections.length).toBeGreaterThan(0);
    expect(report.sections[0]!.title).toBe('Executive Summary');
  }, 30_000);

  it('exportReportHtml rejects the report before it is approved (negative path)', async () => {
    await expect(exportService.exportReportHtml(reportId, reviewerCtx)).rejects.toThrow(ArtifactNotApprovedError);
    expect(putMock).not.toHaveBeenCalled();
  }, 30_000);

  it('approveReport transitions the report to APPROVED', async () => {
    const approved = await reportService.approveReport(reportId, reviewerCtx);
    expect(approved.status).toBe('APPROVED');

    const db = getDb();
    const [row] = await db.select().from(reports).where(and(eq(reports.id, reportId), eq(reports.tenantId, fixture.tenantId)));
    expect(row!.status).toBe('APPROVED');
  }, 30_000);

  it('exportReportHtml uploads to (mocked) blob storage and persists the export URL + PUBLISHED status', async () => {
    putMock.mockResolvedValue({
      url: FAKE_BLOB_URL,
      downloadUrl: FAKE_BLOB_URL,
      pathname: 'fake',
      contentType: 'text/html',
      contentDisposition: 'inline',
      etag: 'fake-etag',
    });

    const { url } = await exportService.exportReportHtml(reportId, reviewerCtx);

    expect(url).toBe(FAKE_BLOB_URL);
    expect(putMock).toHaveBeenCalledTimes(1);

    const db = getDb();
    const [row] = await db.select().from(reports).where(and(eq(reports.id, reportId), eq(reports.tenantId, fixture.tenantId)));

    expect(row).toBeTruthy();
    expect(row!.exportUrl).toBe(FAKE_BLOB_URL);
    expect(row!.status).toBe('PUBLISHED');
  }, 30_000);
});
