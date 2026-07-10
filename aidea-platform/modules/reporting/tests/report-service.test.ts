import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthContext } from '@/lib/auth';

const auditMock = vi.fn();
vi.mock('@/lib/utils/audit', () => ({ logAuditEvent: (...args: unknown[]) => auditMock(...args) }));

const findFirstMock = vi.fn();
const selectWhereMock = vi.fn();
vi.mock('@/lib/db', () => ({
  getDb: () => ({
    query: { aiArtifacts: { findFirst: findFirstMock } },
    select: () => ({ from: () => ({ where: selectWhereMock }) }),
  }),
}));

const getEngagementMock = vi.fn();
vi.mock('@/modules/engagement/repository/engagement-repository', () => ({
  engagementRepository: { getEngagement: getEngagementMock },
}));

const runReportAgentMock = vi.fn();
vi.mock('@/lib/agents/report/run', () => ({ runReportAgent: (...args: unknown[]) => runReportAgentMock(...args) }));

const saveReportMock = vi.fn();
const updateReportExportUrlMock = vi.fn();
const updateReportStatusMock = vi.fn();
const getReportByIdMock = vi.fn();
vi.mock('@/modules/reporting/repository/report-repository', () => ({
  reportRepository: {
    saveReport: (...args: unknown[]) => saveReportMock(...args),
    getReportById: (...args: unknown[]) => getReportByIdMock(...args),
    getLatestReportForEngagement: vi.fn(),
    updateReportExportUrl: (...args: unknown[]) => updateReportExportUrlMock(...args),
    updateReportStatus: (...args: unknown[]) => updateReportStatusMock(...args),
  },
}));

const putMock = vi.fn();
vi.mock('@vercel/blob', () => ({ put: (...args: unknown[]) => putMock(...args) }));

const { generateReport, approveReport } = await import('@/modules/reporting/service/report-service');
const { exportReportHtml } = await import('@/modules/reporting/service/export-service');

function mockAuthContext(role: AuthContext['role'] = 'CONSULTANT'): AuthContext {
  return { userId: 'user_1', clerkUserId: 'clerk_1', tenantId: 'tenant_1', role, orgId: 'org_1' };
}

describe('report-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getEngagementMock.mockResolvedValue({
      id: 'eng_1',
      tenantId: 'tenant_1',
      name: 'Acme Transformation',
      client: { name: 'Acme Corp', industry: 'SAAS' },
    });
  });

  it('generateReport throws ARTIFACT_NOT_APPROVED for unapproved artifacts', async () => {
    selectWhereMock.mockResolvedValue([
      { id: 'artifact_1', tenantId: 'tenant_1', artifactType: 'MATURITY_INTERPRETATION', outputJson: {}, status: 'GENERATED' },
    ]);
    findFirstMock.mockResolvedValue({ id: 'artifact_1', tenantId: 'tenant_1', status: 'GENERATED' });

    await expect(
      generateReport('eng_1', 'MATURITY', ['artifact_1'], mockAuthContext()),
    ).rejects.toThrow('ARTIFACT_NOT_APPROVED');
    expect(saveReportMock).not.toHaveBeenCalled();
  });

  it('generateReport logs REPORT_GENERATED on success', async () => {
    selectWhereMock.mockResolvedValue([
      { id: 'artifact_1', tenantId: 'tenant_1', artifactType: 'MATURITY_INTERPRETATION', outputJson: {}, narrativeMarkdown: null, status: 'APPROVED' },
    ]);
    findFirstMock.mockResolvedValue({ id: 'artifact_1', tenantId: 'tenant_1', status: 'APPROVED' });
    runReportAgentMock.mockResolvedValue({
      output: {
        executive_summary: 'x'.repeat(210),
        section_narratives: [
          { section: 'Maturity', content: 'y'.repeat(60) },
          { section: 'Next Steps', content: 'z'.repeat(60) },
        ],
        boardroom_talking_points: ['a', 'b', 'c'],
        appendix_notes: [],
        assumptions: [],
      },
      artifactId: 'artifact_report_1',
    });
    saveReportMock.mockResolvedValue({
      id: 'report_1',
      engagementId: 'eng_1',
      reportType: 'MATURITY',
      title: 'Acme Transformation — MATURITY Report',
      sectionsJson: [],
      exportUrl: null,
      status: 'GENERATED',
      version: '1',
      generatedAt: new Date(),
    });

    await generateReport('eng_1', 'MATURITY', ['artifact_1'], mockAuthContext());

    expect(auditMock).toHaveBeenCalledWith(expect.objectContaining({ action: 'REPORT_GENERATED' }));
  });

  it('exportReportHtml rejects a report that has not been approved', async () => {
    getReportByIdMock.mockResolvedValue({
      id: 'report_1',
      engagementId: 'eng_1',
      tenantId: 'tenant_1',
      reportType: 'MATURITY',
      title: 'Acme Transformation — MATURITY Report',
      sectionsJson: [{ id: 's1', title: 'Summary', content: 'Hello **world**', order: 0 }],
      exportUrl: null,
      status: 'GENERATED',
      version: '1',
      generatedAt: new Date(),
    });

    await expect(exportReportHtml('report_1', mockAuthContext('REVIEWER'))).rejects.toThrow(
      'ARTIFACT_NOT_APPROVED',
    );
    expect(putMock).not.toHaveBeenCalled();
  });

  it('exportReportHtml uploads to blob and returns a URL, logging REPORT_EXPORTED', async () => {
    getReportByIdMock.mockResolvedValue({
      id: 'report_1',
      engagementId: 'eng_1',
      tenantId: 'tenant_1',
      reportType: 'MATURITY',
      title: 'Acme Transformation — MATURITY Report',
      sectionsJson: [{ id: 's1', title: 'Summary', content: 'Hello **world**', order: 0 }],
      exportUrl: null,
      status: 'APPROVED',
      version: '1',
      generatedAt: new Date(),
    });
    putMock.mockResolvedValue({ url: 'https://example-blob.vercel-storage.com/reports/report_1.html' });

    const { url } = await exportReportHtml('report_1', mockAuthContext('REVIEWER'));

    expect(url).toMatch(/vercel-storage\.com/);
    expect(updateReportStatusMock).toHaveBeenCalledWith('report_1', 'tenant_1', 'PUBLISHED');
    expect(auditMock).toHaveBeenCalledWith(expect.objectContaining({ action: 'REPORT_EXPORTED' }));
  });

  it('approveReport sets status to APPROVED and logs ARTIFACT_APPROVED', async () => {
    getReportByIdMock.mockResolvedValue({
      id: 'report_1',
      engagementId: 'eng_1',
      tenantId: 'tenant_1',
      reportType: 'MATURITY',
      title: 'Acme Transformation — MATURITY Report',
      sectionsJson: [],
      exportUrl: null,
      status: 'GENERATED',
      version: '1',
      generatedAt: new Date(),
    });
    updateReportStatusMock.mockResolvedValue({
      id: 'report_1',
      engagementId: 'eng_1',
      reportType: 'MATURITY',
      title: 'Acme Transformation — MATURITY Report',
      sectionsJson: [],
      exportUrl: null,
      status: 'APPROVED',
      version: '1',
      generatedAt: new Date(),
    });

    const result = await approveReport('report_1', mockAuthContext('REVIEWER'));

    expect(result.status).toBe('APPROVED');
    expect(updateReportStatusMock).toHaveBeenCalledWith('report_1', 'tenant_1', 'APPROVED');
    expect(auditMock).toHaveBeenCalledWith(expect.objectContaining({ action: 'ARTIFACT_APPROVED' }));
  });
});
