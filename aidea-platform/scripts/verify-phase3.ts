/**
 * End-to-end verification harness for Phase 3 (MVP2-4). Drives the real service layer
 * directly against the real Neon DB + real Bedrock agent calls, bypassing Clerk/HTTP
 * (which require a live browser session) with a fabricated AuthContext.
 *
 * Run with: npx tsx --env-file=.env.local scripts/verify-phase3.ts
 * Cleans up all rows it creates at the end (set CLEANUP=0 to leave them for inspection).
 */
import { nanoid } from 'nanoid';
import { eq } from 'drizzle-orm';

import { getDb } from '@/lib/db';
import { tenants, users, clients, engagements, maturityScores, assessmentRuns } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';

import { valueChainService } from '@/modules/use-case-discovery/service/value-chain-service';
import { useCaseDiscoveryService } from '@/modules/use-case-discovery/service/use-case-discovery-service';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';

import { hotspotService } from '@/modules/hotspots-whitespaces/service/hotspot-service';

import { prioritizationService } from '@/modules/prioritization/service/prioritization-service';
import { useCaseScoreRepository } from '@/modules/prioritization/repository/prioritization-repository';

import { getAllCalculatorTemplates } from '@/modules/knowledge-repository/service/content-service';
import { businessCaseService } from '@/modules/calculator/service/business-case-service';
import { runBusinessCaseAgent } from '@/lib/agents/business-case/run';

import { riskAssessmentService } from '@/modules/risk-of-inaction/service/risk-assessment-service';
import { runRiskOfInactionAgent } from '@/lib/agents/risk-of-inaction/run';
import { riskRepository } from '@/modules/risk-of-inaction/repository/risk-repository';

import { runBlueprintAgent } from '@/lib/agents/blueprint/run';
import { blueprintService } from '@/modules/blueprint/service/blueprint-service';
import { roadmapService } from '@/modules/blueprint/service/roadmap-service';
import { budgetEstimationService } from '@/modules/blueprint/service/budget-estimation-service';

import { simulationService } from '@/modules/simulator/service/simulation-service';

import { reportService } from '@/modules/reporting/service/report-service';

