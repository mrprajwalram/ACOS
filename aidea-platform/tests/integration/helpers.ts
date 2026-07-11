/**
 * Shared setup/teardown helpers for integration tests (M.3 of
 * docs/engineering/platform/implementation-plan/M-testing-strategy.md) that hit the
 * REAL Neon Postgres database via `getDb()` — the exact same DB used for local dev
 * (whatever `DATABASE_URL` is set in the environment, e.g. `.env.local`). There is no
 * separate test DB/branch wired up yet, so every row these helpers create is clearly
 * namespaced with a `test_`-prefixed id (via `nanoid()`, matching the convention
 * already proven in scripts/verify-phase3.ts) and is deleted again by
 * `cleanupTestData()`. Never touch or delete anything that isn't scoped to a
 * `tenantId`/`engagementId` this module itself created.
 *
 * Design decision (per the task's own guidance to prefer per-call freshness): rather
 * than exporting one shared `TEST_TENANT_ID` constant, `createTestEngagement()` mints
 * a brand-new tenant + user + client + engagement (each with its own nanoid suffix) on
 * every call. A single shared constant tenant id would let concurrently-running
 * integration test files stomp on each other's fixtures and cleanup; fresh-per-call
 * ids make every test file's fixtures — and its `cleanupTestData()` call — completely
 * independent of every other test file's. `TEST_ID_PREFIX` below is exported purely so
 * a human (or a one-off cleanup script) can recognize/query for stray fixture rows.
 *
 * Reference seed data (scripts/seed.ts) already provides `template_product40_v1` and
 * its 9 dimensions / 46 questions — fixtures here reference that template by id rather
 * than re-creating it, and cleanup here never deletes template/dimension/question rows
 * since those are shared reference data, not per-test fixtures.
 */
import { and, eq, inArray } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import {
  assessmentQuestions,
  assessmentResponses,
  assessmentRuns,
  clients,
  engagements,
  maturityScores,
  stakeholders,
  tenants,
  users,
} from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { assessmentRunService } from '@/modules/assessment/service/assessment-run-service';
import { responseService } from '@/modules/assessment/service/response-service';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';

/** The seeded reference assessment template every integration test fixture launches against. */
export const TEST_TEMPLATE_ID = 'template_product40_v1';

/**
 * Recognizable prefix used on every id these helpers mint (tenant/user/client/
 * engagement/stakeholder). Not a single shared id — see module doc above for why.
 */
export const TEST_ID_PREFIX = 'test_';

export type TestEngagementFixture = {
  engagementId: string;
  tenantId: string;
  userId: string;
  clientId: string;
  ctx: AuthContext;
};

/**
 * Provisions a fresh tenant + CONSULTANT user + client + engagement, matching the
 * exact fixture shape scripts/verify-phase3.ts inserts directly via Drizzle. Returns a
 * ready-to-use `AuthContext` (role CONSULTANT has create/read/update on `assessmentRun`
 * and `assessmentResponse` per lib/auth/permissions.ts, which is everything the rest of
 * these helpers need).
 */
export async function createTestEngagement(): Promise<TestEngagementFixture> {
  const db = getDb();

  const tenantId = `${TEST_ID_PREFIX}tenant_${nanoid(8)}`;
  const userId = `${TEST_ID_PREFIX}user_${nanoid(8)}`;
  const clientId = `${TEST_ID_PREFIX}client_${nanoid(8)}`;
  const engagementId = `${TEST_ID_PREFIX}eng_${nanoid(8)}`;

  await db.insert(tenants).values({ id: tenantId, name: 'Integration Test Tenant', status: 'ACTIVE' });

  await db.insert(users).values({
    id: userId,
    tenantId,
    clerkUserId: `clerk_${nanoid(8)}`,
    name: 'Integration Test Consultant',
    email: `test-${nanoid(6)}@example.com`,
    role: 'CONSULTANT',
    status: 'ACTIVE',
  });

  await db.insert(clients).values({
    id: clientId,
    tenantId,
    name: 'Integration Test Client Co',
    industry: 'SAAS',
    companySize: 'ENTERPRISE',
    status: 'ACTIVE',
    createdBy: userId,
  });

  await db.insert(engagements).values({
    id: engagementId,
    tenantId,
    clientId,
    name: 'Integration Test Engagement',
    engagementType: 'FULL_ENGAGEMENT',
    objectivesJson: ['Improve AI maturity', 'Reduce operational cost'],
    status: 'ACTIVE',
    currentPhase: 'DISCOVERY',
    leadConsultantId: userId,
    createdBy: userId,
  });

  const ctx: AuthContext = {
    userId,
    clerkUserId: `clerk_${userId}`,
    tenantId,
    role: 'CONSULTANT',
    orgId: tenantId,
  };

  return { engagementId, tenantId, userId, clientId, ctx };
}

/**
 * Calls the REAL `assessmentRunService.launchAssessmentRun(...)` against the seeded
 * `template_product40_v1` template, so this exercises the actual launch code path
 * (permission check, engagement lookup, audit log) instead of hand-inserting a run row.
 *
 * `launchAssessmentRun`'s `stakeholderIds` input is only used for its audit-log entry
 * (`stakeholderCount`) — it does not validate the ids against the `stakeholders`
 * table — so a single placeholder id is sufficient here. `submitAllTestResponses`
 * below creates its own real stakeholder row when it actually needs one.
 */
