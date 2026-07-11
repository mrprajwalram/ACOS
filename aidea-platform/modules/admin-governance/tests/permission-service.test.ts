import { describe, expect, it } from 'vitest';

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
});
