import { beforeEach, describe, expect, it, vi } from 'vitest';
import { and, eq } from 'drizzle-orm';

import { users } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { PermissionError } from '@/lib/auth/permissions';
import { TenantAccessError } from '@/lib/auth/tenant';

function mockAuthContext(
  role: AuthContext['role'] = 'PLATFORM_ADMIN',
  tenantId = 'tenant_1',
): AuthContext {
  return { userId: 'user_1', clerkUserId: 'clerk_1', tenantId, role, orgId: 'org_1' };
}

const auditMock = vi.fn();
vi.mock('@/lib/utils/audit', () => ({ logAuditEvent: (...args: unknown[]) => auditMock(...args) }));

const inviteOrgMemberMock = vi.fn();
vi.mock('@/lib/auth/invite', () => ({ inviteOrgMember: (...args: unknown[]) => inviteOrgMemberMock(...args) }));

const selectMock = vi.fn();
const findFirstMock = vi.fn();
const updateMock = vi.fn();
vi.mock('@/lib/db', () => ({
  getDb: () => ({
    select: selectMock,
    query: { users: { findFirst: findFirstMock } },
    update: updateMock,
  }),
}));

const { listUsers, updateUserRole, inviteUser, updateUserStatus, UserNotFoundError } = await import(
  '@/modules/admin-governance/service/user-service'
);

function mockSelectChain(rows: unknown[]) {
  const whereMock = vi.fn().mockResolvedValue(rows);
  const fromMock = vi.fn().mockReturnValue({ where: whereMock });
  selectMock.mockReturnValue({ from: fromMock });
  return { whereMock, fromMock };
}

function mockUpdateChain(returnedRows: unknown[]) {
  const returningMock = vi.fn().mockResolvedValue(returnedRows);
  const whereMock = vi.fn().mockReturnValue({ returning: returningMock });
  const setMock = vi.fn().mockReturnValue({ where: whereMock });
  updateMock.mockReturnValue({ set: setMock });
  return { setMock, whereMock, returningMock };
}

