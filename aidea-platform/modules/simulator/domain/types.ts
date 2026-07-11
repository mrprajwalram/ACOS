export type SimulatedInitiative = {
  id: string;
  title: string;
  maturityImpact: Record<string, number>;
  estimatedBudgetLow: number;
  estimatedBudgetHigh: number;
  expectedBenefits: string[];
};

export type DimensionUplift = { before: number; after: number; uplift: number };

export type SimulationUpliftResult = {
  maturityScoreBefore: number;
  maturityBandBefore: string;
  maturityScoreAfter: number;
  maturityBandAfter: string;
  dimensionUpliftJson: Record<string, DimensionUplift>;
  initiatives: SimulatedInitiative[];
};

export type SimulationOutcome = {
  metric: string;
  direction: 'increase' | 'decrease';
  estimatedRange: string;
};

export type SimulationScenario = {
  id: string;
  engagementId: string;
  tenantId: string;
  name: string;
  selectedInitiativesJson: string[];
  maturityScoreBefore: number;
  maturityScoreAfter: number;
  expectedOutcomesJson: SimulationOutcome[];
  operatingModelChangesJson: string[];
  risksReducedJson: string[];
  costBenefitSummaryJson: Record<string, unknown> | null;
  narrative?: string;
  artifactId?: string;
  createdBy: string;
  createdAt: Date;
};

export type MaturitySnapshot = {
  overallScore: number;
  maturityBand: string;
  dimensionScores: Record<string, number>;
};

export type DimensionChange = {
  dimensionId: string;
  dimensionName: string;
  scoreBefore: number;
  scoreAfter: number;
  uplift: number;
};

export type BeforeAfterComparison = {
  before: MaturitySnapshot;
  after: MaturitySnapshot;
  dimensionChanges: DimensionChange[];
};
