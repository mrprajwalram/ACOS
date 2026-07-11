import { beforeEach, describe, expect, it, vi } from 'vitest';

import { tenants, users } from '@/db/schema';

const authMock = vi.fn();
const currentUserMock = vi.fn();
vi.mock('@clerk/nextjs/server', () => ({
  auth: (...args: unknown[]) => authMock(...args),
  currentUser: (...args: unknown[]) => currentUserMock(...args),
  clerkClient: vi.fn(),
}));

const tenantsFindFirstMock = vi.fn();
const usersFindFirstMock = vi.fn();
const insertMock = vi.fn();
const updateMock = vi.fn();
vi.mock('@/db/index', () => ({
  getDb: () => ({
    query: {
      tenants: { findFirst: (...args: unknown[]) => tenantsFindFirstMock(...args) },
      users: { findFirst: (...args: unknown[]) => usersFindFirstMock(...args) },
    },
    insert: (...args: unknown[]) => insertMock(...args),
    update: (...args: unknown[]) => updateMock(...args),
  }),
}));

// `resolveAuthContext` checks `isDemoMode()`/`getDemoRole()` unconditionally — mock this
// module explicitly so these tests are hermetic regardless of the ambient `DEMO_MODE` env
// var (which is `true` in .env.local for the real demo feature) and never hit
// `next/headers`'s `cookies()`, which throws outside a real request context.
vi.mock('@/lib/auth/demo', () => ({ isDemoMode: () => false, getDemoRole: vi.fn() }));

const { resolveAuthContext, tryResolveAuthContext, resolveTenantId, AuthError } = await import(
  '@/lib/auth'
);

