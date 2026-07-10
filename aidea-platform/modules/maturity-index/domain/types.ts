export type DimensionScoreResult = {
  dimensionId: string;
  dimensionName: string;
  dimensionWeight: number;
  rawScore: number;
  normalizedScore: number;
};

export type PersonaDivergence = {
  dimensionId: string;
  dimensionName: string;
  scores: { persona: string; score: number }[];
  divergenceLevel: 'LOW' | 'MEDIUM' | 'HIGH';
};

export type BenchmarkComparison = {
  industry: string;
  segment: string;
  medianScore: number;
  p25Score: number;
  p75Score: number;
  positionNarrative: string;
};

export type MaturityScoreResult = {
  overallScore: number;
  maturityBand: string;
  dimensionScores: DimensionScoreResult[];
  personaScores: Record<string, Record<string, number>>;
  confidenceScore: number;
  personaDivergence: PersonaDivergence[];
  benchmarkComparison?: BenchmarkComparison;
  calculationVersion: string;
};
