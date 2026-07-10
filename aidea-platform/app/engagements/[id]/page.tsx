import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { assessmentRunService } from '@/modules/assessment/service/assessment-run-service';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { EngagementDetail, type ArtifactCardState } from '@/modules/engagement/ui/engagement-detail';
import { reportService } from '@/modules/reporting/service/report-service';

type PageProps = { params: Promise<{ id: string }> };

export default async function EngagementHubPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const [runs, dashboard] = await Promise.all([
    assessmentRunService.getAssessmentRunsForEngagement(id, ctx.tenantId),
    reportService.getDashboardData(id, ctx),
  ]);

  const hasScoredRun = runs.some((r) => r.status === 'SCORED');
  const hasMaturityScore = Boolean(dashboard.maturityScore);
  const hasApprovedArtifact = dashboard.approvedArtifactCount > 0;

  const cards: ArtifactCardState[] = [
    {
      key: 'stakeholders',
      title: 'Stakeholders',
      description: 'Manage the stakeholder map for this engagement',
      href: `/engagements/${id}/stakeholders`,
      enabled: true,
    },
    {
      key: 'assessments',
      title: 'Assessments',
      description: 'Launch and track maturity assessments',
      href: `/engagements/${id}/assessments`,
      enabled: true,
    },
    {
      key: 'maturity',
      title: 'Maturity Score',
      description: 'Product 4.0 maturity index and dimension breakdown',
      href: `/engagements/${id}/maturity`,
      enabled: hasScoredRun,
      disabledReason: 'Complete and score an assessment run first',
    },
    {
      key: 'frameworks',
      title: 'Frameworks',
      description: '2x2 strategic framework placements',
      href: `/engagements/${id}/frameworks`,
      enabled: hasMaturityScore,
      disabledReason: 'Calculate a maturity score first',
    },
    {
      key: 'reports',
      title: 'Reports',
      description: 'Assemble and export executive reports',
      href: `/engagements/${id}/reports`,
      enabled: hasApprovedArtifact,
      disabledReason: 'Approve at least one AI artifact first',
    },
  ];

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[{ label: 'Engagements', href: '/engagements' }, { label: engagement.name }]}
      />
      <EngagementDetail
        engagement={engagement}
        client={{ name: engagement.client?.name ?? 'Unknown', industry: engagement.client?.industry ?? 'OTHER' }}
        cards={cards}
      />
    </div>
  );
}
