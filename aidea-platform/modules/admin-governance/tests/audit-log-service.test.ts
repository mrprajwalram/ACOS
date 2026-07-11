import { beforeEach, describe, expect, it, vi } from 'vitest';
import { and, desc, eq, gte, lte } from 'drizzle-orm';

import { auditLogs } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { PermissionError } from '@/lib/auth/permissions';
import { TenantAccessError } from '@/lib/auth/tenant';

function mockAuthContext(
  role: AuthContext['role'] = 'PLATFORM_ADMIN',
  tenantId = 'tenant_1',
): AuthContext {
  return { userId: 'user_1', clerkUserId: 'clerk_1', tenantId, role, orgId: 'org_1' };
}

const selectMock = vi.fn();
vi.mock('@/lib/db', () => ({ getDb: () => ({ select: selectMock }) }));

const { getAuditLogs } = await import('@/modules/admin-governance/service/audit-log-service');

function mockChain(rows: unknown[]) {
  const offsetMock = vi.fn().mockResolvedValue(rows);
  const limitMock = vi.fn().mockReturnValue({ offset: offsetMock });
  const orderByMock = vi.fn().mockReturnValue({ limit: limitMock });
  const whereMock = vi.fn().mockReturnValue({ orderBy: orderByMock });
  const fromMock = vi.fn().mockReturnValue({ where: whereMock });
  selectMock.mockReturnValue({ from: fromMock });
  return { offsetMock, limitMock, orderByMock, whereMock, fromMock };
}

describe('audit-log-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects a role without auditLog:read permission', async () => {
    const { whereMock } = mockChain([]);
    const ctx = mockAuthContext('CONSULTANT');

    await expect(getAuditLogs('tenant_1', { limit: 50, offset: 0 }, ctx)).rejects.toThrow(
      PermissionError,
    );
    await expect(getAuditLogs('tenant_1', { limit: 50, offset: 0 }, ctx)).rejects.toThrow(
      /cannot read auditLog/i,
    );
    expect(whereMock).not.toHaveBeenCalled();
  });

  it('throws TenantAccessError when the requested tenantId does not match ctx.tenantId', async () => {
    const { whereMock } = mockChain([]);
    const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

    await expect(getAuditLogs('tenant_2', { limit: 50, offset: 0 }, ctx)).rejects.toThrow(
      TenantAccessError,
    );
    expect(whereMock).not.toHaveBeenCalled();
  });

  it('applies only tenant scoping when no optional filters are present', async () => {
    const { whereMock } = mockChain([]);
    const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

    await getAuditLogs('tenant_1', { limit: 50, offset: 0 }, ctx);

    expect(whereMock).toHaveBeenCalledWith(and(eq(auditLogs.tenantId, 'tenant_1')));
  });

  it('appends an entityType condition only when present in the filter', async () => {
    const { whereMock } = mockChain([]);
    const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

    await getAuditLogs('tenant_1', { entityType: 'engagement', limit: 50, offset: 0 }, ctx);

    expect(whereMock).toHaveBeenCalledWith(
      and(eq(auditLogs.tenantId, 'tenant_1'), eq(auditLogs.entityType, 'engagement')),
    );
  });

  it('appends an entityId condition only when present in the filter', async () => {
    const { whereMock } = mockChain([]);
    const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

    await getAuditLogs('tenant_1', { entityId: 'eng_1', limit: 50, offset: 0 }, ctx);

    expect(whereMock).toHaveBeenCalledWith(
      and(eq(auditLogs.tenantId, 'tenant_1'), eq(auditLogs.entityId, 'eng_1')),
    );
  });

  it('appends an actorUserId condition only when present in the filter', async () => {
    const { whereMock } = mockChain([]);
    const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

    await getAuditLogs('tenant_1', { actorUserId: 'user_9', limit: 50, offset: 0 }, ctx);

    expect(whereMock).toHaveBeenCalledWith(
      and(eq(auditLogs.tenantId, 'tenant_1'), eq(auditLogs.actorUserId, 'user_9')),
    );
  });

  it('appends from/to date-range conditions only when present in the filter', async () => {
    const { whereMock } = mockChain([]);
    const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');
    const from = '2026-01-01T00:00:00.000Z';
    const to = '2026-02-01T00:00:00.000Z';

    await getAuditLogs('tenant_1', { from, to, limit: 50, offset: 0 }, ctx);

    expect(whereMock).toHaveBeenCalledWith(
      and(
        eq(auditLogs.tenantId, 'tenant_1'),
        gte(auditLogs.createdAt, new Date(from)),
        lte(auditLogs.createdAt, new Date(to)),
      ),
    );
  });

  it('combines every filter condition together with tenant scoping first', async () => {
    const { whereMock } = mockChain([]);
    const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');
    const from = '2026-01-01T00:00:00.000Z';
    const to = '2026-02-01T00:00:00.000Z';

    await getAuditLogs(
      'tenant_1',
      {
        entityType: 'engagement',
        entityId: 'eng_1',
        actorUserId: 'user_9',
        from,
        to,
        limit: 25,
        offset: 5,
      },
      ctx,
    );

    expect(whereMock).toHaveBeenCalledWith(
      and(
        eq(auditLogs.tenantId, 'tenant_1'),
        eq(auditLogs.entityType, 'engagement'),
        eq(auditLogs.entityId, 'eng_1'),
        eq(auditLogs.actorUserId, 'user_9'),
        gte(auditLogs.createdAt, new Date(from)),
        lte(auditLogs.createdAt, new Date(to)),
      ),
    );
  });

  it('orders by createdAt desc and applies limit/offset from the filter, returning the rows', async () => {
    const rows = [{ id: 'log_1' }];
    const { orderByMock, limitMock, offsetMock } = mockChain(rows);
    const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

    const result = await getAuditLogs('tenant_1', { limit: 25, offset: 5 }, ctx);

    expect(orderByMock).toHaveBeenCalledWith(desc(auditLogs.createdAt));
    expect(limitMock).toHaveBeenCalledWith(25);
    expect(offsetMock).toHaveBeenCalledWith(5);
    expect(result).toBe(rows);
  });
});
