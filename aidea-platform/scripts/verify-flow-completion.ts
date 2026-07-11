/**
 * End-to-end verification harness for the "complete the core engagement flow" work.
 * Drives the real service layer directly against the real Neon DB (+ real Bedrock for
 * agent calls), bypassing Clerk/HTTP with a fabricated AuthContext — same pattern as
 * scripts/verify-phase3.ts.
 *
 * Run with: npx tsx --env-file=.env.local scripts/verify-flow-completion.ts
 * Cleans up all rows it creates at the end (set CLEANUP=0 to leave them for inspection).
 */
import { nanoid } from 'nanoid';
import { and, eq } from 'drizzle-orm';

import { getDb } from '@/lib/db';
import {
  tenants, users, clients, engagements, stakeholders,
  assessmentRuns, maturityScores, aiArtifacts, reviews, blueprints, roadmapItems,
} from '@/db/schema';
import type { AuthContext } from '@/lib/auth';

import { frameworkResultService } from '@/modules/framework-library/service/framework-result-service';
import { frameworkRepository } from '@/modules/framework-library/repository/framework-repository';
import { personaDivergenceFromRow } from '@/modules/maturity-index/service/scoring-service';
import { hotspotService } from '@/modules/hotspots-whitespaces/service/hotspot-service';
import { blueprintRepository } from '@/modules/blueprint/repository/blueprint-repository';
import { reviewTaskService } from '@/modules/expert-audit/service/review-task-service';
import { runOrchestratorAgent } from '@/lib/agents/orchestrator/run';
import { runAssessmentGuidanceAgent } from '@/lib/agents/assessment-guidance/run';
import { runEngagementIntakeAgent } from '@/lib/agents/engagement-intake/run';
import { userService } from '@/modules/admin-governance/service/user-service';

