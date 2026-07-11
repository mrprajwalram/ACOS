import type { Engagement } from '@/modules/engagement/domain/types';
import type { QuadrantPlacement } from '@/modules/framework-library/domain/types';
import type { MaturityScoreResult } from '@/modules/maturity-index/domain/types';

export type ReportType = 'MATURITY' | 'OPPORTUNITY' | 'BLUEPRINT' | 'EXECUTIVE' | 'RISK';
export type ReportStatus = 'DRAFT' | 'GENERATED' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';

export type ReportSection = {
  id: string;
  title: string;
  content: string;
  artifactId?: string;
  order: number;
};

export type GeneratedReport = {
  id: string;
  engagementId: string;
  reportType: ReportType;
  title: string;
  sections: ReportSection[];
  exportUrl?: string;
  status: ReportStatus;
  version: string;
  generatedAt: Date;
};

export type DashboardData = {
  engagement: Engagement;
  maturityScore?: MaturityScoreResult;
  frameworkResults: QuadrantPlacement[];
  useCaseCount: number;
  validatedUseCaseCount: number;
  scoredUseCaseCount: number;
  approvedArtifactCount: number;
  pendingReviewCount: number;
  businessCaseCount: number;
  riskAnalysisCount: number;
  blueprintCount: number;
  roadmapItemCount: number;
  simulationScenarioCount: number;
  latestReport?: GeneratedReport;
};
