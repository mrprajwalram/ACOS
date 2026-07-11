import { describe, expect, it } from 'vitest';
import { eq, type SQL } from 'drizzle-orm';

import { assertTenantOwnership, tenantScope, TenantAccessError } from '@/lib/auth/tenant';
import { assertCan, PermissionError } from '@/lib/auth/permissions';
import type { AuthContext } from '@/lib/auth';

function mockAuthContext(tenantId = 'tenant_1'): AuthContext {
  return {
    userId: 'user_1',
    clerkUserId: 'clerk_1',
    tenantId,
    role: 'CONSULTANT',
    orgId: 'org_1',
  };
}

describe('tenantScope', () => {
  it('produces the same SQL fragment as calling eq(column, ctx.tenantId) directly', () => {
    const col = { name: 'tenant_id' } as unknown as SQL;
    const ctx = mockAuthContext('abc');

    const scope = tenantScope(ctx, col);

    expect(scope).toEqual(eq(col, 'abc'));
  });

  it('scopes to whatever tenantId is present on the context', () => {
    const col = { name: 'tenant_id' } as unknown as SQL;
    const ctx = mockAuthContext('tenant_xyz');

    const scope = tenantScope(ctx, col);

    expect(scope).toEqual(eq(col, 'tenant_xyz'));
  });
});

describe('assertTenantOwnership', () => {
  it('does not throw when the entity tenantId matches the context tenantId', () => {
    const ctx = mockAuthContext('tenant_1');

    expect(() => assertTenantOwnership('tenant_1', ctx, 'engagement', 'eng_1')).not.toThrow();
  });

  it('throws TenantAccessError when the entity tenantId differs from the context tenantId', () => {
    const ctx = mockAuthContext('tenant_1');

    expect(() => assertTenantOwnership('tenant_2', ctx, 'engagement', 'eng_1')).toThrow(
      TenantAccessError,
    );
  });

  it('throws with code TENANT_ACCESS_DENIED and a message identifying the entity', () => {
    const ctx = mockAuthContext('tenant_1');

    try {
      assertTenantOwnership('tenant_2', ctx, 'engagement', 'eng_1');
      throw new Error('expected assertTenantOwnership to throw');
    } catch (err) {
      expect(err).toBeInstanceOf(TenantAccessError);
      const tenantErr = err as TenantAccessError;
      expect(tenantErr.code).toBe('TENANT_ACCESS_DENIED');
      expect(tenantErr.name).toBe('TenantAccessError');
      expect(tenantErr.message).toBe('Access denied to engagement:eng_1');
    }
  });
});

// assertCan/PermissionError are re-exercised here (unmocked) so that running the
// `lib/auth` test suite in isolation still covers the real permissions.ts module —
// with-auth.test.ts mocks '@/lib/auth/permissions' entirely and would otherwise be
// the only file under lib/auth/ touching it.
describe('assertCan (real permissions.ts, unmocked)', () => {
  it('does not throw when the role is permitted to perform the action', () => {
    expect(() => assertCan('CONSULTANT', 'create', 'engagement')).not.toThrow();
  });

  it('throws PermissionError with code FORBIDDEN when the role lacks permission', () => {
    try {
      assertCan('VIEWER', 'create', 'engagement');
      throw new Error('expected assertCan to throw');
    } catch (err) {
      expect(err).toBeInstanceOf(PermissionError);
      const permErr = err as PermissionError;
      expect(permErr.code).toBe('FORBIDDEN');
      expect(permErr.name).toBe('PermissionError');
      expect(permErr.message).toBe('Role VIEWER cannot create engagement');
    }
  });

  it('throws PermissionError when the resource has no entry at all for the role', () => {
    expect(() => assertCan('CLIENT_STAKEHOLDER', 'delete', 'tenant')).toThrow(PermissionError);
  });
});
