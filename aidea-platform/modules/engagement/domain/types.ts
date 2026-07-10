export type ClientStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export type Client = {
  id: string;
  tenantId: string;
  name: string;
  industry: string;
  segment: string | null;
  companySize: string | null;
  region: string | null;
  status: ClientStatus;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
};

export type EngagementStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'ASSESSMENT_IN_PROGRESS'
  | 'ANALYSIS_IN_PROGRESS'
  | 'REVIEW_IN_PROGRESS'
  | 'APPROVED'
  | 'CLOSED'
  | 'ARCHIVED';

export type EngagementPhase =
  | 'INTAKE'
  | 'ASSESSMENT'
  | 'DIAGNOSIS'
  | 'DISCOVERY'
  | 'PRIORITIZATION'
  | 'BUSINESS_CASE'
  | 'RISK'
  | 'SIMULATION'
  | 'BLUEPRINT'
  | 'REVIEW'
  | 'REPORT';

export type Engagement = {
  id: string;
  tenantId: string;
  clientId: string;
  name: string;
  engagementType: 'ASSESSMENT' | 'ADVISORY' | 'BLUEPRINT' | 'FULL_ENGAGEMENT';
  scope: string | null;
  objectivesJson: string[];
  status: EngagementStatus;
  currentPhase: EngagementPhase;
  startDate: Date | null;
  targetCompletionDate: Date | null;
  leadConsultantId: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
};

export type StakeholderStatus = 'INVITED' | 'ASSESSMENT_IN_PROGRESS' | 'ASSESSMENT_SUBMITTED' | 'ACTIVE';

export type Stakeholder = {
  id: string;
  engagementId: string;
  tenantId: string;
  userId: string | null;
  name: string;
  email: string;
  persona: string;
  function: string | null;
  seniority: string | null;
  assessmentRequired: boolean;
  status: StakeholderStatus;
  createdAt: Date;
};

/**
 * Engagement lifecycle state machine. Every service-layer transition must be
 * validated against this map — the DB enum alone does not enforce ordering.
 */
export const ENGAGEMENT_TRANSITIONS: Record<EngagementStatus, EngagementStatus[]> = {
  DRAFT: ['ACTIVE', 'ARCHIVED'],
  ACTIVE: ['ASSESSMENT_IN_PROGRESS', 'ARCHIVED'],
  ASSESSMENT_IN_PROGRESS: ['ANALYSIS_IN_PROGRESS', 'ACTIVE'],
  ANALYSIS_IN_PROGRESS: ['REVIEW_IN_PROGRESS'],
  REVIEW_IN_PROGRESS: ['APPROVED', 'ANALYSIS_IN_PROGRESS'],
  APPROVED: ['CLOSED'],
  CLOSED: ['ARCHIVED'],
  ARCHIVED: [],
};
