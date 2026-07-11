import { runSimulationAgent } from '@/lib/agents/simulation/run';
import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { logAuditEvent } from '@/lib/utils/audit';
import { getAssessmentRun } from '@/modules/assessment/service/assessment-run-service';
import { getDimensionsByTemplateId } from '@/modules/knowledge-repository/service/content-service';
import { assignMaturityBand } from '@/modules/maturity-index/service/scoring-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';

import { simulationRepository } from '../repository/simulation-repository';
import type { BeforeAfterComparison, DimensionChange, SimulationScenario, SimulationUpliftResult } from '../domain/types';

export class SimulationScenarioNotFoundError extends Error {
  readonly code = 'NOT_FOUND';
  constructor(scenarioId: string) {
    super(`Simulation scenario not found: ${scenarioId}`);
    this.name = 'SimulationScenarioNotFoundError';
  }
}

export class MaturityScoreRequiredError extends Error {
  readonly code = 'MATURITY_SCORE_REQUIRED';
  constructor(engagementId: string) {
    super(`No maturity score exists yet for engagement ${engagementId} — run assessment scoring first.`);
    this.name = 'MaturityScoreRequiredError';
  }
}

/**
 * Deterministic uplift calculation — no AI involved. Each selected roadmap item carries a
 * `maturityImpactJson = { dimensionId: upliftPoints }`. Score after = the same weighted-average
 * formula `calculateMaturityScore` uses, re-applied to (before-score + summed uplifts), clamped
 * to [0, 100] per dimension. Always run BEFORE the simulation narrative agent.
 */
export async function calculateUplift(
  engagementId: string,
  selectedInitiativeIds: string[],
  tenantId: string,
): Promise<SimulationUpliftResult> {
  const maturityScoreRow = await maturityRepository.getLatestMaturityScore(engagementId, tenantId);
  if (!maturityScoreRow) throw new MaturityScoreRequiredError(engagementId);

  const assessmentRun = await getAssessmentRun(maturityScoreRow.assessmentRunId, tenantId);
  const dimensions = await getDimensionsByTemplateId(assessmentRun.assessmentTemplateId);

  const initiatives = await simulationRepository.getInitiativesByIds(selectedInitiativeIds, tenantId);
  const currentScores = maturityScoreRow.dimensionScoresJson;

  const uplifts: Record<string, number> = {};
  for (const initiative of initiatives) {
    const impact = initiative.maturityImpactJson ?? {};
    for (const [dimId, uplift] of Object.entries(impact)) {
      uplifts[dimId] = (uplifts[dimId] ?? 0) + uplift;
    }
  }

  const newDimScores: Record<string, number> = {};
  const dimensionUpliftJson: SimulationUpliftResult['dimensionUpliftJson'] = {};
  for (const [dimId, beforeScore] of Object.entries(currentScores)) {
    const uplift = uplifts[dimId] ?? 0;
    const afterScore = Math.min(100, Math.max(0, beforeScore + uplift));
    newDimScores[dimId] = afterScore;
    dimensionUpliftJson[dimId] = { before: beforeScore, after: afterScore, uplift };
  }

  const totalWeight = dimensions.reduce((sum, d) => sum + d.weight, 0);
  const maturityScoreAfter =
    totalWeight > 0
      ? Math.round(
          (dimensions.reduce((sum, d) => sum + (newDimScores[d.id] ?? currentScores[d.id] ?? 0) * d.weight, 0) /
            totalWeight) *
            100,
        ) / 100
      : maturityScoreRow.overallScore;

  return {
    maturityScoreBefore: maturityScoreRow.overallScore,
    maturityBandBefore: maturityScoreRow.maturityBand,
    maturityScoreAfter,
    maturityBandAfter: assignMaturityBand(maturityScoreAfter),
    dimensionUpliftJson,
    initiatives: initiatives.map((i) => ({
      id: i.id,
      title: i.title,
      maturityImpact: i.maturityImpactJson ?? {},
      estimatedBudgetLow: i.estimatedBudgetLow ?? 0,
      estimatedBudgetHigh: i.estimatedBudgetHigh ?? 0,
      expectedBenefits: i.expectedBenefitsJson ?? [],
    })),
  };
}

/**
 * Full scenario creation pipeline: deterministic uplift → AI narrative → persist → audit
 * log. The AI narrative agent receives the pre-calculated scores and must not alter them
 * — it only narrates. Extracted here from `workflows/run-simulation.ts` per the L.4 spec,
 * which specs `createScenario` as a service method; the workflow now calls this directly.
 */
