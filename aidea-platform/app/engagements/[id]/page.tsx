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
  const hasUseCases = dashboard.useCaseCount > 0;
  const hasScoredUseCases = dashboard.scoredUseCaseCount > 0;
  const hasRoadmapItems = dashboard.roadmapItemCount > 0;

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
      key: 'use-cases',
      title: 'Use Case Discovery',
      description: 'AI-generated use case portfolio for this engagement',
      href: `/engagements/${id}/use-cases`,
      enabled: hasMaturityScore,
      disabledReason: 'Calculate a maturity score first',
    },
    {
      key: 'hotspots',
      title: 'Hotspots & Whitespaces',
      description: 'Value leakage hotspots and growth whitespace map',
      href: `/engagements/${id}/hotspots`,
      enabled: hasUseCases,
      disabledReason: 'Discover use cases first',
    },
    {
      key: 'prioritization',
      title: 'Prioritization',
      description: 'Score and rank use cases into priority bands',
      href: `/engagements/${id}/prioritization`,
      enabled: hasUseCases,
      disabledReason: 'Discover use cases first',
    },
    {
      key: 'calculators',
      title: 'Calculators',
      description: 'Estimate investment, benefit, and payback for a use case',
      href: `/engagements/${id}/calculators`,
      enabled: hasScoredUseCases,
      disabledReason: 'Prioritize a use case first',
    },
    {
      key: 'risk',
      title: 'Risk of Inaction',
      description: 'Value-at-risk analysis if transformation is deferred',
      href: `/engagements/${id}/risk`,
      enabled: hasMaturityScore,
      disabledReason: 'Calculate a maturity score first',
    },
    {
      key: 'blueprint',
      title: 'Blueprint & Roadmap',
      description: 'Phased transformation roadmap and governance model',
      href: `/engagements/${id}/blueprint`,
      enabled: hasScoredUseCases,
      disabledReason: 'Prioritize a use case first',
    },
    {
      key: 'simulator',
      title: 'Simulator',
      description: 'Model maturity uplift scenarios from roadmap initiatives',
      href: `/engagements/${id}/simulator`,
      enabled: hasRoadmapItems,
      disabledReason: 'Generate and approve a blueprint first',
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
