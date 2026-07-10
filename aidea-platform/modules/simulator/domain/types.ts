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
