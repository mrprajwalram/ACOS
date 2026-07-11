import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthContext } from '@/lib/auth';

const resolveAuthContextMock = vi.fn();
vi.mock('@/lib/auth/index', () => ({
  resolveAuthContext: (...args: unknown[]) => resolveAuthContextMock(...args),
}));

const assertCanMock = vi.fn();
vi.mock('@/lib/auth/permissions', () => ({
  assertCan: (...args: unknown[]) => assertCanMock(...args),
}));

const { withAuth, checkApiAuth } = await import('@/lib/auth/with-auth');

class PermissionError extends Error {
  readonly code = 'FORBIDDEN';
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}

function mockAuthContext(): AuthContext {
  return {
    userId: 'user_1',
    clerkUserId: 'clerk_1',
    tenantId: 'tenant_1',
    role: 'CONSULTANT',
    orgId: 'org_1',
  };
}

describe('withAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('resolves auth context, asserts permission, then calls fn(input, ctx) and returns its result', async () => {
    const ctx = mockAuthContext();
    resolveAuthContextMock.mockResolvedValueOnce(ctx);
    assertCanMock.mockReturnValueOnce(undefined);
    const fn = vi.fn().mockResolvedValueOnce({ ok: true });

    const wrapped = withAuth('create', 'useCase', fn);
    const result = await wrapped({ title: 'test' });

    expect(resolveAuthContextMock).toHaveBeenCalledTimes(1);
    expect(assertCanMock).toHaveBeenCalledWith('CONSULTANT', 'create', 'useCase');
    expect(fn).toHaveBeenCalledWith({ title: 'test' }, ctx);
    expect(result).toEqual({ ok: true });
  });

  it('propagates a thrown PermissionError from assertCan and never calls fn', async () => {
    const ctx = mockAuthContext();
    resolveAuthContextMock.mockResolvedValueOnce(ctx);
    assertCanMock.mockImplementationOnce(() => {
      throw new PermissionError('Role CONSULTANT cannot delete tenant');
    });
    const fn = vi.fn();

    const wrapped = withAuth('delete', 'tenant', fn);

    await expect(wrapped({})).rejects.toThrow(PermissionError);
    expect(fn).not.toHaveBeenCalled();
  });

  it('propagates a thrown AuthError from resolveAuthContext and never calls assertCan or fn', async () => {
    resolveAuthContextMock.mockRejectedValueOnce(new Error('No active session'));
    const fn = vi.fn();

    const wrapped = withAuth('read', 'engagement', fn);

    await expect(wrapped({})).rejects.toThrow('No active session');
    expect(assertCanMock).not.toHaveBeenCalled();
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('checkApiAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls resolveAuthContext then assertCan and returns the resolved ctx', async () => {
    const ctx = mockAuthContext();
    resolveAuthContextMock.mockResolvedValueOnce(ctx);
    assertCanMock.mockReturnValueOnce(undefined);

    const result = await checkApiAuth('read', 'report');

    expect(resolveAuthContextMock).toHaveBeenCalledTimes(1);
    expect(assertCanMock).toHaveBeenCalledWith('CONSULTANT', 'read', 'report');
    expect(result).toEqual(ctx);
  });

  it('propagates a thrown PermissionError from assertCan', async () => {
    const ctx = mockAuthContext();
    resolveAuthContextMock.mockResolvedValueOnce(ctx);
    assertCanMock.mockImplementationOnce(() => {
      throw new PermissionError('Role CONSULTANT cannot manage tenant');
    });

    await expect(checkApiAuth('manage', 'tenant')).rejects.toThrow(PermissionError);
  });
});