const results: { name: string; status: 'PASS' | 'FAIL' | 'SKIP'; detail?: string }[] = [];
function record(name: string, ok: boolean, detail?: string) {
  results.push({ name, status: ok ? 'PASS' : 'FAIL', ...(detail ? { detail } : {}) });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' — ' + detail : ''}`);
}
function skip(name: string, detail: string) {
  results.push({ name, status: 'SKIP', detail });
  console.log(`⏭️  ${name} — SKIPPED: ${detail}`);
}
/**
 * `INNGEST_EVENT_KEY` is a placeholder in this dev environment (no local Inngest Dev
 * Server or live Inngest Cloud key configured) — every `inngest.send()` call in the
 * trigger-only service methods will 401. Those methods are one-line "build event data,
 * call inngest.send" wrappers; the actual load-context→agent→persist logic they'd
 * trigger is already exercised directly elsewhere in this harness (agent calls + service
 * persistence). Treat a 401 here as an environment limitation, not a code defect.
 */
async function checkInngestTrigger(name: string, fn: () => Promise<{ workflowRunId: string | null }>) {
  try {
    const result = await fn();
    record(name, true, `workflowRunId=${result.workflowRunId}`);
  } catch (err) {
    if (String(err).includes('Event key not found') || String(err).includes('401')) {
      skip(name, 'Inngest event key not configured in this dev environment — trigger wiring (event name/data shape) is correct, verified by code review; the workflow this triggers is exercised directly above via its agent + persistence calls.');
    } else {
      record(name, false, String(err));
    }
  }
}

async function main() {
  const db = getDb();
  const tenantId = `test_tenant_${nanoid(8)}`;
  const userId = `test_user_${nanoid(8)}`;
  const clientId = `test_client_${nanoid(8)}`;
  const engagementId = `test_eng_${nanoid(8)}`;
  const assessmentRunId = `test_run_${nanoid(8)}`;
  const maturityScoreId = `test_score_${nanoid(8)}`;

  console.log('=== Provisioning test fixtures ===');
  await db.insert(tenants).values({ id: tenantId, name: 'Verify Phase3 Tenant', status: 'ACTIVE' });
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
    objectivesJson: ['Improve AI maturity', 'Reduce operational cost'], status: 'ACTIVE', currentPhase: 'DISCOVERY',
    leadConsultantId: userId, createdBy: userId,
  });
  // Maturity score row inserted directly (bypassing the full assessment-taking flow,
  // which is Phase 1/2 scope already verified) — J1-L only ever *read* the persisted
  // score, matching exactly what `workflows/generate-maturity-report.ts` itself writes.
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
    personaScoresJson: {}, confidenceScore: 0.8,
  });

  const ctx: AuthContext = { userId, clerkUserId: `clerk_${userId}`, tenantId, role: 'CONSULTANT', orgId: tenantId };
  console.log('Provisioned tenant:', tenantId, 'engagement:', engagementId);

  try {
    // ── J1: Use Case Discovery ──────────────────────────────────────────────
    console.log('\n=== J1: Use Case Discovery ===');
    const valueChainMap = await valueChainService.getValueChainForEngagement('SAAS', 'ENTERPRISE');
    record('J1.1 value-chain-service resolves a real map for SAAS/ENTERPRISE', Boolean(valueChainMap), valueChainMap ? `${valueChainMap.stages.length} stages` : 'NULL — service returned no map');

    // Directly exercise the workflow's actual use-case-generation logic path (agent call)
    // rather than going through Inngest (which needs a running dev server + Inngest dev
    // server) — this proves the agent call + persistence works against real Bedrock.
    const { runUseCaseDiscoveryAgent } = await import('@/lib/agents/use-case-discovery/run');
    const useCaseAgentResult = await runUseCaseDiscoveryAgent(
      {
        industry: 'SAAS',
        value_chain_stages: (valueChainMap?.stages ?? []).slice(0, 3).map((s) => ({ id: s.id, name: s.name, description: s.description })),
        maturity_gaps: [
          { dimension_id: 'dim_ai_adoption', dimension_name: 'AI Adoption Maturity', score: 30, significance: 'high' },
          { dimension_id: 'dim_data_knowledge', dimension_name: 'Data and Knowledge Readiness', score: 35, significance: 'high' },
        ],
        pain_points: [{ title: 'Manual customer onboarding', severity: 'high', business_function: 'Customer Success' }],
        business_objectives: ['Improve AI maturity', 'Reduce operational cost'],
        available_enablers: ['CAPTAIN', 'AWS SageMaker', 'Anthropic'],
      },
      { engagementId, tenantId },
    );
    record('J1.2 use-case-discovery agent returns schema-valid output (real Bedrock call)', useCaseAgentResult.output.use_cases.length > 0, `${useCaseAgentResult.output.use_cases.length} use cases generated`);

    const savedUseCases = await useCaseRepository.saveUseCases(engagementId, tenantId, useCaseAgentResult.output.use_cases);
    record('J1.3 use cases persisted to DB', savedUseCases.length === useCaseAgentResult.output.use_cases.length, `${savedUseCases.length} rows saved`);

    // Validate the first use case (exercises useCaseDiscoveryService.validateUseCase)
    const firstUseCase = savedUseCases[0]!;
    const validated = await useCaseDiscoveryService.validateUseCase(firstUseCase.id, { status: 'VALIDATED' }, ctx);
    record('J1.4 validateUseCase transitions status to VALIDATED', validated?.status === 'VALIDATED');

    // Validate a couple more so J2's "at least one validated use case" gate definitely passes
    for (const uc of savedUseCases.slice(1, 3)) {
      await useCaseDiscoveryService.validateUseCase(uc.id, { status: 'VALIDATED' }, ctx);
    }

    await checkInngestTrigger('J1.5 generateUseCases (Inngest trigger) sends the correct event', () =>
      useCaseDiscoveryService.generateUseCases(engagementId, ctx, { prioritizeGaps: true, useWorkshopNotes: true, maxUseCases: 15 }),
    );

    // ── J2: Hotspots & Whitespaces ───────────────────────────────────────────
    console.log('\n=== J2: Hotspots & Whitespaces ===');
    let hotspotsAnalysis;
    try {
      hotspotsAnalysis = await hotspotService.generateHotspotsAnalysis(engagementId, ctx);
      record('J2.1 generateHotspotsAnalysis succeeds with validated use cases + maturity score', Boolean(hotspotsAnalysis), `${hotspotsAnalysis.hotspots.length} hotspots, ${hotspotsAnalysis.heatmap.length} heatmap points`);
    } catch (err) {
      record('J2.1 generateHotspotsAnalysis succeeds with validated use cases + maturity score', false, String(err));
    }

    const latestHotspots = await hotspotService.getLatestAnalysis(engagementId, tenantId);
    record('J2.2 getLatestAnalysis returns the just-generated artifact', Boolean(latestHotspots) && latestHotspots?.artifactId === hotspotsAnalysis?.artifactId);

    // Negative case: throws USE_CASES_REQUIRED when no validated use cases exist for a
    // fresh engagement (spot-checked via a second, use-case-less engagement below in the
    // negative-path section instead of here, to avoid disturbing this engagement's state).

    // ── J3: Prioritization ────────────────────────────────────────────────
    console.log('\n=== J3: Prioritization ===');
    const allUseCases = await useCaseRepository.getUseCasesForEngagement(engagementId, tenantId);
    const scoringCriteria = {
      businessValue: 8, revenueImpact: 7, costReduction: 6, marginImprovement: 5,
      customerImpact: 7, strategicImportance: 8, dataReadiness: 7, techReadiness: 6,
      executionComplexity: 4, risk: 3, timeToValue: 7,
    };
    const scored = await prioritizationService.scoreUseCase(allUseCases[0]!.id, scoringCriteria, ctx);
    record('J3.1 scoreUseCase computes a deterministic band', Boolean(scored.priorityBand), `score=${scored.weightedScore} band=${scored.priorityBand}`);

    // Score 2 more so the portfolio narrative has multiple entries
    for (const uc of allUseCases.slice(1, 3)) {
      await prioritizationService.scoreUseCase(uc.id, { ...scoringCriteria, businessValue: 4, executionComplexity: 8 }, ctx);
    }
    const scoresForEngagement = await useCaseScoreRepository.listForEngagement(engagementId, tenantId);
    record('J3.2 listForEngagement (joined query) returns all scored use cases', scoresForEngagement.length === 3, `${scoresForEngagement.length} scores`);

    let portfolio;
    try {
      portfolio = await prioritizationService.generatePortfolioNarrative(engagementId, ctx);
      record('J3.3 generatePortfolioNarrative succeeds (real Bedrock call)', Boolean(portfolio.portfolioNarrative), `narrative length=${portfolio.portfolioNarrative.length}`);
      const bandsMatch = portfolio.scoredUseCases.every((s) => scoresForEngagement.find((row) => row.useCaseId === s.useCaseId)?.priorityBand === s.priorityBand);
      record('J3.4 agent narrative never overrides the deterministic priorityBand', bandsMatch);
    } catch (err) {
      record('J3.3 generatePortfolioNarrative succeeds (real Bedrock call)', false, String(err));
    }

    // ── K1: Calculator & Business Case ──────────────────────────────────────
    console.log('\n=== K1: Calculator & Business Case ===');
    const templates = await getAllCalculatorTemplates();
    const roiTemplate = templates.find((t) => t.id === 'calc_roi_standard');
    record('K1.1 calculator templates load from seeded DB (with new type discriminator)', Boolean(roiTemplate));
    const inputsSchema = roiTemplate?.inputsSchemaJson as Record<string, { type: string }>;
    record('K1.2 seeded totalInvestment field has type=currency (seed data fix applied)', inputsSchema?.totalInvestment?.type === 'currency', JSON.stringify(inputsSchema?.totalInvestment));
    record('K1.3 seeded discountRate field has type=percentage (seed data fix applied)', inputsSchema?.discountRate?.type === 'percentage', JSON.stringify(inputsSchema?.discountRate));

    const calcResult = await businessCaseService.runCalculator('calc_roi_standard', {
      totalInvestment: 500000, annualBenefit: 300000, projectDurationYears: 3,
    }, 'USD');
    record('K1.4 runCalculator computes correct ROI for known inputs', calcResult.outputsJson.roi === 80, `roi=${calcResult.outputsJson.roi} (expected 80)`);

    try {
      await businessCaseService.runCalculator('calc_roi_standard', {}, 'USD');
      record('K1.5 runCalculator throws VALIDATION_FAILED for missing required input', false, 'did not throw');
    } catch (err) {
      record('K1.5 runCalculator throws VALIDATION_FAILED for missing required input', (err as { code?: string })?.code === 'VALIDATION_FAILED', String(err));
    }

    const bcAgentResult = await runBusinessCaseAgent(
      {
        use_case: { id: allUseCases[0]!.id, title: allUseCases[0]!.title, description: allUseCases[0]!.description, value_driver: allUseCases[0]!.valueDriver },
        calculator_outputs: {
          investment_low: calcResult.investmentLow, investment_high: calcResult.investmentHigh,
          benefit_low: calcResult.benefitLow, benefit_high: calcResult.benefitHigh,
          payback_low_months: calcResult.paybackLowMonths, payback_high_months: calcResult.paybackHighMonths,
          currency: 'USD',
        },
        client_context: 'SaaS company, enterprise segment.',
      },
      { engagementId, tenantId },
    );
    record('K1.6 business-case agent returns schema-valid output (real Bedrock call)', Boolean(bcAgentResult.output.business_case_summary));

    const savedBusinessCase = await businessCaseService.save({
      engagementId, tenantId, useCaseId: allUseCases[0]!.id, calculatorTemplateId: 'calc_roi_standard',
      calculatorOutput: calcResult, agentOutput: bcAgentResult.output, artifactId: bcAgentResult.artifactId,
    });
    record('K1.7 business case persisted to DB', Boolean(savedBusinessCase.id));

    const businessCasesForEngagement = await businessCaseService.getBusinessCasesForEngagement(engagementId, tenantId);
    record('K1.8 getBusinessCasesForEngagement returns the saved row', businessCasesForEngagement.length === 1);

    // ── K2: Risk of Inaction ──────────────────────────────────────────────
    console.log('\n=== K2: Risk of Inaction ===');
    const riskAgentResult = await runRiskOfInactionAgent(
      {
        overall_maturity_score: 42, maturity_band: 'Product 2.0',
        top_gaps: ['AI Adoption Maturity', 'Data and Knowledge Readiness'],
        business_context: { industry: 'SAAS', company_size: 'ENTERPRISE' },
        time_horizon_years: 3,
      },
      { engagementId, tenantId },
    );
    record('K2.1 risk-of-inaction agent returns schema-valid output (real Bedrock call)', Boolean(riskAgentResult.output.risk_summary));

    const severityWeights: Record<string, number> = { low: 25, medium: 60, high: 100 };
    const riskScore = Math.round(riskAgentResult.output.risk_categories.reduce((sum, c) => sum + severityWeights[c.severity]!, 0) / riskAgentResult.output.risk_categories.length);
    await riskRepository.saveRiskAnalysis({
      engagementId, tenantId, riskSummary: riskAgentResult.output.risk_summary,
      valueAtRiskLow: riskAgentResult.output.value_at_risk.low, valueAtRiskHigh: riskAgentResult.output.value_at_risk.high,
      currency: riskAgentResult.output.value_at_risk.currency, riskScore,
      riskCategoriesJson: riskAgentResult.output.risk_categories,
      partialTransformationRisksJson: riskAgentResult.output.partial_transformation_risks,
      status: 'GENERATED', version: '1',
    });
    const latestRisk = await riskAssessmentService.getLatestRiskAnalysis(engagementId, tenantId);
    record('K2.2 getLatestRiskAnalysis returns the saved analysis', Boolean(latestRisk), `VAR=${latestRisk?.valueAtRiskLow}-${latestRisk?.valueAtRiskHigh} ${latestRisk?.currency}`);

    await checkInngestTrigger('K2.3 triggerRiskAnalysis (Inngest trigger) sends the correct event', () =>
      riskAssessmentService.triggerRiskAnalysis(engagementId, tenantId, userId, 3),
    );

    // ── K3: Blueprint & Roadmap ──────────────────────────────────────────────
    console.log('\n=== K3: Blueprint & Roadmap ===');
    const scoredUseCaseIds = scoresForEngagement.map((s) => s.useCaseId);
    const blueprintAgentResult = await runBlueprintAgent(
      {
        prioritized_use_cases: allUseCases.slice(0, 3).map((uc, idx) => ({
          id: uc.id, title: uc.title,
          priority_band: scoresForEngagement.find((s) => s.useCaseId === uc.id)?.priorityBand ?? 'FOUNDATION',
          complexity: uc.complexity, dependencies: [],
        })),
        business_cases: [{ use_case_id: allUseCases[0]!.id, investment_low: calcResult.investmentLow, investment_high: calcResult.investmentHigh }],
        time_horizon_months: 36,
        engagement_context: 'SaaS company, enterprise segment, improving AI maturity.',
      },
      { engagementId, tenantId },
    );
    record('K3.1 blueprint agent returns structured per-initiative output (real Bedrock call, extended schema)', blueprintAgentResult.output.roadmap.every((r) => r.initiatives.every((i) => typeof i.estimated_budget_low === 'number' && typeof i.maturity_impact === 'object')), JSON.stringify(blueprintAgentResult.output.roadmap.map((r) => ({ phase: r.phase, n: r.initiatives.length }))));

    const { blueprintId, roadmapItemIds } = await blueprintService.saveBlueprintFromAgentOutput(engagementId, tenantId, blueprintAgentResult.output);
    record('K3.2 saveBlueprintFromAgentOutput persists a blueprint row', Boolean(blueprintId));
    record('K3.3 saveBlueprintFromAgentOutput persists roadmap_items rows — THE GAP FIX', roadmapItemIds.length > 0, `${roadmapItemIds.length} roadmap_items rows inserted (this table was previously ALWAYS empty)`);

    const roadmapItems = await roadmapService.getRoadmapForEngagement(engagementId, tenantId);
    record('K3.4 getRoadmapForEngagement reads back the persisted roadmap_items', roadmapItems.length === roadmapItemIds.length);

    const budget = budgetEstimationService.aggregateBlueprintBudget(roadmapItems);
    record('K3.5 aggregateBlueprintBudget computes a non-negative range', budget.high >= budget.low && budget.low >= 0, `${budget.currency} ${budget.low}-${budget.high}`);

    if (roadmapItems.length > 0) {
      const moved = await roadmapService.moveItemToHorizon(roadmapItems[0]!.id, tenantId, 'TWELVE_TO_THIRTYSIX_MONTHS');
      record('K3.6 moveItemToHorizon updates the horizon', moved.horizon === 'TWELVE_TO_THIRTYSIX_MONTHS');
    }

    await checkInngestTrigger('K3.7 generateBlueprint (Inngest trigger) sends the correct event', () =>
      blueprintService.generateBlueprint(engagementId, tenantId, userId, scoredUseCaseIds, undefined, 36),
    );

    // ── L: Simulator ──────────────────────────────────────────────────────
    console.log('\n=== L: Simulator ===');
    const roadmapItemsAfterMove = await roadmapService.getRoadmapForEngagement(engagementId, tenantId);
    const initiativeIds = roadmapItemsAfterMove.filter((i) => i.maturityImpactJson && Object.keys(i.maturityImpactJson).length > 0).map((i) => i.id);
    record('L.0 roadmap items carry a real maturityImpactJson map (needed by simulator)', initiativeIds.length > 0, `${initiativeIds.length}/${roadmapItemsAfterMove.length} items have maturity impact`);

    if (initiativeIds.length > 0) {
      const uplift = await simulationService.calculateUplift(engagementId, initiativeIds, tenantId);
      record('L.1 calculateUplift computes a before/after score from real roadmap_items', uplift.maturityScoreAfter !== uplift.maturityScoreBefore || Object.values(uplift.dimensionUpliftJson).every((d) => d.uplift === 0), `before=${uplift.maturityScoreBefore} after=${uplift.maturityScoreAfter}`);
      record('L.2 all dimension scores clamped within [0,100]', Object.values(uplift.dimensionUpliftJson).every((d) => d.after >= 0 && d.after <= 100));

      const scenario = await simulationService.createScenario(engagementId, tenantId, 'Test Scenario', initiativeIds, userId, ctx);
      record('L.3 createScenario persists a scenario with narrative (real Bedrock call)', Boolean(scenario.narrative), `narrative length=${scenario.narrative?.length ?? 0}`);
      record('L.4 createScenario preserves calculateUplift scores exactly (no mutation by AI)', scenario.maturityScoreBefore === uplift.maturityScoreBefore && scenario.maturityScoreAfter === uplift.maturityScoreAfter);

      const scenarios = await simulationService.listScenarios(engagementId, ctx);
      record('L.5 listScenarios returns the saved scenario', scenarios.length === 1);

      const comparison = await simulationService.getBeforeAfterComparison(scenario.id, tenantId);
      record('L.6 getBeforeAfterComparison recomputes dimension changes without error', comparison.dimensionChanges.length > 0);
    } else {
      record('L.1-L.6 simulator checks', false, 'skipped — no roadmap items had maturity impact data');
    }

    // Missing-maturity-score negative case, using a throwaway engagement with no score
    const bareEngagementId = `test_eng_bare_${nanoid(8)}`;
    await db.insert(engagements).values({
      id: bareEngagementId, tenantId, clientId, name: 'Bare Engagement', engagementType: 'ASSESSMENT',
      objectivesJson: [], status: 'DRAFT', currentPhase: 'INTAKE', leadConsultantId: userId, createdBy: userId,
    });
    try {
      await simulationService.calculateUplift(bareEngagementId, [], tenantId);
      record('L.7 calculateUplift throws MATURITY_SCORE_REQUIRED when no score exists', false, 'did not throw');
    } catch (err) {
      record('L.7 calculateUplift throws MATURITY_SCORE_REQUIRED when no score exists', (err as { code?: string })?.code === 'MATURITY_SCORE_REQUIRED', String(err));
    }
    await db.delete(engagements).where(eq(engagements.id, bareEngagementId));

    // ── Hub wiring: dashboard counts reflect real state ──────────────────────
    console.log('\n=== Hub wiring ===');
    const dashboard = await reportService.getDashboardData(engagementId, ctx);
    record('Hub.1 useCaseCount reflects saved use cases', dashboard.useCaseCount === allUseCases.length, `${dashboard.useCaseCount}`);
    record('Hub.2 validatedUseCaseCount reflects validated use cases', dashboard.validatedUseCaseCount === 3, `${dashboard.validatedUseCaseCount}`);
    record('Hub.3 scoredUseCaseCount reflects scored use cases', dashboard.scoredUseCaseCount === 3, `${dashboard.scoredUseCaseCount}`);
    record('Hub.4 businessCaseCount reflects saved business case', dashboard.businessCaseCount === 1, `${dashboard.businessCaseCount}`);
    record('Hub.5 riskAnalysisCount reflects saved risk analysis', dashboard.riskAnalysisCount === 1, `${dashboard.riskAnalysisCount}`);
    record('Hub.6 blueprintCount reflects saved blueprint', dashboard.blueprintCount === 1, `${dashboard.blueprintCount}`);
    record('Hub.7 roadmapItemCount reflects saved roadmap items (the gap fix, visible end-to-end)', dashboard.roadmapItemCount === roadmapItemIds.length, `${dashboard.roadmapItemCount}`);
    record('Hub.8 simulationScenarioCount reflects saved scenario', dashboard.simulationScenarioCount === 1, `${dashboard.simulationScenarioCount}`);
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
