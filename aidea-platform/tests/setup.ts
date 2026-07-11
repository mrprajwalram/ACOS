import { vi, afterEach } from 'vitest';

import type { UserRole } from '@/lib/auth/permissions';
import type { AuthContext } from '@/lib/auth';

// Global mocks below cover only what's structurally identical across every test
// file today. @/lib/db and @/lib/ai are deliberately NOT mocked here — existing
// test files use several incompatible shapes for those two modules, and a local
// vi.mock() in a test file always overrides a module-level mock of the same path
// declared here, so per-file mocking for db/ai remains the pattern going forward.

vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn(() =>
    Promise.resolve({ userId: 'clerk_test_user', orgId: 'test_org_001', orgRole: 'org:consultant' }),
  ),
  currentUser: vi.fn(),
  clerkClient: vi.fn(),
}));

vi.mock('@/lib/workflow/inngest', () => ({
  inngest: {
    send: vi.fn().mockResolvedValue({ ids: ['evt_test_1'] }),
    createFunction: vi.fn(),
  },
}));

vi.mock('@/lib/utils/audit', () => ({
  logAuditEvent: vi.fn().mockResolvedValue(undefined),
}));

afterEach(() => {
  vi.clearAllMocks();
});

export function mockAuthContext(role: UserRole = 'CONSULTANT'): AuthContext {
  return {
    userId: 'user_test_001',
    clerkUserId: 'clerk_test_user',
    tenantId: 'tenant_test_001',
    role,
    orgId: 'test_org_001',
  };
}
