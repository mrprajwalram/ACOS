export type TemplateStatus = 'DRAFT' | 'ACTIVE' | 'DEPRECATED' | 'ARCHIVED';

export type QuestionType =
  | 'LIKERT_1_5'
  | 'SINGLE_SELECT'
  | 'MULTI_SELECT'
  | 'NUMERIC'
  | 'FREE_TEXT'
  | 'EVIDENCE_UPLOAD';

export type AssessmentQuestion = {
  id: string;
  dimensionId: string;
  persona: string | null;
  questionText: string;
  questionType: QuestionType;
  options: string[] | null;
  weight: number;
  guidanceText: string | null;
  evidenceRequired: boolean;
  displayOrder: number;
};

export type AssessmentDimension = {
  id: string;
  name: string;
  description: string | null;
  weight: number;
  displayOrder: number;
  questions: AssessmentQuestion[];
};

export type AssessmentTemplate = {
  id: string;
  name: string;
  version: string;
  industry: string | null;
  description: string | null;
  status: TemplateStatus;
  dimensions: AssessmentDimension[];
};

export type AssessmentRunStatus = 'CREATED' | 'IN_PROGRESS' | 'SUBMITTED' | 'SCORED' | 'ARCHIVED';

export type AssessmentRun = {
  id: string;
  engagementId: string;
  tenantId: string;
  assessmentTemplateId: string;
  status: AssessmentRunStatus;
  launchedAt: Date | null;
  completedAt: Date | null;
};

export type AssessmentResponse = {
  id: string;
  assessmentRunId: string;
  stakeholderId: string;
  questionId: string;
  rawResponseJson: unknown;
  normalizedScore: string | null;
  comment: string | null;
  evidenceRefsJson: string[];
  submittedAt: Date | null;
};

export type AssessmentCompletionStatus = {
  totalStakeholders: number;
  submittedCount: number;
  completionRate: number;
  byPersona: { persona: string; submitted: boolean }[];
};