export async function launchTestAssessmentRun(
  engagementId: string,
  tenantId: string,
  userId: string,
): Promise<string> {
  const ctx: AuthContext = {
    userId,
    clerkUserId: `clerk_${userId}`,
    tenantId,
    role: 'CONSULTANT',
    orgId: tenantId,
  };

  const run = await assessmentRunService.launchAssessmentRun(
    engagementId,
    {
      assessmentTemplateId: TEST_TEMPLATE_ID,
      stakeholderIds: [`${TEST_ID_PREFIX}stakeholder_placeholder_${nanoid(8)}`],
    },
    ctx,
  );

  return run.id;
}

function randomLikertScore(): number {
  return Math.floor(Math.random() * 5) + 1; // 1-5 inclusive
}

/**
 * Submits a randomized-but-valid Likert 1-5 response for every question in the run's
 * assessment template, then drives the run to `SUBMITTED`.
 *
 * State-machine note (see modules/assessment/service/assessment-run-service.ts +
 * modules/assessment/service/response-service.ts): `assessment_run_status` is
 * `CREATED -> IN_PROGRESS -> SUBMITTED -> SCORED -> ARCHIVED`. There is no standalone
 * "markRunSubmitted" export — the `CREATED/IN_PROGRESS -> SUBMITTED` transition only
 * happens inside `responseService.saveResponses()`, once `getCompletionStatus()`
 * reports 100% completion across every `assessmentRequired` stakeholder on the
 * engagement. (`markRunScored` is a distinct, later transition to `SCORED` — not what
 * "submitted" means here.) So this helper creates one throwaway "facilitator-entered"
 * stakeholder (real row, via `engagementRepository.createStakeholders`) purely to make
 * that completion gate satisfiable, then calls the real `saveResponses(...)` with
 * `submit: true` for every question in a single batch — which both persists the
 * responses and flips the run to `SUBMITTED` in the same real code path the survey UI
 * itself uses.
 */
export async function submitAllTestResponses(runId: string, tenantId: string): Promise<void> {
  const db = getDb();

  const run = await assessmentRunService.getAssessmentRun(runId, tenantId);

  const [stakeholder] = await engagementRepository.createStakeholders(run.engagementId, tenantId, [
    {
      name: 'Integration Test Stakeholder',
      email: `test-stakeholder-${nanoid(6)}@example.com`,
      persona: 'CTO',
      assessmentRequired: true,
    },
  ]);

  const questionRows = await db
    .select()
    .from(assessmentQuestions)
    .where(eq(assessmentQuestions.templateId, run.assessmentTemplateId));

  if (questionRows.length === 0) {
    throw new Error(
      `No questions found for template ${run.assessmentTemplateId} — has \`npx tsx scripts/seed.ts\` been run against this DB?`,
    );
  }

  const ctx: AuthContext = {
    userId: `${TEST_ID_PREFIX}facilitator_${nanoid(8)}`,
    clerkUserId: `clerk_${nanoid(8)}`,
    tenantId,
    role: 'CONSULTANT',
    orgId: tenantId,
  };

  await responseService.saveResponses(
    runId,
    stakeholder!.id,
    {
      responses: questionRows.map((q) => ({
        questionId: q.id,
        rawResponse: randomLikertScore(),
        evidenceRefs: [],
      })),
      submit: true,
    },
    ctx,
  );
}

/**
 * Deletes every row created under this engagement/tenant, in FK-safe order (responses
 * → runs → maturity scores → stakeholders → engagement → client → user → tenant),
 * mirroring scripts/verify-phase3.ts's cleanup approach (per-statement `.catch()` so
 * one already-missing row never aborts the rest of cleanup). Never touches
 * `assessment_templates` / `assessment_dimensions` / `assessment_questions` — those
 * are shared seed reference data, not per-test fixtures.
 *
 * Safe to call even if some of these tables have no rows for this engagement/tenant
 * (e.g. a test that never reached the scoring step) — every delete is a no-op then.
 */
export async function cleanupTestData(engagementId: string, tenantId: string): Promise<void> {
  const db = getDb();

  let runIds: string[] = [];
  try {
    const runs = await db
      .select({ id: assessmentRuns.id })
      .from(assessmentRuns)
      .where(and(eq(assessmentRuns.engagementId, engagementId), eq(assessmentRuns.tenantId, tenantId)));
    runIds = runs.map((r) => r.id);
  } catch {
    // Best-effort — if this lookup fails we still attempt the rest of cleanup below.
  }

  if (runIds.length > 0) {
    await db
      .delete(assessmentResponses)
      .where(and(inArray(assessmentResponses.assessmentRunId, runIds), eq(assessmentResponses.tenantId, tenantId)))
      .catch(() => {});
  }

  await db
    .delete(assessmentRuns)
    .where(and(eq(assessmentRuns.engagementId, engagementId), eq(assessmentRuns.tenantId, tenantId)))
    .catch(() => {});

  await db
    .delete(maturityScores)
    .where(and(eq(maturityScores.engagementId, engagementId), eq(maturityScores.tenantId, tenantId)))
    .catch(() => {});

  await db
    .delete(stakeholders)
    .where(and(eq(stakeholders.engagementId, engagementId), eq(stakeholders.tenantId, tenantId)))
    .catch(() => {});

  await db
    .delete(engagements)
    .where(and(eq(engagements.id, engagementId), eq(engagements.tenantId, tenantId)))
    .catch(() => {});

  // `clients`/`users` are scoped by `tenantId` (rather than a specific client/user id,
  // which cleanupTestData's signature doesn't take) — safe because every tenant minted
  // by createTestEngagement() is exclusive to that one engagement's fixtures.
  await db.delete(clients).where(eq(clients.tenantId, tenantId)).catch(() => {});
  await db.delete(users).where(eq(users.tenantId, tenantId)).catch(() => {});
  await db.delete(tenants).where(eq(tenants.id, tenantId)).catch(() => {});
}
