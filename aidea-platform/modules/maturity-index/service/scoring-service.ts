import { getBenchmark, getBenchmarkNarrative } from '@/modules/knowledge-repository/service/benchmark-service';
import type { AssessmentDimension, AssessmentResponse } from '@/modules/assessment/domain/types';

import type { DimensionScoreResult, MaturityScoreResult, PersonaDivergence } from '../domain/types';

export const CALCULATION_VERSION = '1.0.0';
const LIKERT_NORMALIZER = 20; // 5 (max Likert score) × 20 = 100

/**
 * Deterministic Product 4.0 maturity scoring. Given the same `responses`,
 * `dimensions`, `stakeholders`, and validation flag, this function ALWAYS
 * returns the same score — no randomness, no AI, no wall-clock dependence
 * beyond the caller's own timestamps (none are read here).
 */
export async function calculateMaturityScore(
  _assessmentRunId: string,
  responses: AssessmentResponse[],
  dimensions: AssessmentDimension[],
  stakeholders: { id: string; persona: string }[],
  clientIndustry: string,
  clientSegment: string,
  consultantValidated: boolean,
): Promise<MaturityScoreResult> {
  // 1. Dimension-level weighted average of normalized (0-100) scores.
  const dimensionScores: DimensionScoreResult[] = dimensions.map((dim) => {
    const dimQuestions = dim.questions;
    const dimResponses = responses.filter((r) => dimQuestions.some((q) => q.id === r.questionId));

    let weightedSum = 0;
    let totalWeight = 0;
    for (const q of dimQuestions) {
      const response = dimResponses.find((r) => r.questionId === q.id);
      const score = response?.normalizedScore ? parseFloat(response.normalizedScore) : 0;
      weightedSum += score * q.weight;
      totalWeight += q.weight;
    }

    const rawScore = totalWeight > 0 ? weightedSum / totalWeight : 0;
    const normalizedScore = Math.round(rawScore * LIKERT_NORMALIZER * 100) / 100;

    return {
      dimensionId: dim.id,
      dimensionName: dim.name,
      dimensionWeight: dim.weight,
      rawScore,
      normalizedScore,
    };
  });

  // 2. Overall score = Σ(normalizedScore × dimensionWeight) / Σ(weights), rounded to 2dp.
  const totalWeight = dimensionScores.reduce((sum, d) => sum + d.dimensionWeight, 0);
  const overallScore =
    totalWeight > 0
      ? Math.round(
          (dimensionScores.reduce((sum, d) => sum + d.normalizedScore * d.dimensionWeight, 0) / totalWeight) * 100,
        ) / 100
      : 0;

  // 3. Band assignment.
  const maturityBand = assignMaturityBand(overallScore);

  // 4. Persona-level scores per dimension (basis for divergence detection).
  const personaScores: Record<string, Record<string, number>> = {};
  for (const stakeholder of stakeholders) {
    const sResponses = responses.filter((r) => r.stakeholderId === stakeholder.id);
    const sScores: Record<string, number> = {};
    for (const dim of dimensionScores) {
      const dimQ = dimensions.find((d) => d.id === dim.dimensionId)?.questions ?? [];
      const sTotal = sResponses.reduce((sum, r) => {
        const q = dimQ.find((question) => question.id === r.questionId);
        return q ? sum + (r.normalizedScore ? parseFloat(r.normalizedScore) : 0) * q.weight : sum;
      }, 0);
      const sWeightTotal = dimQ.reduce((sum, q) => sum + q.weight, 0);
      sScores[dim.dimensionId] = Math.round((sTotal / (sWeightTotal || 1)) * LIKERT_NORMALIZER * 100) / 100;
    }
    personaScores[stakeholder.persona] = sScores;
  }

  // 5. Persona divergence.
  const personaDivergence = detectPersonaDivergence(dimensionScores, personaScores);

  // 6. Confidence score — weighted blend of completion, persona coverage, evidence,
  // consultant validation, and benchmark availability. Capped at 1.0.
  const totalQuestions = dimensions.flatMap((d) => d.questions).length;
  const completionRate = totalQuestions > 0 ? responses.filter((r) => r.submittedAt).length / totalQuestions : 0;

  const personasWithResponses = new Set(
    responses
      .filter((r) => r.submittedAt)
      .map((r) => stakeholders.find((s) => s.id === r.stakeholderId)?.persona)
      .filter((p): p is string => Boolean(p)),
  ).size;
  const totalPersonas = new Set(stakeholders.map((s) => s.persona)).size;
  const personaCoverageRate = totalPersonas > 0 ? personasWithResponses / totalPersonas : 0;

  const evidenceRate = responses.length > 0 ? responses.filter((r) => r.evidenceRefsJson.length > 0).length / responses.length : 0;

  const benchmarkData = getBenchmark(clientIndustry, clientSegment);

  const confidenceScore = Math.min(
    1.0,
    0.3 * completionRate +
      0.25 * personaCoverageRate +
      0.2 * evidenceRate +
      0.15 * (consultantValidated ? 1 : 0) +
      0.1 * (benchmarkData ? 1 : 0),
  );

  // 7. Benchmark comparison.
  const benchmarkComparison = benchmarkData
    ? {
        industry: benchmarkData.industry,
        segment: benchmarkData.segment,
        medianScore: benchmarkData.medianScore,
        p25Score: benchmarkData.p25Score,
        p75Score: benchmarkData.p75Score,
        positionNarrative: getBenchmarkNarrative(overallScore, benchmarkData),
      }
    : undefined;

  return {
    overallScore,
    maturityBand,
    dimensionScores,
    personaScores,
    confidenceScore,
    personaDivergence,
    // `exactOptionalPropertyTypes` forbids assigning `T | undefined` to an optional
    // `T` property — omit the key entirely rather than setting it to `undefined`.
    ...(benchmarkComparison ? { benchmarkComparison } : {}),
    calculationVersion: CALCULATION_VERSION,
  };
}