export async function createScenario(
  engagementId: string,
  tenantId: string,
  name: string,
  selectedInitiativeIds: string[],
  createdBy: string,
  ctx: AuthContext,
): Promise<SimulationScenario> {
  assertCan(ctx.role, 'create', 'simulationScenario');

  const uplift = await calculateUplift(engagementId, selectedInitiativeIds, tenantId);

  const agentResult = await runSimulationAgent(
    {
      scenario_name: name,
      selected_initiatives: uplift.initiatives.map((i) => ({
        id: i.id,
        title: i.title,
        maturity_impact: i.maturityImpact,
      })),
      maturity_score_before: uplift.maturityScoreBefore,
      maturity_score_after: uplift.maturityScoreAfter,
      engagement_context: '',
    },
    { engagementId, tenantId },
  );

  const saved = await simulationRepository.createScenario({
    engagementId,
    tenantId,
    name,
    selectedInitiativesJson: selectedInitiativeIds,
    maturityScoreBefore: uplift.maturityScoreBefore,
    maturityScoreAfter: uplift.maturityScoreAfter,
    expectedOutcomesJson: agentResult.output.expected_outcomes.map((o) => ({
      metric: o.metric,
      direction: o.direction,
      estimatedRange: o.estimated_range,
    })),
    operatingModelChangesJson: agentResult.output.operating_model_changes,
    risksReducedJson: agentResult.output.risks_reduced,
    createdBy,
  });

  await logAuditEvent({
    action: 'SIMULATION_CREATED',
    entityType: 'simulationScenario',
    entityId: saved.id,
    ctx,
  });

  return {
    id: saved.id,
    engagementId: saved.engagementId,
    tenantId: saved.tenantId,
    name: saved.name,
    selectedInitiativesJson: saved.selectedInitiativesJson,
    maturityScoreBefore: saved.maturityScoreBefore,
    maturityScoreAfter: saved.maturityScoreAfter,
    expectedOutcomesJson: saved.expectedOutcomesJson,
    operatingModelChangesJson: saved.operatingModelChangesJson,
    risksReducedJson: saved.risksReducedJson,
    costBenefitSummaryJson: saved.costBenefitSummaryJson,
    narrative: agentResult.output.narrative,
    artifactId: agentResult.artifactId,
    createdBy: saved.createdBy,
    createdAt: saved.createdAt,
  };
}

export async function listScenarios(engagementId: string, ctx: AuthContext): Promise<SimulationScenario[]> {
  assertCan(ctx.role, 'read', 'simulationScenario');
  const rows = await simulationRepository.listScenariosForEngagement(engagementId, ctx.tenantId);
  return rows.map((row) => ({
    id: row.id,
    engagementId: row.engagementId,
    tenantId: row.tenantId,
    name: row.name,
    selectedInitiativesJson: row.selectedInitiativesJson,
    maturityScoreBefore: row.maturityScoreBefore,
    maturityScoreAfter: row.maturityScoreAfter,
    expectedOutcomesJson: row.expectedOutcomesJson,
    operatingModelChangesJson: row.operatingModelChangesJson,
    risksReducedJson: row.risksReducedJson,
    costBenefitSummaryJson: row.costBenefitSummaryJson,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
  }));
}

/**
 * `simulation_scenarios` only persists scalar before/after scores, not the per-dimension
 * breakdown — recomputing via `calculateUplift` is cheap/deterministic/no-AI, so this
 * recomputes rather than adding a new JSON column (out of scope for this phase).
 */
export async function getBeforeAfterComparison(scenarioId: string, tenantId: string): Promise<BeforeAfterComparison> {
  const scenario = await simulationRepository.getScenario(scenarioId, tenantId);
  if (!scenario) throw new SimulationScenarioNotFoundError(scenarioId);

  const uplift = await calculateUplift(scenario.engagementId, scenario.selectedInitiativesJson, tenantId);

  const dimensionChanges: DimensionChange[] = Object.entries(uplift.dimensionUpliftJson).map(
    ([dimensionId, { before, after, uplift: up }]) => ({
      dimensionId,
      dimensionName: dimensionId,
      scoreBefore: before,
      scoreAfter: after,
      uplift: up,
    }),
  );

  const dimensionScoresBefore = Object.fromEntries(
    Object.entries(uplift.dimensionUpliftJson).map(([d, v]) => [d, v.before]),
  );
  const dimensionScoresAfter = Object.fromEntries(
    Object.entries(uplift.dimensionUpliftJson).map(([d, v]) => [d, v.after]),
  );

  return {
    before: {
      overallScore: scenario.maturityScoreBefore,
      maturityBand: assignMaturityBand(scenario.maturityScoreBefore),
      dimensionScores: dimensionScoresBefore,
    },
    after: {
      overallScore: scenario.maturityScoreAfter,
      maturityBand: assignMaturityBand(scenario.maturityScoreAfter),
      dimensionScores: dimensionScoresAfter,
    },
    dimensionChanges,
  };
}

export const simulationService = { calculateUplift, createScenario, listScenarios, getBeforeAfterComparison };
