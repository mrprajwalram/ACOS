import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthContext } from '@/lib/auth';

const auditMock = vi.fn();
vi.mock('@/lib/utils/audit', () => ({ logAuditEvent: (...args: unknown[]) => auditMock(...args) }));

const repoMock = {
  createClient: vi.fn(),
  listClients: vi.fn(),
  getClient: vi.fn(),
  createEngagement: vi.fn(),
  getEngagement: vi.fn(),
  listEngagements: vi.fn(),
  updateEngagement: vi.fn(),
  createStakeholders: vi.fn(),
  listStakeholders: vi.fn(),
};
vi.mock('@/modules/engagement/repository/engagement-repository', () => ({
  engagementRepository: repoMock,
}));

vi.mock('@/modules/engagement/service/getDashboardSummary', () => ({
  getDashboardSummary: vi.fn(),
}));

const { engagementService } = await import('@/modules/engagement/service/engagement-service');

function mockAuthContext(role: AuthContext['role']): AuthContext {
  return { userId: 'user_1', clerkUserId: 'clerk_1', tenantId: 'tenant_1', role, orgId: 'org_1' };
}

const validCreateInput = {
  clientId: 'client_1',
  name: 'Test Engagement',
  engagementType: 'FULL_ENGAGEMENT' as const,
  objectives: ['Improve maturity'],
  leadConsultantId: 'user_1',
};

describe('engagementService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('createEngagement rejects VIEWER role with FORBIDDEN', async () => {
    const ctx = mockAuthContext('VIEWER');
    await expect(engagementService.createEngagement(validCreateInput, ctx)).rejects.toThrow(/cannot create engagement/i);
    expect(repoMock.createEngagement).not.toHaveBeenCalled();
  });

  it('createEngagement writes an ENGAGEMENT_CREATED audit log on success', async () => {
    const ctx = mockAuthContext('CONSULTANT');
    repoMock.getClient.mockResolvedValue({ id: 'client_1', tenantId: 'tenant_1' });
    repoMock.createEngagement.mockResolvedValue({ id: 'eng_1', name: 'Test Engagement', clientId: 'client_1' });

    await engagementService.createEngagement(validCreateInput, ctx);

    expect(auditMock).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'ENGAGEMENT_CREATED', entityId: 'eng_1' }),
    );
  });

  it('transitionStatus rejects an invalid transition (DRAFT → APPROVED)', async () => {
    const ctx = mockAuthContext('CONSULTANT');
    repoMock.getEngagement.mockResolvedValue({ id: 'eng_1', tenantId: 'tenant_1', status: 'DRAFT' });

    await expect(engagementService.transitionStatus('eng_1', 'APPROVED', ctx)).rejects.toThrow('INVALID_TRANSITION');
    expect(repoMock.updateEngagement).not.toHaveBeenCalled();
  });

  it('transitionStatus allows a valid transition (DRAFT → ACTIVE)', async () => {
    const ctx = mockAuthContext('CONSULTANT');
    repoMock.getEngagement.mockResolvedValue({ id: 'eng_1', tenantId: 'tenant_1', status: 'DRAFT' });
    repoMock.updateEngagement.mockResolvedValue({ id: 'eng_1', status: 'ACTIVE' });

    const result = await engagementService.transitionStatus('eng_1', 'ACTIVE', ctx);

    expect(result).toEqual({ id: 'eng_1', status: 'ACTIVE' });
    expect(repoMock.updateEngagement).toHaveBeenCalledWith('eng_1', 'tenant_1', { status: 'ACTIVE' });
  });

  it('addStakeholders throws NOT_FOUND when the engagement belongs to a different tenant', async () => {
    const ctx = mockAuthContext('CONSULTANT');
    repoMock.getEngagement.mockResolvedValue(undefined);

    await expect(
      engagementService.addStakeholders(
        'eng_1',
        { stakeholders: [{ name: 'Jane', email: 'jane@acme.com', persona: 'CTO', assessmentRequired: true }] },
        ctx,
      ),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(repoMock.createStakeholders).not.toHaveBeenCalled();
  });

  it('addStakeholders logs STAKEHOLDER_ADDED when the engagement exists in tenant', async () => {
    const ctx = mockAuthContext('CONSULTANT');
    repoMock.getEngagement.mockResolvedValue({ id: 'eng_1', tenantId: 'tenant_1' });
    repoMock.createStakeholders.mockResolvedValue([{ id: 'stk_1' }]);

    await engagementService.addStakeholders(
      'eng_1',
      { stakeholders: [{ name: 'Jane', email: 'jane@acme.com', persona: 'CTO', assessmentRequired: true }] },
      ctx,
    );

    expect(auditMock).toHaveBeenCalledWith(expect.objectContaining({ action: 'STAKEHOLDER_ADDED' }));
  });
});
