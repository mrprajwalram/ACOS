export type AiPattern = 'COPILOT' | 'AGENT' | 'AUTOMATION' | 'ANALYTICS' | 'KNOWLEDGE_INTELLIGENCE' | 'SIMULATION';
export type ValueDriver = 'REVENUE' | 'COST' | 'PRODUCTIVITY' | 'EXPERIENCE' | 'RISK' | 'SPEED';
export type Complexity = 'LOW' | 'MEDIUM' | 'HIGH';
export type UseCaseStatus = 'GENERATED' | 'VALIDATED' | 'REJECTED' | 'IN_BLUEPRINT';

export type UseCase = {
  id: string;
  engagementId: string;
  tenantId: string;
  sourceTemplateId: string | null;
  title: string;
  description: string;
  businessFunction: string;
  valueChainStage: string;
  aiPattern: AiPattern;
  valueDriver: ValueDriver;
  complexity: Complexity;
  painPoint: string | null;
  expectedOutcome: string | null;
  dataRequirementsJson: string[];
  recommendedEnablersJson: string[];
  evidenceRefsJson: string[];
  status: UseCaseStatus;
  source: string;
  createdAt: Date;
  updatedAt: Date;
};

export type ValueChainStage = {
  id: string;
  name: string;
  description: string;
  functions: string[];
};

export type ValueChainMap = {
  id: string;
  industry: string;
  companyType: string;
  version: string;
  stages: ValueChainStage[];
};

export type UseCaseTemplate = {
  id: string;
  title: string;
  description: string;
  industry: string;
  valueChainStage: string;
  businessFunction: string;
  aiPattern: AiPattern;
  valueDriver: ValueDriver;
  complexity: Complexity;
  dataRequirementsJson: string[];
  recommendedEnablersJson: string[];
  valueHypothesis: string | null;
  version: string;
};

export type GeneratedUseCase = {
  title: string;
  businessFunction: string;
  painPointSolved: string;
  aiPattern: AiPattern;
  valueDriver: ValueDriver;
  complexity: Complexity;
  dataRequirements: string[];
  recommendedEnablers: string[];
  valueChainStage: string;
  evidenceRefs: string[];
  confidenceScore: number;
};

export type UseCaseDiscoveryResult = {
  useCases: GeneratedUseCase[];
  artifactId: string;
  assumptionsCount: number;
  evidenceRefs: string[];
};
