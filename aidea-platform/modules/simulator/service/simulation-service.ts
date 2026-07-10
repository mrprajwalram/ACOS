import { getAssessmentRun } from '@/modules/assessment/service/assessment-run-service';
import { getDimensionsByTemplateId } from '@/modules/knowledge-repository/service/content-service';
import { assignMaturityBand } from '@/modules/maturity-index/service/scoring-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';

import { simulationRepository } from '../repository/simulation-repository';
import type { SimulationUpliftResult } from '../domain/types';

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

export const simulationService = { calculateUplift };
