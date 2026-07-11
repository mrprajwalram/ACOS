import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/engagement/empty-state';
import { WorkflowProgress } from '@/components/engagement/workflow-progress';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { riskAssessmentService } from '@/modules/risk-of-inaction/service/risk-assessment-service';
import { RiskOfInactionView } from '@/modules/risk-of-inaction/ui/risk-of-inaction-view';
import { ValueAtRiskCard } from '@/modules/risk-of-inaction/ui/value-at-risk-card';

import { RunRiskAnalysisButton } from './run-risk-analysis-button';

type PageProps = { params: Promise<{ id: string }> };

export default async function RiskPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const maturityScore = await maturityRepository.getLatestMaturityScore(id, ctx.tenantId);
  const analysis = await riskAssessmentService.getLatestRiskAnalysis(id, ctx.tenantId);

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[
          { label: 'Engagements', href: '/engagements' },
          { label: engagement.name, href: `/engagements/${id}` },
          { label: 'Risk of Inaction' },
        ]}
      />
      <PageHeader
        title="Risk of Inaction"
        subtitle="Value-at-risk analysis if transformation is deferred"
        actions={maturityScore ? <RunRiskAnalysisButton engagementId={id} /> : undefined}
      />
      <WorkflowProgress engagementId={id} />

      {!maturityScore ? (
        <p className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
          Calculate a maturity score first to run a risk analysis.
        </p>
      ) : analysis ? (
        <div className="space-y-6">
          <ValueAtRiskCard result={analysis} />
          <RiskOfInactionView result={analysis} />
        </div>
      ) : (
        <EmptyState message="No risk analysis yet — run one to see value-at-risk and category breakdowns" />
      )}
    </div>
  );
}
