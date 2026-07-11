import { and, eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';

import { aiArtifacts } from '@/db/schema';
import { resolveAuthContext } from '@/lib/auth';
import { can } from '@/lib/auth/permissions';
import { getDb } from '@/lib/db';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/engagement/empty-state';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { reportService } from '@/modules/reporting/service/report-service';
import { ReportPreview } from '@/modules/reporting/ui/report-preview';

import { ApproveReportButton } from './approve-report-button';
import { GenerateReportButton } from './generate-report-button';

type PageProps = { params: Promise<{ id: string }> };

export default async function ReportsPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const dashboard = await reportService.getDashboardData(id, ctx);

  const db = getDb();
  const approvedArtifacts = await db
    .select({ id: aiArtifacts.id })
    .from(aiArtifacts)
    .where(and(eq(aiArtifacts.engagementId, id), eq(aiArtifacts.tenantId, ctx.tenantId), eq(aiArtifacts.status, 'APPROVED')));

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[
          { label: 'Engagements', href: '/engagements' },
          { label: engagement.name, href: `/engagements/${id}` },
          { label: 'Reports' },
        ]}
      />
      <PageHeader title="Reports" subtitle="Assemble and export executive reports" />
      {can(ctx.role, 'create', 'report') && (
        <GenerateReportButton engagementId={id} approvedArtifactIds={approvedArtifacts.map((a) => a.id)} />
      )}
      {dashboard.latestReport ? (
        <div className="space-y-4">
          {dashboard.latestReport.status === 'GENERATED' && can(ctx.role, 'approve', 'report') && (
            <ApproveReportButton engagementId={id} reportId={dashboard.latestReport.id} />
          )}
          <ReportPreview
            report={dashboard.latestReport}
            canPublish={dashboard.latestReport.status === 'APPROVED' && can(ctx.role, 'approve', 'report')}
          />
        </div>
      ) : (
        <EmptyState message="No reports generated yet for this engagement" />
      )}
    </div>
  );
}
