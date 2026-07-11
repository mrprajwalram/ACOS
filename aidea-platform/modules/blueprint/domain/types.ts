export type BlueprintPhase = '0-90 days' | '3-6 months' | '6-12 months' | '12-36 months';
export type Horizon = 'ZERO_TO_90_DAYS' | 'THREE_TO_SIX_MONTHS' | 'SIX_TO_TWELVE_MONTHS' | 'TWELVE_TO_THIRTYSIX_MONTHS';

/**
 * Reusable by both `blueprint-service.ts` (mapping agent phase strings to the DB enum on
 * insert) and `roadmap-service.ts` (displaying horizon as a human-readable phase).
 */
export const PHASE_TO_HORIZON: Record<BlueprintPhase, Horizon> = {
  '0-90 days': 'ZERO_TO_90_DAYS',
  '3-6 months': 'THREE_TO_SIX_MONTHS',
  '6-12 months': 'SIX_TO_TWELVE_MONTHS',
  '12-36 months': 'TWELVE_TO_THIRTYSIX_MONTHS',
};

export const HORIZON_TO_PHASE: Record<Horizon, BlueprintPhase> = {
  ZERO_TO_90_DAYS: '0-90 days',
  THREE_TO_SIX_MONTHS: '3-6 months',
  SIX_TO_TWELVE_MONTHS: '6-12 months',
  TWELVE_TO_THIRTYSIX_MONTHS: '12-36 months',
};

export type RoadmapItem = {
  id: string;
  engagementId: string;
  tenantId: string;
  title: string;
  description: string | null;
  horizon: Horizon;
  relatedUseCaseIdsJson: string[];
  estimatedBudgetLow: number | null;
  estimatedBudgetHigh: number | null;
  currency: string;
  expectedBenefitsJson: string[];
  maturityImpactJson: Record<string, number> | null;
  dependenciesJson: string[];
  recommendedEnablersJson: string[];
  createdAt: Date;
};

export type BlueprintRoadmapSection = {
  phase: string;
  initiatives: string[];
  dependencies: string[];
  successMetrics: string[];
};

export type BlueprintStatus = 'DRAFT' | 'GENERATED' | 'IN_REVIEW' | 'APPROVED' | 'ARCHIVED';

export type BlueprintBudget = {
  low: number;
  high: number;
  currency: string;
  breakdown: { phase: string; low: number; high: number }[];
};

export type Blueprint = {
  id: string;
  engagementId: string;
  tenantId: string;
  title: string;
  executiveSummary: string | null;
  roadmapJson: BlueprintRoadmapSection[];
  budgetJson: Record<string, unknown> | null;
  governanceJson: Record<string, unknown> | null;
  kpisJson: string[];
  recommendedEnablersJson: string[];
  status: BlueprintStatus;
  version: string;
  createdAt: Date;
  updatedAt: Date;
};