export function assignMaturityBand(score: number): string {
  if (score <= 25) return 'Product 1.0';
  if (score <= 50) return 'Product 2.0';
  if (score <= 75) return 'Product 3.0';
  return 'Product 4.0';
}

export function detectPersonaDivergence(
  dimensionScores: DimensionScoreResult[],
  personaScores: Record<string, Record<string, number>>,
): PersonaDivergence[] {
  const personas = Object.keys(personaScores);
  if (personas.length < 2) return [];

  return dimensionScores.map((dim) => {
    const scores = personas.map((p) => ({ persona: p, score: personaScores[p]?.[dim.dimensionId] ?? 0 }));
    const values = scores.map((s) => s.score);
    const spread = Math.max(...values) - Math.min(...values);
    const divergenceLevel: PersonaDivergence['divergenceLevel'] = spread < 15 ? 'LOW' : spread < 30 ? 'MEDIUM' : 'HIGH';
    return { dimensionId: dim.dimensionId, dimensionName: dim.dimensionName, scores, divergenceLevel };
  });
}

/**
 * Recomputes persona divergence from a persisted maturity_scores row's JSON
 * columns. Both dimensionScoresJson and personaScoresJson are already stored,
 * so no schema change or backfill is needed — just don't hardcode `[]`.
 */
export function personaDivergenceFromRow(
  dimensionScoresJson: Record<string, number>,
  personaScoresJson: Record<string, Record<string, number>>,
): PersonaDivergence[] {
  const dimensionScores: DimensionScoreResult[] = Object.entries(dimensionScoresJson).map(
    ([dimensionId, normalizedScore]) => ({
      dimensionId,
      dimensionName: dimensionId,
      dimensionWeight: 0,
      rawScore: normalizedScore / LIKERT_NORMALIZER,
      normalizedScore,
    }),
  );
  return detectPersonaDivergence(dimensionScores, personaScoresJson);
}

export const scoringService = {
  calculateMaturityScore,
  assignMaturityBand,
  detectPersonaDivergence,
  personaDivergenceFromRow,
};
