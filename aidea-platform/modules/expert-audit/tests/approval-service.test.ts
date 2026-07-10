import { beforeEach, describe, expect, it, vi } from 'vitest';

const findFirstMock = vi.fn();
vi.mock('@/lib/db', () => ({
  getDb: () => ({ query: { aiArtifacts: { findFirst: findFirstMock } } }),
}));

const { assertArtifactApproved, isArtifactApproved } = await import(
  '@/modules/expert-audit/service/approval-service'
);

describe('approval-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('assertArtifactApproved resolves silently when the artifact status is APPROVED', async () => {
    findFirstMock.mockResolvedValue({ id: 'artifact_1', tenantId: 'tenant_1', status: 'APPROVED' });
    await expect(assertArtifactApproved('artifact_1', 'tenant_1')).resolves.toBeUndefined();
  });

  it('assertArtifactApproved throws APPROVAL_REQUIRED when the artifact status is PENDING_REVIEW', async () => {
    findFirstMock.mockResolvedValue({ id: 'artifact_1', tenantId: 'tenant_1', status: 'PENDING_REVIEW' });
    await expect(assertArtifactApproved('artifact_1', 'tenant_1')).rejects.toThrow('APPROVAL_REQUIRED');
  });

  it('assertArtifactApproved throws APPROVAL_REQUIRED when the artifact does not exist (tenant-scoped lookup)', async () => {
    findFirstMock.mockResolvedValue(undefined);
    await expect(assertArtifactApproved('missing_artifact', 'tenant_1')).rejects.toThrow('APPROVAL_REQUIRED');
  });

  it('isArtifactApproved returns false for a rejected artifact', async () => {
    findFirstMock.mockResolvedValue({ id: 'artifact_1', tenantId: 'tenant_1', status: 'REJECTED' });
    await expect(isArtifactApproved('artifact_1', 'tenant_1')).resolves.toBe(false);
  });
});