describe('lib/auth/index', () => {
  beforeEach(() => {
    vi.resetAllMocks();

    insertMock.mockImplementation(() => ({
      values: () => ({
        onConflictDoNothing: () => Promise.resolve(),
      }),
    }));
    updateMock.mockImplementation(() => ({
      set: () => ({
        where: () => Promise.resolve(),
      }),
    }));
  });

  describe('resolveAuthContext', () => {
    it('throws AuthError(UNAUTHENTICATED) when Clerk auth() returns no userId/orgId', async () => {
      authMock.mockResolvedValue({ userId: null, orgId: null, orgRole: null });

      await expect(resolveAuthContext()).rejects.toThrow(AuthError);
      await resolveAuthContext().catch((err) => {
        expect(err.code).toBe('UNAUTHENTICATED');
      });
    });

    it('auto-provisions a brand new tenant + user when neither DB row exists', async () => {
      authMock.mockResolvedValueOnce({
        userId: 'clerk_new',
        orgId: 'org_new',
        orgRole: 'org:consultant',
      });
      tenantsFindFirstMock.mockResolvedValueOnce(undefined); // no existing tenant
      usersFindFirstMock.mockResolvedValueOnce(undefined); // no existing user
      currentUserMock.mockResolvedValueOnce({
        emailAddresses: [{ id: 'email_1', emailAddress: 'jane@example.com' }],
        primaryEmailAddressId: 'email_1',
        firstName: 'Jane',
        lastName: 'Doe',
      });
      usersFindFirstMock.mockResolvedValueOnce({
        id: 'user_new',
        tenantId: 'org_new',
        role: 'CONSULTANT',
        clerkUserId: 'clerk_new',
      });

      const ctx = await resolveAuthContext();

      expect(ctx).toEqual({
        userId: 'user_new',
        clerkUserId: 'clerk_new',
        tenantId: 'org_new',
        role: 'CONSULTANT',
        orgId: 'org_new',
      });
      expect(insertMock).toHaveBeenCalledWith(tenants);
      expect(insertMock).toHaveBeenCalledWith(users);
    });

    it('skips the tenant insert when the tenant already exists but still provisions a new user', async () => {
      authMock.mockResolvedValueOnce({
        userId: 'clerk_new2',
        orgId: 'org_existing',
        orgRole: 'org:unknown_role',
      });
      tenantsFindFirstMock.mockResolvedValueOnce({
        id: 'org_existing',
        name: 'Existing Org',
        status: 'ACTIVE',
      });
      usersFindFirstMock.mockResolvedValueOnce(undefined); // no existing user
      currentUserMock.mockResolvedValueOnce({
        emailAddresses: [{ id: 'email_2', emailAddress: 'first@example.com' }],
        primaryEmailAddressId: 'does_not_match',
        firstName: null,
        lastName: null,
      });
      usersFindFirstMock.mockResolvedValueOnce({
        id: 'user_new2',
        tenantId: 'org_existing',
        role: 'VIEWER',
        clerkUserId: 'clerk_new2',
      });

      const ctx = await resolveAuthContext();

      expect(ctx.role).toBe('VIEWER'); // unmapped clerk role falls back to VIEWER
      expect(insertMock).not.toHaveBeenCalledWith(tenants);
      expect(insertMock).toHaveBeenCalledWith(users);
    });

    it('falls back to a generated email when Clerk user has no email addresses', async () => {
      authMock.mockResolvedValueOnce({
        userId: 'clerk_noemail',
        orgId: 'org_noemail',
        orgRole: undefined,
      });
      tenantsFindFirstMock.mockResolvedValueOnce(undefined);
      usersFindFirstMock.mockResolvedValueOnce(undefined);
      currentUserMock.mockResolvedValueOnce(null);
      usersFindFirstMock.mockResolvedValueOnce({
        id: 'user_noemail',
        tenantId: 'org_noemail',
        role: 'VIEWER',
        clerkUserId: 'clerk_noemail',
      });

      const ctx = await resolveAuthContext();

      expect(ctx.role).toBe('VIEWER'); // null orgRole maps to VIEWER
      expect(insertMock).toHaveBeenCalledWith(users);
    });

    it('throws AuthError(TENANT_ACCESS_DENIED) when the post-insert re-read cannot find the user (lost insert race)', async () => {
      authMock.mockResolvedValueOnce({
        userId: 'clerk_race',
        orgId: 'org_race',
        orgRole: 'org:consultant',
      });
      tenantsFindFirstMock.mockResolvedValueOnce({ id: 'org_race', name: 'Org', status: 'ACTIVE' });
      usersFindFirstMock.mockResolvedValueOnce(undefined);
      currentUserMock.mockResolvedValueOnce({
        emailAddresses: [],
        primaryEmailAddressId: null,
        firstName: null,
        lastName: null,
      });
      usersFindFirstMock.mockResolvedValueOnce(undefined); // re-read still finds nothing

      await expect(resolveAuthContext()).rejects.toMatchObject({
        code: 'TENANT_ACCESS_DENIED',
      });
    });

    it('does not call update when existing user role and tenant already match Clerk state', async () => {
      authMock.mockResolvedValueOnce({
        userId: 'clerk_nochange',
        orgId: 'org_nochange',
        orgRole: 'org:consultant',
      });
      tenantsFindFirstMock.mockResolvedValueOnce({ id: 'org_nochange', name: 'Org', status: 'ACTIVE' });
      usersFindFirstMock.mockResolvedValueOnce({
        id: 'user_nochange',
        tenantId: 'org_nochange',
        role: 'CONSULTANT',
        clerkUserId: 'clerk_nochange',
      });

      const ctx = await resolveAuthContext();

      expect(ctx).toEqual({
        userId: 'user_nochange',
        clerkUserId: 'clerk_nochange',
        tenantId: 'org_nochange',
        role: 'CONSULTANT',
        orgId: 'org_nochange',
      });
      expect(updateMock).not.toHaveBeenCalled();
    });

    it('syncs the role when the existing user role differs from the current Clerk org role', async () => {
      authMock.mockResolvedValueOnce({
        userId: 'clerk_rolechange',
        orgId: 'org_rolechange',
        orgRole: 'org:admin', // maps to CLIENT_ADMIN
      });
      tenantsFindFirstMock.mockResolvedValueOnce({
        id: 'org_rolechange',
        name: 'Org',
        status: 'ACTIVE',
      });
      usersFindFirstMock.mockResolvedValueOnce({
        id: 'user_rolechange',
        tenantId: 'org_rolechange',
        role: 'VIEWER',
        clerkUserId: 'clerk_rolechange',
      });

      const ctx = await resolveAuthContext();

      expect(ctx.role).toBe('CLIENT_ADMIN');
      expect(ctx.tenantId).toBe('org_rolechange');
      expect(updateMock).toHaveBeenCalledWith(users);
    });

    it('syncs the tenant when the existing user tenantId differs from the current Clerk org', async () => {
      authMock.mockResolvedValueOnce({
        userId: 'clerk_tenantchange',
        orgId: 'org_new_tenant',
        orgRole: 'org:consultant',
      });
      tenantsFindFirstMock.mockResolvedValueOnce({
        id: 'org_new_tenant',
        name: 'Org',
        status: 'ACTIVE',
      });
      usersFindFirstMock.mockResolvedValueOnce({
        id: 'user_tenantchange',
        tenantId: 'org_old_tenant',
        role: 'CONSULTANT',
        clerkUserId: 'clerk_tenantchange',
      });

      const ctx = await resolveAuthContext();

      expect(ctx.tenantId).toBe('org_new_tenant');
      expect(ctx.role).toBe('CONSULTANT');
      expect(updateMock).toHaveBeenCalledWith(users);
    });
  });

  describe('tryResolveAuthContext', () => {
    it('returns null when resolveAuthContext throws', async () => {
      authMock.mockResolvedValueOnce({ userId: null, orgId: null, orgRole: null });

      await expect(tryResolveAuthContext()).resolves.toBeNull();
    });

    it('returns the resolved context when resolveAuthContext succeeds', async () => {
      authMock.mockResolvedValueOnce({
        userId: 'clerk_ok',
        orgId: 'org_ok',
        orgRole: 'org:consultant',
      });
      tenantsFindFirstMock.mockResolvedValueOnce({ id: 'org_ok', name: 'Org', status: 'ACTIVE' });
      usersFindFirstMock.mockResolvedValueOnce({
        id: 'user_ok',
        tenantId: 'org_ok',
        role: 'CONSULTANT',
        clerkUserId: 'clerk_ok',
      });

      const ctx = await tryResolveAuthContext();

      expect(ctx).not.toBeNull();
      expect(ctx?.userId).toBe('user_ok');
    });
  });

  describe('resolveTenantId', () => {
    it('throws AuthError(TENANT_ACCESS_DENIED) when no tenant row is found for the orgId', async () => {
      tenantsFindFirstMock.mockResolvedValueOnce(undefined);

      await expect(resolveTenantId('org_missing')).rejects.toThrow(AuthError);
      tenantsFindFirstMock.mockResolvedValueOnce(undefined);
      await resolveTenantId('org_missing').catch((err) => {
        expect(err.code).toBe('TENANT_ACCESS_DENIED');
      });
    });

    it('returns the tenant id when a matching tenant row is found', async () => {
      tenantsFindFirstMock.mockResolvedValueOnce({ id: 'org_found', name: 'Org', status: 'ACTIVE' });

      await expect(resolveTenantId('org_found')).resolves.toBe('org_found');
    });
  });
});
