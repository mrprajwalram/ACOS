import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthContext } from '@/lib/auth';

function mockAuthContext(role: AuthContext['role']): AuthContext {
  return { userId: 'user_1', clerkUserId: 'clerk_1', tenantId: 'tenant_1', role, orgId: 'org_1' };
}

const auditMock = vi.fn();
vi.mock('@/lib/utils/audit', () => ({ logAuditEvent: (...args: unknown[]) => auditMock(...args) }));

const engagementRepoMock = {
  getEngagement: vi.fn(),
  listStakeholders: vi.fn(),
  getStakeholder: vi.fn(),
  updateStakeholderStatus: vi.fn(),
};
vi.mock('@/modules/engagement/repository/engagement-repository', () => ({
  engagementRepository: engagementRepoMock,
}));

vi.mock('@/modules/knowledge-repository/service/content-service', () => ({
  getDimensionsByTemplateId: vi.fn().mockResolvedValue([]),
}));

function insertResult(rows: unknown[]) {
  const promise = Promise.resolve(rows);
  (promise as unknown as { returning: () => Promise<unknown[]> }).returning = () => Promise.resolve(rows);
  return promise;
}

const dbMock = {
  insert: vi.fn(),
  update: vi.fn(),
  select: vi.fn(),
  query: {
    assessmentRuns: { findFirst: vi.fn() },
  },
};

vi.mock('@/lib/db', () => ({ getDb: () => dbMock }));

const { launchAssessmentRun, getCompletionStatus } = await import(
  '@/modules/assessment/service/assessment-run-service'
);

describe('assessment-run-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('launchAssessmentRun creates a run with CREATED status', async () => {
    engagementRepoMock.getEngagement.mockResolvedValue({ id: 'eng_1', tenantId: 'tenant_1' });
    dbMock.insert.mockReturnValue({
      values: vi.fn().mockReturnValue(
        insertResult([
          {
            id: 'run_1',
            engagementId: 'eng_1',
            tenantId: 'tenant_1',
            assessmentTemplateId: 'template_product40_v1',
            status: 'CREATED',
          },
        ]),
      ),
    });

    const ctx = mockAuthContext('CONSULTANT');
    const run = await launchAssessmentRun(
      'eng_1',
      { assessmentTemplateId: 'template_product40_v1', stakeholderIds: ['stk_1', 'stk_2'] },
      ctx,
    );

    expect(run.status).toBe('CREATED');
    expect(auditMock).toHaveBeenCalledWith(expect.objectContaining({ action: 'ASSESSMENT_LAUNCHED' }));
  });

  it('launchAssessmentRun rejects a role without assessmentRun:create permission', async () => {
    const ctx = mockAuthContext('VIEWER');
    await expect(
      launchAssessmentRun('eng_1', { assessmentTemplateId: 'template_product40_v1', stakeholderIds: ['stk_1'] }, ctx),
    ).rejects.toThrow(/cannot create assessmentRun/i);
    expect(dbMock.insert).not.toHaveBeenCalled();
  });

  it('getCompletionStatus calculates a 0.6 completion rate for 3 of 5 submitted stakeholders', async () => {
    dbMock.query.assessmentRuns.findFirst.mockResolvedValue({
      id: 'run_1',
      engagementId: 'eng_1',
      tenantId: 'tenant_1',
    });
    engagementRepoMock.listStakeholders.mockResolvedValue([
      { id: 's1', persona: 'CTO', assessmentRequired: true },
      { id: 's2', persona: 'CFO', assessmentRequired: true },
      { id: 's3', persona: 'CIO', assessmentRequired: true },
      { id: 's4', persona: 'CPO', assessmentRequired: true },
      { id: 's5', persona: 'COO', assessmentRequired: true },
    ]);
    dbMock.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([{ stakeholderId: 's1' }, { stakeholderId: 's2' }, { stakeholderId: 's3' }]),
      }),
    });

    const status = await getCompletionStatus('run_1', 'tenant_1');

    expect(status.totalStakeholders).toBe(5);
    expect(status.submittedCount).toBe(3);
    expect(status.completionRate).toBe(0.6);
  });

  it('getCompletionStatus returns rate 0 when the run has no required stakeholders', async () => {
    dbMock.query.assessmentRuns.findFirst.mockResolvedValue({
      id: 'run_2',
      engagementId: 'eng_2',
      tenantId: 'tenant_1',
    });
    engagementRepoMock.listStakeholders.mockResolvedValue([]);
    dbMock.select.mockReturnValue({
      from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }),
    });

    const status = await getCompletionStatus('run_2', 'tenant_1');
    expect(status.completionRate).toBe(0);
  });
});
