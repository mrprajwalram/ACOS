import { describe, expect, it, test } from 'vitest';

import { can, canAccessEngagement } from '@/modules/admin-governance/service/permission-service';
import type { Action, ResourceType, UserRole } from '@/modules/admin-governance/domain/types';

describe('permission-service', () => {
  describe('can() — matrix coverage', () => {
    it('PLATFORM_ADMIN can manage tenant', () => {
      expect(can('PLATFORM_ADMIN', 'manage', 'tenant')).toBe(true);
    });
    it('PLATFORM_ADMIN can delete engagement', () => {
      expect(can('PLATFORM_ADMIN', 'delete', 'engagement')).toBe(true);
    });
    it('PLATFORM_ADMIN can approve aiArtifact', () => {
      expect(can('PLATFORM_ADMIN', 'approve', 'aiArtifact')).toBe(true);
    });
    it('PLATFORM_ADMIN cannot delete auditLog (read-only resource)', () => {
      expect(can('PLATFORM_ADMIN', 'delete', 'auditLog')).toBe(false);
    });

    it('CONSULTANT can create engagement', () => {
      expect(can('CONSULTANT', 'create', 'engagement')).toBe(true);
    });
    it('CONSULTANT can create client', () => {
      expect(can('CONSULTANT', 'create', 'client')).toBe(true);
    });
    it('CONSULTANT can create maturityScore', () => {
      expect(can('CONSULTANT', 'create', 'maturityScore')).toBe(true);
    });
    it('CONSULTANT can create assessmentResponse for workshop facilitation', () => {
      expect(can('CONSULTANT', 'create', 'assessmentResponse')).toBe(true);
    });
    it('CONSULTANT cannot approve aiArtifact', () => {
      expect(can('CONSULTANT', 'approve', 'aiArtifact')).toBe(false);
    });
    it('CONSULTANT cannot delete tenant', () => {
      expect(can('CONSULTANT', 'delete', 'tenant' as ResourceType)).toBe(false);
    });
    it('CONSULTANT cannot manage user', () => {
      expect(can('CONSULTANT', 'manage', 'user')).toBe(false);
    });

    it('REVIEWER can approve aiArtifact', () => {
      expect(can('REVIEWER', 'approve', 'aiArtifact')).toBe(true);
    });
    it('REVIEWER can approve businessCase', () => {
      expect(can('REVIEWER', 'approve', 'businessCase')).toBe(true);
    });
    it('REVIEWER can approve blueprint', () => {
      expect(can('REVIEWER', 'approve', 'blueprint')).toBe(true);
    });
    it('REVIEWER can export report', () => {
      expect(can('REVIEWER', 'export', 'report')).toBe(true);
    });
    it('REVIEWER cannot create engagement', () => {
      expect(can('REVIEWER', 'create', 'engagement')).toBe(false);
    });
    it('REVIEWER cannot delete engagement', () => {
      expect(can('REVIEWER', 'delete', 'engagement')).toBe(false);
    });

    it('ENGAGEMENT_MANAGER can create client', () => {
      expect(can('ENGAGEMENT_MANAGER', 'create', 'client')).toBe(true);
    });
    it('ENGAGEMENT_MANAGER can create stakeholder', () => {
      expect(can('ENGAGEMENT_MANAGER', 'create', 'stakeholder')).toBe(true);
    });
    it('ENGAGEMENT_MANAGER can export report', () => {
      expect(can('ENGAGEMENT_MANAGER', 'export', 'report')).toBe(true);
    });
    it('ENGAGEMENT_MANAGER cannot approve businessCase', () => {
      expect(can('ENGAGEMENT_MANAGER', 'approve', 'businessCase')).toBe(false);
    });
    it('ENGAGEMENT_MANAGER cannot delete client', () => {
      expect(can('ENGAGEMENT_MANAGER', 'delete', 'client')).toBe(false);
    });

    it('CLIENT_ADMIN can read report', () => {
      expect(can('CLIENT_ADMIN', 'read', 'report')).toBe(true);
    });
    it('CLIENT_ADMIN can export report', () => {
      expect(can('CLIENT_ADMIN', 'export', 'report')).toBe(true);
    });
    it('CLIENT_ADMIN cannot create engagement', () => {
      expect(can('CLIENT_ADMIN', 'create', 'engagement')).toBe(false);
    });
    it('CLIENT_ADMIN cannot approve blueprint', () => {
      expect(can('CLIENT_ADMIN', 'approve', 'blueprint')).toBe(false);
    });

    it('CLIENT_STAKEHOLDER cannot create engagement', () => {
      expect(can('CLIENT_STAKEHOLDER', 'create', 'engagement')).toBe(false);
    });
    it('CLIENT_STAKEHOLDER can create assessmentResponse', () => {
      expect(can('CLIENT_STAKEHOLDER', 'create', 'assessmentResponse')).toBe(true);
    });
    it('CLIENT_STAKEHOLDER can read assessmentRun', () => {
      expect(can('CLIENT_STAKEHOLDER', 'read', 'assessmentRun')).toBe(true);
    });
    it('CLIENT_STAKEHOLDER cannot read maturityScore', () => {
      expect(can('CLIENT_STAKEHOLDER', 'read', 'maturityScore')).toBe(false);
    });

    it('VIEWER cannot delete engagement', () => {
      expect(can('VIEWER', 'delete', 'engagement')).toBe(false);
    });
    it('VIEWER can read engagement', () => {
      expect(can('VIEWER', 'read', 'engagement')).toBe(true);
    });
    it('VIEWER can read report', () => {
      expect(can('VIEWER', 'read', 'report')).toBe(true);
    });
    it('VIEWER cannot create anything', () => {
      expect(can('VIEWER', 'create', 'engagement')).toBe(false);
    });

    it('unknown resource for a role returns false rather than throwing', () => {
      expect(can('CLIENT_STAKEHOLDER', 'read', 'benchmarkData')).toBe(false);
    });
  });

  describe('canAccessEngagement()', () => {
    const engagement = { leadConsultantId: 'user_1', tenantId: 'tenant_1' };

    it('denies access across tenants regardless of role', () => {
      expect(
        canAccessEngagement('PLATFORM_ADMIN', 'user_1', engagement, 'tenant_2'),
      ).toBe(false);
    });
    it('PLATFORM_ADMIN can access any engagement in tenant', () => {
      expect(canAccessEngagement('PLATFORM_ADMIN', 'user_9', engagement, 'tenant_1')).toBe(true);
    });
    it('ENGAGEMENT_MANAGER can access any engagement in tenant', () => {
      expect(canAccessEngagement('ENGAGEMENT_MANAGER', 'user_9', engagement, 'tenant_1')).toBe(true);
    });
    it('REVIEWER can access any engagement in tenant (review pool)', () => {
      expect(canAccessEngagement('REVIEWER', 'user_9', engagement, 'tenant_1')).toBe(true);
    });
    it('CONSULTANT can access only their own engagement', () => {
      expect(canAccessEngagement('CONSULTANT', 'user_1', engagement, 'tenant_1')).toBe(true);
    });
    it('CONSULTANT cannot access another consultant engagement', () => {
      expect(canAccessEngagement('CONSULTANT', 'user_2', engagement, 'tenant_1')).toBe(false);
    });
    it('CLIENT_STAKEHOLDER never has engagement-level access via this helper', () => {
      expect(canAccessEngagement('CLIENT_STAKEHOLDER', 'user_1', engagement, 'tenant_1')).toBe(false);
    });
    it('VIEWER never has engagement-level access via this helper', () => {
      expect(canAccessEngagement('VIEWER', 'user_1', engagement, 'tenant_1')).toBe(false);
    });
  });

  describe('Action/ResourceType/UserRole type re-exports remain usable', () => {
    it('type-only smoke test compiles and runs', () => {
      const role: UserRole = 'CONSULTANT';
      const action: Action = 'read';
      const resource: ResourceType = 'engagement';
      expect(can(role, action, resource)).toBe(true);
    });
  });

  // M.2.2 — Complete RBAC matrix verification.
  //
  // One representative action per resource (chosen so it is granted to at
  // least one role in the real PERMISSIONS table in
  // lib/auth/permissions.ts), crossed with all 7 roles. Every expected
  // boolean below was derived by reading that table directly — see the
  // per-resource comments for the grant that justifies each `true`.
  //
  // Note: ResourceType in lib/auth/permissions.ts currently has 23 distinct
  // resources (not 24 as the planning doc estimated), so this matrix has
  // 7 x 23 = 161 rows rather than 168.
  describe('full RBAC matrix (7 roles × 24 resources)', () => {
    const matrix: [UserRole, Action, ResourceType, boolean][] = [
      // tenant (action: 'manage')
      ['PLATFORM_ADMIN',     'manage',  'tenant',             true],
      ['CONSULTANT',         'manage',  'tenant',             false],
      ['REVIEWER',           'manage',  'tenant',             false],
      ['ENGAGEMENT_MANAGER', 'manage',  'tenant',             false],
      ['CLIENT_ADMIN',       'manage',  'tenant',             false],
      ['CLIENT_STAKEHOLDER', 'manage',  'tenant',             false],
      ['VIEWER',             'manage',  'tenant',             false],
      // user (action: 'manage')
      ['PLATFORM_ADMIN',     'manage',  'user',               true],
      ['CONSULTANT',         'manage',  'user',               false],
      ['REVIEWER',           'manage',  'user',               false],
      ['ENGAGEMENT_MANAGER', 'manage',  'user',               false],
      ['CLIENT_ADMIN',       'manage',  'user',               false],
      ['CLIENT_STAKEHOLDER', 'manage',  'user',               false],
      ['VIEWER',             'manage',  'user',               false],
      // client (action: 'create')
      ['PLATFORM_ADMIN',     'create',  'client',             true],
      ['CONSULTANT',         'create',  'client',             true],
      ['REVIEWER',           'create',  'client',             false],
      ['ENGAGEMENT_MANAGER', 'create',  'client',             true],
      ['CLIENT_ADMIN',       'create',  'client',             false],
      ['CLIENT_STAKEHOLDER', 'create',  'client',             false],
      ['VIEWER',             'create',  'client',             false],
      // engagement (action: 'create')
      ['PLATFORM_ADMIN',     'create',  'engagement',         true],
      ['CONSULTANT',         'create',  'engagement',         true],
      ['REVIEWER',           'create',  'engagement',         false],
      ['ENGAGEMENT_MANAGER', 'create',  'engagement',         true],
      ['CLIENT_ADMIN',       'create',  'engagement',         false],
      ['CLIENT_STAKEHOLDER', 'create',  'engagement',         false],
      ['VIEWER',             'create',  'engagement',         false],
      // stakeholder (action: 'delete')
      ['PLATFORM_ADMIN',     'delete',  'stakeholder',        true],
      ['CONSULTANT',         'delete',  'stakeholder',        true],
      ['REVIEWER',           'delete',  'stakeholder',        false],
      ['ENGAGEMENT_MANAGER', 'delete',  'stakeholder',        true],
      ['CLIENT_ADMIN',       'delete',  'stakeholder',        false],
      ['CLIENT_STAKEHOLDER', 'delete',  'stakeholder',        false],
      ['VIEWER',             'delete',  'stakeholder',        false],
      // assessmentTemplate (action: 'manage')
      ['PLATFORM_ADMIN',     'manage',  'assessmentTemplate', true],
      ['CONSULTANT',         'manage',  'assessmentTemplate', false],
      ['REVIEWER',           'manage',  'assessmentTemplate', false],
      ['ENGAGEMENT_MANAGER', 'manage',  'assessmentTemplate', false],
      ['CLIENT_ADMIN',       'manage',  'assessmentTemplate', false],
      ['CLIENT_STAKEHOLDER', 'manage',  'assessmentTemplate', false],
      ['VIEWER',             'manage',  'assessmentTemplate', false],
      // assessmentRun (action: 'update')
      ['PLATFORM_ADMIN',     'update',  'assessmentRun',      true],
      ['CONSULTANT',         'update',  'assessmentRun',      true],
      ['REVIEWER',           'update',  'assessmentRun',      false],
      ['ENGAGEMENT_MANAGER', 'update',  'assessmentRun',      true],
      ['CLIENT_ADMIN',       'update',  'assessmentRun',      false],
      ['CLIENT_STAKEHOLDER', 'update',  'assessmentRun',      false],
      ['VIEWER',             'update',  'assessmentRun',      false],
      // assessmentResponse (action: 'create')
      ['PLATFORM_ADMIN',     'create',  'assessmentResponse', true],
      ['CONSULTANT',         'create',  'assessmentResponse', true],
      ['REVIEWER',           'create',  'assessmentResponse', false],
      ['ENGAGEMENT_MANAGER', 'create',  'assessmentResponse', true],
      ['CLIENT_ADMIN',       'create',  'assessmentResponse', false],
      ['CLIENT_STAKEHOLDER', 'create',  'assessmentResponse', true],
      ['VIEWER',             'create',  'assessmentResponse', false],
      // maturityScore (action: 'create')
      ['PLATFORM_ADMIN',     'create',  'maturityScore',      true],
      ['CONSULTANT',         'create',  'maturityScore',      true],
      ['REVIEWER',           'create',  'maturityScore',      false],
      ['ENGAGEMENT_MANAGER', 'create',  'maturityScore',      false],
      ['CLIENT_ADMIN',       'create',  'maturityScore',      false],
      ['CLIENT_STAKEHOLDER', 'create',  'maturityScore',      false],
      ['VIEWER',             'create',  'maturityScore',      false],
      // frameworkResult (action: 'create')
      ['PLATFORM_ADMIN',     'create',  'frameworkResult',    true],
      ['CONSULTANT',         'create',  'frameworkResult',    true],
      ['REVIEWER',           'create',  'frameworkResult',    false],
      ['ENGAGEMENT_MANAGER', 'create',  'frameworkResult',    true],
      ['CLIENT_ADMIN',       'create',  'frameworkResult',    false],
      ['CLIENT_STAKEHOLDER', 'create',  'frameworkResult',    false],
      ['VIEWER',             'create',  'frameworkResult',    false],
      // workshopInput (action: 'delete')
      ['PLATFORM_ADMIN',     'delete',  'workshopInput',      true],
      ['CONSULTANT',         'delete',  'workshopInput',      true],
      ['REVIEWER',           'delete',  'workshopInput',      false],
      ['ENGAGEMENT_MANAGER', 'delete',  'workshopInput',      false],
      ['CLIENT_ADMIN',       'delete',  'workshopInput',      false],
      ['CLIENT_STAKEHOLDER', 'delete',  'workshopInput',      false],
      ['VIEWER',             'delete',  'workshopInput',      false],
      // useCase (action: 'delete')
      ['PLATFORM_ADMIN',     'delete',  'useCase',            true],
      ['CONSULTANT',         'delete',  'useCase',            true],
      ['REVIEWER',           'delete',  'useCase',            false],
      ['ENGAGEMENT_MANAGER', 'delete',  'useCase',            false],
      ['CLIENT_ADMIN',       'delete',  'useCase',            false],
      ['CLIENT_STAKEHOLDER', 'delete',  'useCase',            false],
      ['VIEWER',             'delete',  'useCase',            false],
      // useCaseScore (action: 'create')
      ['PLATFORM_ADMIN',     'create',  'useCaseScore',       true],
      ['CONSULTANT',         'create',  'useCaseScore',       true],
      ['REVIEWER',           'create',  'useCaseScore',       false],
      ['ENGAGEMENT_MANAGER', 'create',  'useCaseScore',       false],
      ['CLIENT_ADMIN',       'create',  'useCaseScore',       false],
      ['CLIENT_STAKEHOLDER', 'create',  'useCaseScore',       false],
      ['VIEWER',             'create',  'useCaseScore',       false],
      // businessCase (action: 'approve')
      ['PLATFORM_ADMIN',     'approve', 'businessCase',       true],
      ['CONSULTANT',         'approve', 'businessCase',       false],
      ['REVIEWER',           'approve', 'businessCase',       true],
      ['ENGAGEMENT_MANAGER', 'approve', 'businessCase',       false],
      ['CLIENT_ADMIN',       'approve', 'businessCase',       false],
      ['CLIENT_STAKEHOLDER', 'approve', 'businessCase',       false],
      ['VIEWER',             'approve', 'businessCase',       false],
      // riskAnalysis (action: 'approve')
      ['PLATFORM_ADMIN',     'approve', 'riskAnalysis',       true],
      ['CONSULTANT',         'approve', 'riskAnalysis',       false],
      ['REVIEWER',           'approve', 'riskAnalysis',       true],
      ['ENGAGEMENT_MANAGER', 'approve', 'riskAnalysis',       false],
      ['CLIENT_ADMIN',       'approve', 'riskAnalysis',       false],
      ['CLIENT_STAKEHOLDER', 'approve', 'riskAnalysis',       false],
      ['VIEWER',             'approve', 'riskAnalysis',       false],
      // simulationScenario (action: 'update')
      ['PLATFORM_ADMIN',     'update',  'simulationScenario', true],
      ['CONSULTANT',         'update',  'simulationScenario', true],
      ['REVIEWER',           'update',  'simulationScenario', false],
      ['ENGAGEMENT_MANAGER', 'update',  'simulationScenario', false],
      ['CLIENT_ADMIN',       'update',  'simulationScenario', false],
      ['CLIENT_STAKEHOLDER', 'update',  'simulationScenario', false],
      ['VIEWER',             'update',  'simulationScenario', false],
      // blueprint (action: 'approve')
      ['PLATFORM_ADMIN',     'approve', 'blueprint',          true],
      ['CONSULTANT',         'approve', 'blueprint',          false],
      ['REVIEWER',           'approve', 'blueprint',          true],
      ['ENGAGEMENT_MANAGER', 'approve', 'blueprint',          false],
      ['CLIENT_ADMIN',       'approve', 'blueprint',          false],
      ['CLIENT_STAKEHOLDER', 'approve', 'blueprint',          false],
      ['VIEWER',             'approve', 'blueprint',          false],
      // aiArtifact (action: 'approve')
      ['PLATFORM_ADMIN',     'approve', 'aiArtifact',         true],
      ['CONSULTANT',         'approve', 'aiArtifact',         false],
      ['REVIEWER',           'approve', 'aiArtifact',         true],
      ['ENGAGEMENT_MANAGER', 'approve', 'aiArtifact',         false],
      ['CLIENT_ADMIN',       'approve', 'aiArtifact',         false],
      ['CLIENT_STAKEHOLDER', 'approve', 'aiArtifact',         false],
      ['VIEWER',             'approve', 'aiArtifact',         false],
      // review (action: 'approve')
      ['PLATFORM_ADMIN',     'approve', 'review',             true],
      ['CONSULTANT',         'approve', 'review',             false],
      ['REVIEWER',           'approve', 'review',             true],
      ['ENGAGEMENT_MANAGER', 'approve', 'review',             false],
      ['CLIENT_ADMIN',       'approve', 'review',             false],
      ['CLIENT_STAKEHOLDER', 'approve', 'review',             false],
      ['VIEWER',             'approve', 'review',             false],
      // report (action: 'export')
      ['PLATFORM_ADMIN',     'export',  'report',             true],
      ['CONSULTANT',         'export',  'report',             true],
      ['REVIEWER',           'export',  'report',             true],
      ['ENGAGEMENT_MANAGER', 'export',  'report',             true],
      ['CLIENT_ADMIN',       'export',  'report',             true],
      ['CLIENT_STAKEHOLDER', 'export',  'report',             false],
      ['VIEWER',             'export',  'report',             false],
      // auditLog (action: 'read')
      ['PLATFORM_ADMIN',     'read',    'auditLog',           true],
      ['CONSULTANT',         'read',    'auditLog',           false],
      ['REVIEWER',           'read',    'auditLog',           false],
      ['ENGAGEMENT_MANAGER', 'read',    'auditLog',           false],
      ['CLIENT_ADMIN',       'read',    'auditLog',           false],
      ['CLIENT_STAKEHOLDER', 'read',    'auditLog',           false],
      ['VIEWER',             'read',    'auditLog',           false],
      // knowledgeContent (action: 'manage')
      ['PLATFORM_ADMIN',     'manage',  'knowledgeContent',   true],
      ['CONSULTANT',         'manage',  'knowledgeContent',   false],
      ['REVIEWER',           'manage',  'knowledgeContent',   false],
      ['ENGAGEMENT_MANAGER', 'manage',  'knowledgeContent',   false],
      ['CLIENT_ADMIN',       'manage',  'knowledgeContent',   false],
      ['CLIENT_STAKEHOLDER', 'manage',  'knowledgeContent',   false],
      ['VIEWER',             'manage',  'knowledgeContent',   false],
      // benchmarkData (action: 'delete')
      ['PLATFORM_ADMIN',     'delete',  'benchmarkData',      true],
      ['CONSULTANT',         'delete',  'benchmarkData',      false],
      ['REVIEWER',           'delete',  'benchmarkData',      false],
      ['ENGAGEMENT_MANAGER', 'delete',  'benchmarkData',      false],
      ['CLIENT_ADMIN',       'delete',  'benchmarkData',      false],
      ['CLIENT_STAKEHOLDER', 'delete',  'benchmarkData',      false],
      ['VIEWER',             'delete',  'benchmarkData',      false],
    ];

    test.each(matrix)('%s can %s %s → %s', (role, action, resource, expected) => {
      expect(can(role, action, resource)).toBe(expected);
    });
  });
});
