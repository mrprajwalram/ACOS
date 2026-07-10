export type MaturityDimension = {
  id: string;
  name: string;
  description: string | null;
  weight: number;
  displayOrder: number;
};

export type MaturityBand = {
  id: string;
  name: string;
  minScore: number;
  maxScore: number;
  description: string;
  recommendedNarrative: string | null;
  version: string;
};

export type QuadrantRule = {
  name: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  interpretation: string;
  recommendedActions: string[];
};

export type FrameworkDefinition = {
  id: string;
  name: string;
  description: string | null;
  xAxisName: string;
  yAxisName: string;
  xAxisSourceMetric: string;
  yAxisSourceMetric: string;
  quadrantRules: QuadrantRule[];
  version: string;
};

export type BenchmarkEntry = {
  industry: string;
  segment: string;
  medianScore: number;
  p25Score: number;
  p75Score: number;
  sampleSize: number;
  dataNote: string;
};

export type AssessmentQuestionRecord = {
  id: string;
  templateId: string;
  dimensionId: string;
  persona: string | null;
  questionText: string;
  questionType: string;
  optionsJson: string[] | null;
  weight: number;
  guidanceText: string | null;
  evidenceRequired: boolean;
  displayOrder: number;
};
