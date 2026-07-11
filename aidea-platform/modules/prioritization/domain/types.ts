export type UseCaseScoringCriteria = {
  businessValue: number;
  revenueImpact: number;
  costReduction: number;
  marginImprovement: number;
  customerImpact: number;
  strategicImportance: number;
  dataReadiness: number;
  techReadiness: number;
  executionComplexity: number;
  risk: number;
  timeToValue: number;
};

export type ScoringWeights = UseCaseScoringCriteria;

/**
 * Sums to exactly 1.00 — enforced by a unit test, not just this comment.
 * `executionComplexity` and `risk` are inverted in scoring (higher = worse), so their
 * weights still apply to `(11 - rawScore)` rather than the raw score itself.
 */
export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  businessValue: 0.15,
  revenueImpact: 0.12,
  costReduction: 0.10,
  marginImprovement: 0.08,
  customerImpact: 0.10,
  strategicImportance: 0.10,
  dataReadiness: 0.10,
  techReadiness: 0.08,
  executionComplexity: 0.08,
  risk: 0.05,
  timeToValue: 0.04,
};

export type PriorityBand = 'QUICK_WIN' | 'STRATEGIC_BET' | 'FOUNDATION' | 'DEFER';

export type ScoredUseCase = {
  useCaseId: string;
  title: string;
  weightedScore: number;
  priorityBand: PriorityBand;
  rationale: string;
  scores: UseCaseScoringCriteria;
};

export type PriorityPortfolio = {
  scoredUseCases: ScoredUseCase[];
  portfolioNarrative: string;
  artifactId: string;
  quickWins: ScoredUseCase[];
  strategicBets: ScoredUseCase[];
  foundations: ScoredUseCase[];
  deferred: ScoredUseCase[];
};
