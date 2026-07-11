export type RiskCategoryName = 'revenue' | 'margin' | 'customer' | 'technology' | 'talent' | 'competitive' | 'security';

export type RiskCategory = {
  category: RiskCategoryName;
  severity: 'low' | 'medium' | 'high';
  rationale: string;
};

export type RiskAnalysisStatus = 'DRAFT' | 'GENERATED' | 'APPROVED' | 'ARCHIVED';

export type RiskOfInactionResult = {
  id: string;
  riskSummary: string | null;
  valueAtRiskLow: number | null;
  valueAtRiskHigh: number | null;
  currency: string;
  riskScore: number | null;
  riskCategories: RiskCategory[];
  partialTransformationRisks: string[];
  status: RiskAnalysisStatus;
  version: string;
  generatedAt: Date;
};