describe('user-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listUsers', () => {
    it('rejects a role without user:manage permission', async () => {
      const { whereMock } = mockSelectChain([]);
      const ctx = mockAuthContext('CONSULTANT');

      await expect(listUsers(ctx)).rejects.toThrow(PermissionError);
      expect(whereMock).not.toHaveBeenCalled();
    });

    it('scopes the query to ctx.tenantId and maps rows to UserSummary', async () => {
      const now = new Date();
      const { whereMock } = mockSelectChain([
        {
          id: 'u1',
          tenantId: 'tenant_1',
          clerkUserId: 'clerk_1',
          name: 'Alice',
          email: 'alice@example.com',
          role: 'CONSULTANT',
          status: 'ACTIVE',
          createdAt: now,
          extraField: 'should be dropped',
        },
      ]);
      const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

      const result = await listUsers(ctx);

      expect(whereMock).toHaveBeenCalledWith(eq(users.tenantId, 'tenant_1'));
      expect(result).toEqual([
        {
          id: 'u1',
          clerkUserId: 'clerk_1',
          name: 'Alice',
          email: 'alice@example.com',
          role: 'CONSULTANT',
          status: 'ACTIVE',
          createdAt: now,
        },
      ]);
    });
  });

  describe('updateUserRole', () => {
    it('rejects a role without user:update permission', async () => {
      findFirstMock.mockResolvedValue({ id: 'u1', tenantId: 'tenant_1', role: 'CONSULTANT' });
      const ctx = mockAuthContext('CLIENT_STAKEHOLDER');

      await expect(updateUserRole({ userId: 'u1', role: 'REVIEWER' }, ctx)).rejects.toThrow(
        PermissionError,
      );
      expect(updateMock).not.toHaveBeenCalled();
    });

    it('throws UserNotFoundError when the target user does not exist', async () => {
      findFirstMock.mockResolvedValue(undefined);
      const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

      await expect(updateUserRole({ userId: 'missing', role: 'REVIEWER' }, ctx)).rejects.toThrow(
        UserNotFoundError,
      );
      await expect(updateUserRole({ userId: 'missing', role: 'REVIEWER' }, ctx)).rejects.toThrow(
        'User not found: missing',
      );
      expect(updateMock).not.toHaveBeenCalled();
    });

    it('throws TenantAccessError when the target user belongs to a different tenant', async () => {
      findFirstMock.mockResolvedValue({ id: 'u1', tenantId: 'tenant_2', role: 'CONSULTANT' });
      const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

      await expect(updateUserRole({ userId: 'u1', role: 'REVIEWER' }, ctx)).rejects.toThrow(
        TenantAccessError,
      );
      expect(updateMock).not.toHaveBeenCalled();
    });

    it('finds the user by id only (not yet tenant-scoped) before the ownership check', async () => {
      findFirstMock.mockResolvedValue({ id: 'u1', tenantId: 'tenant_1', role: 'CONSULTANT' });
      mockUpdateChain([{ id: 'u1', tenantId: 'tenant_1', role: 'REVIEWER' }]);
      const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

      await updateUserRole({ userId: 'u1', role: 'REVIEWER' }, ctx);

      expect(findFirstMock).toHaveBeenCalledWith({ where: eq(users.id, 'u1') });
    });

    it('updates the role, scopes the update by id + tenant, and logs the audit event with before/after', async () => {
      findFirstMock.mockResolvedValue({ id: 'u1', tenantId: 'tenant_1', role: 'CONSULTANT' });
      const updatedRow = { id: 'u1', tenantId: 'tenant_1', role: 'REVIEWER' };
      const { setMock, whereMock } = mockUpdateChain([updatedRow]);
      const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

      const result = await updateUserRole({ userId: 'u1', role: 'REVIEWER' }, ctx);

      expect(setMock).toHaveBeenCalledWith(
        expect.objectContaining({ role: 'REVIEWER', updatedAt: expect.any(Date) }),
      );
      expect(whereMock).toHaveBeenCalledWith(
        and(eq(users.id, 'u1'), eq(users.tenantId, 'tenant_1')),
      );
      expect(result).toEqual(updatedRow);
      expect(auditMock).toHaveBeenCalledWith({
        action: 'USER_ROLE_CHANGED',
        entityType: 'user',
        entityId: 'u1',
        ctx,
        before: { role: 'CONSULTANT' },
        after: { role: 'REVIEWER' },
      });
    });
  });

  describe('inviteUser', () => {
    it('rejects a role without user:manage permission', async () => {
      const ctx = mockAuthContext('CONSULTANT');

      await expect(
        inviteUser({ email: 'new@example.com', role: 'REVIEWER' }, ctx),
      ).rejects.toThrow(PermissionError);
      expect(inviteOrgMemberMock).not.toHaveBeenCalled();
    });

    it('sends a Clerk org invitation and logs the audit event', async () => {
      const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

      await inviteUser({ email: 'new@example.com', role: 'REVIEWER' }, ctx);

      expect(inviteOrgMemberMock).toHaveBeenCalledWith('tenant_1', 'new@example.com', 'REVIEWER', 'user_1');
      expect(auditMock).toHaveBeenCalledWith({
        action: 'USER_CREATED',
        entityType: 'user',
        entityId: 'new@example.com',
        ctx,
        after: { email: 'new@example.com', role: 'REVIEWER' },
      });
    });
  });

  describe('updateUserStatus', () => {
    it('rejects a role without user:update permission', async () => {
      findFirstMock.mockResolvedValue({ id: 'u1', tenantId: 'tenant_1', status: 'ACTIVE' });
      const ctx = mockAuthContext('CLIENT_STAKEHOLDER');

      await expect(updateUserStatus('u1', { status: 'SUSPENDED' }, ctx)).rejects.toThrow(PermissionError);
      expect(updateMock).not.toHaveBeenCalled();
    });

    it('throws UserNotFoundError when the target user does not exist', async () => {
      findFirstMock.mockResolvedValue(undefined);
      const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

      await expect(updateUserStatus('missing', { status: 'SUSPENDED' }, ctx)).rejects.toThrow(
        UserNotFoundError,
      );
      expect(updateMock).not.toHaveBeenCalled();
    });

    it('throws TenantAccessError when the target user belongs to a different tenant', async () => {
      findFirstMock.mockResolvedValue({ id: 'u1', tenantId: 'tenant_2', status: 'ACTIVE' });
      const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

      await expect(updateUserStatus('u1', { status: 'SUSPENDED' }, ctx)).rejects.toThrow(
        TenantAccessError,
      );
      expect(updateMock).not.toHaveBeenCalled();
    });

    it('updates the status, scopes the update by id + tenant, and logs the audit event with before/after', async () => {
      findFirstMock.mockResolvedValue({ id: 'u1', tenantId: 'tenant_1', status: 'ACTIVE' });
      const updatedRow = { id: 'u1', tenantId: 'tenant_1', status: 'SUSPENDED' };
      const { setMock, whereMock } = mockUpdateChain([updatedRow]);
      const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

      const result = await updateUserStatus('u1', { status: 'SUSPENDED' }, ctx);

      expect(setMock).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'SUSPENDED', updatedAt: expect.any(Date) }),
      );
      expect(whereMock).toHaveBeenCalledWith(
        and(eq(users.id, 'u1'), eq(users.tenantId, 'tenant_1')),
      );
      expect(result).toEqual(updatedRow);
      expect(auditMock).toHaveBeenCalledWith({
        action: 'USER_STATUS_CHANGED',
        entityType: 'user',
        entityId: 'u1',
        ctx,
        before: { status: 'ACTIVE' },
        after: { status: 'SUSPENDED' },
      });
    });
  });
});
