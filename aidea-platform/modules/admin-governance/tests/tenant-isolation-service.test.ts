import { beforeEach, describe, expect, it, vi } from 'vitest';
import { and, eq } from 'drizzle-orm';

import { engagements } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { PermissionError } from '@/lib/auth/permissions';

function mockAuthContext(
  role: AuthContext['role'] = 'PLATFORM_ADMIN',
  tenantId = 'tenant_1',
): AuthContext {
  return { userId: 'user_1', clerkUserId: 'clerk_1', tenantId, role, orgId: 'org_1' };
}

const findFirstMock = vi.fn();
vi.mock('@/lib/db', () => ({
  getDb: () => ({ query: { engagements: { findFirst: findFirstMock } } }),
}));

const { assertEngagementAccess } = await import(
  '@/modules/admin-governance/service/tenant-isolation-service'
);

describe('tenant-isolation-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects a role without engagement:read permission', async () => {
    const ctx = mockAuthContext('CLIENT_STAKEHOLDER');

    await expect(assertEngagementAccess('eng_1', ctx)).rejects.toThrow(PermissionError);
    expect(findFirstMock).not.toHaveBeenCalled();
  });

  it('queries with an id match and tenant scoping combined via and()', async () => {
    findFirstMock.mockResolvedValue({ id: 'eng_1', tenantId: 'tenant_1' });
    const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

    await assertEngagementAccess('eng_1', ctx);

    expect(findFirstMock).toHaveBeenCalledWith({
      where: and(eq(engagements.id, 'eng_1'), eq(engagements.tenantId, 'tenant_1')),
    });
  });

  it('throws ENGAGEMENT_NOT_FOUND when the query returns undefined', async () => {
    findFirstMock.mockResolvedValue(undefined);
    const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

    await expect(assertEngagementAccess('eng_missing', ctx)).rejects.toThrow(
      'ENGAGEMENT_NOT_FOUND:eng_missing',
    );
  });

  it('returns the engagement row when found', async () => {
    const engagement = { id: 'eng_1', tenantId: 'tenant_1', name: 'Acme' };
    findFirstMock.mockResolvedValue(engagement);
    const ctx = mockAuthContext('PLATFORM_ADMIN', 'tenant_1');

    const result = await assertEngagementAccess('eng_1', ctx);

    expect(result).toBe(engagement);
  });
});