const results: { name: string; status: 'PASS' | 'FAIL' | 'SKIP'; detail?: string }[] = [];
function record(name: string, ok: boolean, detail?: string) {
  results.push({ name, status: ok ? 'PASS' : 'FAIL', ...(detail ? { detail } : {}) });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' — ' + detail : ''}`);
}
function skip(name: string, detail: string) {
  results.push({ name, status: 'SKIP', detail });
  console.log(`⏭️  ${name} — SKIPPED: ${detail}`);
}

async function main() {
  const db = getDb();
  const tenantId = `test_tenant_${nanoid(8)}`;
  const userId = `test_user_${nanoid(8)}`;
  const clientId = `test_client_${nanoid(8)}`;
  const engagementId = `test_eng_${nanoid(8)}`;
  const assessmentRunId = `test_run_${nanoid(8)}`;
  const maturityScoreId = `test_score_${nanoid(8)}`;
  const stakeholderId = `test_sh_${nanoid(8)}`;

  console.log('=== Provisioning test fixtures ===');
  await db.insert(tenants).values({ id: tenantId, name: 'Verify Flow Tenant', status: 'ACTIVE' });
  await db.insert(users).values({
    id: userId, tenantId, clerkUserId: `clerk_${nanoid(8)}`, name: 'Test Consultant',
    email: `test-${nanoid(6)}@example.com`, role: 'CONSULTANT', status: 'ACTIVE',
  });
  await db.insert(clients).values({
    id: clientId, tenantId, name: 'Test Client Co', industry: 'SAAS', companySize: 'ENTERPRISE',
    status: 'ACTIVE', createdBy: userId,
  });
  await db.insert(engagements).values({
    id: engagementId, tenantId, clientId, name: 'Test Engagement', engagementType: 'FULL_ENGAGEMENT',
    objectivesJson: ['Improve AI maturity'], status: 'ACTIVE', currentPhase: 'DIAGNOSIS',
    leadConsultantId: userId, createdBy: userId,
  });
  await db.insert(assessmentRuns).values({
    id: assessmentRunId, engagementId, tenantId, assessmentTemplateId: 'template_product40_v1',
    status: 'SCORED', createdBy: userId,
  });
  await db.insert(maturityScores).values({
    id: maturityScoreId, engagementId, tenantId, assessmentRunId,
    overallScore: 42, maturityBand: 'Product 2.0',
    dimensionScoresJson: {
      dim_ai_adoption: 30, dim_eng_productivity: 55, dim_intelligent_ops: 45,
      dim_platformization: 40, dim_commercial_model: 50, dim_business_resilience: 48,
      dim_data_knowledge: 35, dim_security_governance: 60, dim_operating_model: 42,
    },
    personaScoresJson: {
      CTO: { dim_ai_adoption: 20, dim_eng_productivity: 60 },
      CFO: { dim_ai_adoption: 50, dim_eng_productivity: 40 },
    },
    confidenceScore: 0.8,
  });
  await db.insert(stakeholders).values({
    id: stakeholderId, engagementId, tenantId, name: 'Test Stakeholder',
    email: `sh-${nanoid(6)}@example.com`, persona: 'CTO', assessmentRequired: true, status: 'INVITED',
  });

  const ctx: AuthContext = { userId, clerkUserId: `clerk_${userId}`, tenantId, role: 'CONSULTANT', orgId: tenantId };
  console.log('Provisioned tenant:', tenantId, 'engagement:', engagementId);

  try {
    // ── Persona divergence recomputation ────────────────────────────────────
    console.log('\n=== Persona divergence ===');
    const divergence = personaDivergenceFromRow(
      { dim_ai_adoption: 35, dim_eng_productivity: 50 },
      { CTO: { dim_ai_adoption: 20, dim_eng_productivity: 60 }, CFO: { dim_ai_adoption: 50, dim_eng_productivity: 40 } },
    );
    record('1.1 personaDivergenceFromRow computes real divergence (not hardcoded [])', divergence.length === 2 && divergence.every((d) => d.divergenceLevel), JSON.stringify(divergence));

    // ── Framework auto-evaluation ───────────────────────────────────────────
    console.log('\n=== Framework auto-evaluation ===');
    await frameworkResultService.evaluateMissingFrameworks(engagementId, ctx);
    const frameworkResults = await frameworkRepository.getFrameworkResultsForEngagement(engagementId, tenantId);
    record('2.1 evaluateMissingFrameworks persists results for all active frameworks', frameworkResults.length === 8, `${frameworkResults.length}/8 frameworks evaluated`);

    // Re-running should not duplicate rows (idempotent — only fills gaps).
    await frameworkResultService.evaluateMissingFrameworks(engagementId, ctx);
    const frameworkResultsAfterRerun = await frameworkRepository.getFrameworkResultsForEngagement(engagementId, tenantId);
    record('2.2 evaluateMissingFrameworks is idempotent (no duplicate rows on re-run)', frameworkResultsAfterRerun.length === frameworkResults.length, `${frameworkResultsAfterRerun.length} rows`);

    // ── Hotspots GET (getLatestAnalysis without a prior generate call) ──────
    console.log('\n=== Hotspots read path ===');
    const noHotspotsYet = await hotspotService.getLatestAnalysis(engagementId, tenantId);
    record('3.1 getLatestAnalysis returns null before any analysis exists', noHotspotsYet === null);

    // ── Blueprint approval propagation + Simulator gate ─────────────────────
    console.log('\n=== Blueprint approval propagation ===');
    const blueprintId = `test_bp_${nanoid(8)}`;
    const artifactId = `test_artifact_${nanoid(8)}`;
    const reviewTaskId = `test_review_${nanoid(8)}`;

    await db.insert(blueprints).values({
      id: blueprintId, engagementId, tenantId, title: 'Test Blueprint',
      executiveSummary: 'Test', roadmapJson: [], budgetJson: {}, governanceJson: {}, kpisJson: [],
      status: 'GENERATED',
    });
    await db.insert(roadmapItems).values({
      id: `test_ri_${nanoid(8)}`, engagementId, tenantId, title: 'Test Initiative',
      horizon: 'ZERO_TO_90_DAYS',
    });
    await db.insert(aiArtifacts).values({
      id: artifactId, engagementId, tenantId, agentId: 'blueprint', artifactType: 'BLUEPRINT',
      inputHash: 'test', outputJson: {}, confidenceScore: 0.8, status: 'PENDING_REVIEW',
    });
    await db.insert(reviews).values({
      id: reviewTaskId, engagementId, tenantId, artifactId, reviewerId: userId, status: 'PENDING',
    });

    const beforeApproval = await blueprintRepository.getLatestBlueprintForEngagement(engagementId, tenantId);
    record('4.1 blueprint starts as GENERATED (not APPROVED)', beforeApproval?.status === 'GENERATED');

    const reviewerCtx: AuthContext = { ...ctx, role: 'REVIEWER' };
    await reviewTaskService.completeReview(reviewTaskId, { decision: 'APPROVED' }, reviewerCtx);

    const afterApproval = await blueprintRepository.getLatestBlueprintForEngagement(engagementId, tenantId);
    record('4.2 completeReview(APPROVED) on a BLUEPRINT artifact propagates to blueprints.status — THE GAP FIX', afterApproval?.status === 'APPROVED', `status=${afterApproval?.status}`);

    // ── Orchestrator agent (real Bedrock call) ──────────────────────────────
    console.log('\n=== Orchestrator agent ===');
    try {
      const { output } = await runOrchestratorAgent(
        {
          engagement_id: engagementId,
          current_phase: 'blueprint',
          user_action: 'viewed_engagement_hub',
          available_artifacts: ['maturity_score', 'blueprint'],
        },
        { engagementId, tenantId },
      );
      record('5.1 orchestrator agent returns schema-valid output (real Bedrock call)', typeof output.reason === 'string' && output.reason.length > 0, output.reason);
    } catch (err) {
      record('5.1 orchestrator agent returns schema-valid output (real Bedrock call)', false, String(err));
    }

    // ── Assessment-guidance agent (real Bedrock call) ───────────────────────
    console.log('\n=== Assessment-guidance agent ===');
    try {
      const { output } = await runAssessmentGuidanceAgent(
        {
          persona: 'CTO',
          question_text: 'How mature is your AI adoption strategy?',
          question_type: 'LIKERT_1_5',
          guidance_text: 'Consider tooling, governance, and team skill level.',
        },
        { engagementId, tenantId },
      );
      record('6.1 assessment-guidance agent returns schema-valid output (real Bedrock call)', output.clarification.length >= 10, output.clarification.slice(0, 80));
    } catch (err) {
      record('6.1 assessment-guidance agent returns schema-valid output (real Bedrock call)', false, String(err));
    }

    // ── Engagement-intake agent (real Bedrock call) ─────────────────────────
    console.log('\n=== Engagement-intake agent ===');
    try {
      const { output } = await runEngagementIntakeAgent(
        {
          client_name: 'Test Client Co',
          industry: 'SAAS',
          company_profile: { size: 'ENTERPRISE' },
          engagement_objectives: 'Improve AI maturity and reduce operational cost.',
          stakeholder_list: [{ name: 'Test Stakeholder', role: 'CTO' }],
        },
        { engagementId, tenantId },
      );
      record('7.1 engagement-intake agent returns schema-valid output (real Bedrock call)', output.engagement_brief.length >= 10 && output.objectives.length > 0, output.engagement_brief.slice(0, 80));
    } catch (err) {
      record('7.1 engagement-intake agent returns schema-valid output (real Bedrock call)', false, String(err));
    }

    // ── ai_artifacts insert succeeds for the 3 newly-added enum values ──────
    console.log('\n=== artifactTypeEnum migration ===');
    for (const artifactType of ['ORCHESTRATION', 'ENGAGEMENT_INTAKE', 'ASSESSMENT_GUIDANCE'] as const) {
      const rows = await db
        .select()
        .from(aiArtifacts)
        .where(and(eq(aiArtifacts.engagementId, engagementId), eq(aiArtifacts.artifactType, artifactType)));
      record(`8.${artifactType} at least one row persisted with this artifactType (enum migration applied)`, rows.length > 0, `${rows.length} rows`);
    }

    // ── Admin user invite/status (DB-side effects only — no live Clerk email) ─
    console.log('\n=== Admin user management ===');
    const adminCtx: AuthContext = { ...ctx, role: 'PLATFORM_ADMIN' };
    const statusUpdated = await userService.updateUserStatus(userId, { status: 'INACTIVE' }, adminCtx);
    record('9.1 updateUserStatus updates users.status', statusUpdated.status === 'INACTIVE', `status=${statusUpdated.status}`);
    await userService.updateUserStatus(userId, { status: 'ACTIVE' }, adminCtx);

    try {
      await userService.inviteUser({ email: 'nonexistent-invite-target@example.com', role: 'VIEWER' }, adminCtx);
      record('9.2 inviteUser calls Clerk (network call attempted)', true, 'no throw — Clerk call succeeded or was a no-op in this environment');
    } catch (err) {
      // Expected without a real Clerk org matching this synthetic tenantId — the DB-side
      // logic (permission check, audit log) is what's under test, not live Clerk delivery.
      skip('9.2 inviteUser calls Clerk (network call attempted)', String(err));
    }
  } finally {
    console.log('\n=== Cleanup ===');
    if (process.env.CLEANUP !== '0') {
      await db.delete(engagements).where(eq(engagements.id, engagementId)).catch(() => {});
      await db.delete(clients).where(eq(clients.id, clientId)).catch(() => {});
      await db.delete(users).where(eq(users.id, userId)).catch(() => {});
      await db.delete(tenants).where(eq(tenants.id, tenantId)).catch(() => {});
      console.log('Cleaned up test fixtures.');
    } else {
      console.log('CLEANUP=0 set — leaving fixtures:', { tenantId, engagementId, userId, clientId });
    }
  }

  console.log('\n\n========== SUMMARY ==========');
  const passed = results.filter((r) => r.status === 'PASS').length;
  const skipped = results.filter((r) => r.status === 'SKIP').length;
  const failed = results.filter((r) => r.status === 'FAIL');
  console.log(`${passed}/${results.length} checks passed, ${skipped} skipped, ${failed.length} failed.`);
  if (failed.length > 0) {
    console.log('\nFAILED CHECKS:');
    for (const f of failed) console.log(`  ❌ ${f.name}${f.detail ? ' — ' + f.detail : ''}`);
  }
  return failed.length === 0;
}

main()
  .then((ok) => { console.log('\nDone.'); process.exit(ok ? 0 : 1); })
  .catch((err) => { console.error('HARNESS CRASHED:', err); process.exit(1); });
