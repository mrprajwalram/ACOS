export type UserRole =
  | 'PLATFORM_ADMIN'
  | 'CONSULTANT'
  | 'REVIEWER'
  | 'ENGAGEMENT_MANAGER'
  | 'CLIENT_ADMIN'
  | 'CLIENT_STAKEHOLDER'
  | 'VIEWER';

export type ResourceType =
  | 'tenant'
  | 'user'
  | 'client'
  | 'engagement'
  | 'stakeholder'
  | 'assessmentTemplate'
  | 'assessmentRun'
  | 'assessmentResponse'
  | 'maturityScore'
  | 'frameworkResult'
  | 'workshopInput'
  | 'useCase'
  | 'useCaseScore'
  | 'businessCase'
  | 'riskAnalysis'
  | 'simulationScenario'
  | 'blueprint'
  | 'aiArtifact'
  | 'review'
  | 'report'
  | 'auditLog'
  | 'knowledgeContent'
  | 'benchmarkData';

export type Action = 'create' | 'read' | 'update' | 'delete' | 'approve' | 'export' | 'manage';

const PERMISSIONS: Record<UserRole, Partial<Record<ResourceType, Action[]>>> = {
  PLATFORM_ADMIN: {
    tenant:              ['create', 'read', 'update', 'delete', 'manage'],
    user:                ['create', 'read', 'update', 'delete', 'manage'],
    client:              ['create', 'read', 'update', 'delete'],
    engagement:          ['create', 'read', 'update', 'delete', 'approve', 'export'],
    stakeholder:         ['create', 'read', 'update', 'delete'],
    assessmentTemplate:  ['create', 'read', 'update', 'delete', 'manage'],
    assessmentRun:       ['create', 'read', 'update', 'delete'],
    assessmentResponse:  ['create', 'read', 'update', 'delete'],
    maturityScore:       ['create', 'read', 'update', 'delete'],
    frameworkResult:     ['create', 'read', 'update', 'delete'],
    workshopInput:       ['create', 'read', 'update', 'delete'],
    useCase:             ['create', 'read', 'update', 'delete'],
    useCaseScore:        ['create', 'read', 'update', 'delete'],
    businessCase:        ['create', 'read', 'update', 'delete', 'approve'],
    riskAnalysis:        ['create', 'read', 'update', 'delete', 'approve'],
    simulationScenario:  ['create', 'read', 'update', 'delete'],
    blueprint:           ['create', 'read', 'update', 'delete', 'approve'],
    aiArtifact:          ['create', 'read', 'update', 'delete', 'approve'],
    review:              ['create', 'read', 'update', 'delete', 'approve'],
    report:              ['create', 'read', 'update', 'delete', 'approve', 'export'],
    auditLog:            ['read'],
    knowledgeContent:    ['create', 'read', 'update', 'delete', 'manage'],
    benchmarkData:       ['create', 'read', 'update', 'delete'],
  },

  ENGAGEMENT_MANAGER: {
    client:              ['create', 'read', 'update'],
    engagement:          ['create', 'read', 'update'],
    stakeholder:         ['create', 'read', 'update', 'delete'],
    assessmentTemplate:  ['read'],
    assessmentRun:       ['create', 'read', 'update'],
    // Workshop facilitation — enter responses on behalf of invited stakeholders
    assessmentResponse:  ['create', 'read', 'update'],
    maturityScore:       ['read'],
    frameworkResult:     ['read', 'create'],
    workshopInput:       ['create', 'read', 'update'],
    useCase:             ['create', 'read', 'update'],
    useCaseScore:        ['read'],
    businessCase:        ['read'],
    riskAnalysis:        ['read'],
    simulationScenario:  ['create', 'read'],
    blueprint:           ['read'],
    aiArtifact:          ['read'],
    review:              ['read'],
    report:              ['read', 'export'],
    knowledgeContent:    ['read'],
  },

  CONSULTANT: {
    client:              ['create', 'read', 'update'],
    engagement:          ['create', 'read', 'update'],
    stakeholder:         ['create', 'read', 'update', 'delete'],
    assessmentTemplate:  ['read'],
    assessmentRun:       ['create', 'read', 'update'],
    // Workshop facilitation — enter responses on behalf of invited stakeholders
    assessmentResponse:  ['create', 'read', 'update'],
    maturityScore:       ['create', 'read'],
    frameworkResult:     ['create', 'read'],
    workshopInput:       ['create', 'read', 'update', 'delete'],
    useCase:             ['create', 'read', 'update', 'delete'],
    useCaseScore:        ['create', 'read', 'update'],
    businessCase:        ['create', 'read', 'update'],
    riskAnalysis:        ['create', 'read'],
    simulationScenario:  ['create', 'read', 'update'],
    blueprint:           ['create', 'read', 'update'],
    aiArtifact:          ['create', 'read'],
    review:              ['read'],
    report:              ['create', 'read', 'export'],
    knowledgeContent:    ['read'],
    benchmarkData:       ['read'],
  },

  REVIEWER: {
    engagement:          ['read'],
    assessmentResponse:  ['read'],
    maturityScore:       ['read'],
    frameworkResult:     ['read'],
    workshopInput:       ['read'],
    useCase:             ['read'],
    useCaseScore:        ['read'],
    businessCase:        ['read', 'approve'],
    riskAnalysis:        ['read', 'approve'],
    blueprint:           ['read', 'approve'],
    aiArtifact:          ['read', 'approve', 'update'],
    review:              ['create', 'read', 'update', 'approve'],
    report:              ['read', 'approve', 'export'],
    knowledgeContent:    ['read'],
  },

  CLIENT_ADMIN: {
    engagement:          ['read'],
    stakeholder:         ['read'],
    assessmentRun:       ['read'],
    maturityScore:       ['read'],
    frameworkResult:     ['read'],
    useCase:             ['read'],
    businessCase:        ['read'],
    riskAnalysis:        ['read'],
    blueprint:           ['read'],
    report:              ['read', 'export'],
  },

  CLIENT_STAKEHOLDER: {
    assessmentRun:       ['read'],
    assessmentResponse:  ['create', 'read', 'update'],
    report:              ['read'],
  },

  VIEWER: {
    engagement:          ['read'],
    maturityScore:       ['read'],
    report:              ['read'],
  },
};

/**
 * Check if a user role has permission to perform an action on a resource.
 */
export function can(role: UserRole, action: Action, resource: ResourceType): boolean {
  const allowedActions = PERMISSIONS[role]?.[resource];
  if (!allowedActions) return false;
  return allowedActions.includes(action);
}

/**
 * Assert permission — throws FORBIDDEN if not allowed.
 */
export function assertCan(role: UserRole, action: Action, resource: ResourceType): void {
  if (!can(role, action, resource)) {
    throw new PermissionError(
      `Role ${role} cannot ${action} ${resource}`,
    );
  }
}

export class PermissionError extends Error {
  readonly code = 'FORBIDDEN';
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}
