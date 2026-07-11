import { describe, it, expect } from 'vitest';
import { can, type UserRole, type Action, type ResourceType } from '@/lib/auth/permissions';

describe('RBAC permissions matrix — can()', () => {
  describe('PLATFORM_ADMIN', () => {
    it('can manage tenants', () => {
      expect(can('PLATFORM_ADMIN', 'manage', 'tenant')).toBe(true);
    });
    it('can approve reports', () => {
      expect(can('PLATFORM_ADMIN', 'approve', 'report')).toBe(true);
    });
    it('can read audit logs', () => {
      expect(can('PLATFORM_ADMIN', 'read', 'auditLog')).toBe(true);
    });
    it('cannot delete audit logs', () => {
      expect(can('PLATFORM_ADMIN', 'delete', 'auditLog')).toBe(false);
    });
  });

  describe('CONSULTANT', () => {
    it('can create engagements', () => {
      expect(can('CONSULTANT', 'create', 'engagement')).toBe(true);
    });
    it('can create use cases', () => {
      expect(can('CONSULTANT', 'create', 'useCase')).toBe(true);
    });
    it('can create assessmentResponse for workshop facilitation', () => {
      expect(can('CONSULTANT', 'create', 'assessmentResponse')).toBe(true);
    });
    it('cannot approve aiArtifacts', () => {
      expect(can('CONSULTANT', 'approve', 'aiArtifact')).toBe(false);
    });
    it('cannot manage tenants', () => {
      expect(can('CONSULTANT', 'manage', 'tenant')).toBe(false);
    });
    it('cannot delete audit logs', () => {
      expect(can('CONSULTANT', 'delete', 'auditLog')).toBe(false);
    });
  });

  describe('REVIEWER', () => {
    it('can approve aiArtifacts', () => {
      expect(can('REVIEWER', 'approve', 'aiArtifact')).toBe(true);
    });
    it('can approve businessCase', () => {
      expect(can('REVIEWER', 'approve', 'businessCase')).toBe(true);
    });
    it('cannot create engagements', () => {
      expect(can('REVIEWER', 'create', 'engagement')).toBe(false);
    });
    it('cannot manage tenants', () => {
      expect(can('REVIEWER', 'manage', 'tenant')).toBe(false);
    });
  });

  describe('ENGAGEMENT_MANAGER', () => {
    it('can create engagements', () => {
      expect(can('ENGAGEMENT_MANAGER', 'create', 'engagement')).toBe(true);
    });
    it('cannot approve aiArtifacts', () => {
      expect(can('ENGAGEMENT_MANAGER', 'approve', 'aiArtifact')).toBe(false);
    });
    it('can export reports', () => {
      expect(can('ENGAGEMENT_MANAGER', 'export', 'report')).toBe(true);
    });
  });

  describe('CLIENT_ADMIN', () => {
    it('can read engagements', () => {
      expect(can('CLIENT_ADMIN', 'read', 'engagement')).toBe(true);
    });
    it('cannot create engagements', () => {
      expect(can('CLIENT_ADMIN', 'create', 'engagement')).toBe(false);
    });
    it('can export reports', () => {
      expect(can('CLIENT_ADMIN', 'export', 'report')).toBe(true);
    });
    it('cannot manage tenants', () => {
      expect(can('CLIENT_ADMIN', 'manage', 'tenant')).toBe(false);
    });
  });

  describe('CLIENT_STAKEHOLDER', () => {
    it('can create assessmentResponse', () => {
      expect(can('CLIENT_STAKEHOLDER', 'create', 'assessmentResponse')).toBe(true);
    });
    it('can read reports', () => {
      expect(can('CLIENT_STAKEHOLDER', 'read', 'report')).toBe(true);
    });
    it('cannot create engagements', () => {
      expect(can('CLIENT_STAKEHOLDER', 'create', 'engagement')).toBe(false);
    });
    it('cannot approve anything', () => {
      expect(can('CLIENT_STAKEHOLDER', 'approve', 'aiArtifact')).toBe(false);
    });
  });

  describe('VIEWER', () => {
    it('can read engagements', () => {
      expect(can('VIEWER', 'read', 'engagement')).toBe(true);
    });
    it('can read maturityScore', () => {
      expect(can('VIEWER', 'read', 'maturityScore')).toBe(true);
    });
    it('cannot create anything', () => {
      expect(can('VIEWER', 'create', 'engagement')).toBe(false);
    });
    it('cannot approve anything', () => {
      expect(can('VIEWER', 'approve', 'report')).toBe(false);
    });
    it('cannot manage tenants', () => {
      expect(can('VIEWER', 'manage', 'tenant')).toBe(false);
    });
  });

  describe('edge cases', () => {
    it('returns false for undefined resource', () => {
      expect(can('CONSULTANT', 'read', 'auditLog' as ResourceType)).toBe(false);
    });
  });
});
