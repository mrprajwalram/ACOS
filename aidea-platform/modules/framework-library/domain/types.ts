import type { MaturityScoreResult } from '@/modules/maturity-index/domain/types';

export type FrameworkEvaluationInput = {
  frameworkId: string;
  engagementId: string;
  maturityScore: MaturityScoreResult;
};

export type QuadrantPlacement = {
  frameworkId: string;
  frameworkName: string;
  xAxisName: string;
  yAxisName: string;
  xScore: number;
  yScore: number;
  quadrantName: string;
  interpretation: string;
  recommendedActions: string[];
};
