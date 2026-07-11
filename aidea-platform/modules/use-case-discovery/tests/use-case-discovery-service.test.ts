import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthContext } from '@/lib/auth';

const auditMock = vi.fn();
vi.mock('@/lib/utils/audit', () => ({ logAuditEvent: (...args: unknown[]) => auditMock(...args) }));

vi.mock('@/lib/ai/rate-limit', () => ({ checkAiRateLimit: vi.fn().mockResolvedValue(undefined) }));

const sendMock = vi.fn();
vi.mock('@/lib/workflow/inngest', () => ({ inngest: { send: (...args: unknown[]) => sendMock(...args) } }));

const repoMock = {
  saveUseCases: vi.fn(),
  getUseCasesForEngagement: vi.fn(),
  getUseCaseById: vi.fn(),
  getUseCasesWithPriorityBand: vi.fn(),
  updateUseCaseStatus: vi.fn(),
};
vi.mock('@/modules/use-case-discovery/repository/use-case-repository', () => ({
  useCaseRepository: repoMock,
}));

const { useCaseDiscoveryService } = await import('@/modules/use-case-discovery/service/use-case-discovery-service');

function mockAuthContext(role: AuthContext['role'] = 'CONSULTANT'): AuthContext {
  return { userId: 'user_1', clerkUserId: 'clerk_1', tenantId: 'tenant_1', role, orgId: 'org_1' };
}

describe('use-case-discovery-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('generateUseCases sends the use-case-portfolio.generate event with tenant/consultant context', async () => {
    sendMock.mockResolvedValue({ ids: ['run_1'] });
    const ctx = mockAuthContext('CONSULTANT');

    const result = await useCaseDiscoveryService.generateUseCases(
      'eng_1',
      ctx,
      { prioritizeGaps: true, useWorkshopNotes: true, maxUseCases: 15 },
    );

    expect(sendMock).toHaveBeenCalledWith({
      name: 'aidea/use-case-portfolio.generate',
      data: expect.objectContaining({ engagementId: 'eng_1', tenantId: 'tenant_1', triggeredBy: 'user_1' }),
    });
    expect(result).toEqual({ workflowRunId: 'run_1' });
  });

  it('generateUseCases requires CONSULTANT+ permission', async () => {
    const viewerCtx = mockAuthContext('VIEWER');
    await expect(
      useCaseDiscoveryService.generateUseCases('eng_1', viewerCtx, {
        prioritizeGaps: true,
        useWorkshopNotes: true,
        maxUseCases: 15,
      }),
    ).rejects.toThrow(/cannot create useCase/i);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('validateUseCase throws NOT_FOUND when the use case does not exist', async () => {
    repoMock.getUseCaseById.mockResolvedValue(undefined);
    const ctx = mockAuthContext('CONSULTANT');

    await expect(
      useCaseDiscoveryService.validateUseCase('uc_1', { status: 'VALIDATED' }, ctx),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(repoMock.updateUseCaseStatus).not.toHaveBeenCalled();
  });

  it('validateUseCase throws TENANT_ACCESS_DENIED on cross-tenant access', async () => {
    repoMock.getUseCaseById.mockResolvedValue({ id: 'uc_1', tenantId: 'other_tenant' });
    const ctx = mockAuthContext('CONSULTANT');

    await expect(
      useCaseDiscoveryService.validateUseCase('uc_1', { status: 'VALIDATED' }, ctx),
    ).rejects.toMatchObject({ code: 'TENANT_ACCESS_DENIED' });
  });

  it('validateUseCase updates status and logs USE_CASE_VALIDATED', async () => {
    repoMock.getUseCaseById.mockResolvedValue({ id: 'uc_1', tenantId: 'tenant_1' });
    repoMock.updateUseCaseStatus.mockResolvedValue({ id: 'uc_1', status: 'VALIDATED' });
    const ctx = mockAuthContext('CONSULTANT');

    const result = await useCaseDiscoveryService.validateUseCase('uc_1', { status: 'VALIDATED' }, ctx);

    expect(repoMock.updateUseCaseStatus).toHaveBeenCalledWith('uc_1', 'tenant_1', 'VALIDATED');
    expect(auditMock).toHaveBeenCalledWith(expect.objectContaining({ action: 'USE_CASE_VALIDATED' }));
    expect(result).toEqual({ id: 'uc_1', status: 'VALIDATED' });
  });
});
