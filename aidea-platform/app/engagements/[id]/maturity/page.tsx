import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { can } from '@/lib/auth/permissions';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/engagement/empty-state';
import { WorkflowProgress } from '@/components/engagement/workflow-progress';
import { assessmentRunService, getAssessmentRun } from '@/modules/assessment/service/assessment-run-service';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { getDimensionsByTemplateId } from '@/modules/knowledge-repository/service/content-service';
import type { MaturityScoreResult } from '@/modules/maturity-index/domain/types';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { personaDivergenceFromRow } from '@/modules/maturity-index/service/scoring-service';
import { DimensionScoreGrid } from '@/modules/maturity-index/ui/dimension-score-grid';
import { MaturityScoreCard } from '@/modules/maturity-index/ui/maturity-score-card';
import { CalculateMaturityButton } from './calculate-maturity-button';

type PageProps = { params: Promise<{ id: string }> };

export default async function MaturityPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const [scoreRow, allRuns] = await Promise.all([
    maturityRepository.getLatestMaturityScore(id, ctx.tenantId),
    assessmentRunService.getAssessmentRunsForEngagement(id, ctx.tenantId),
  ]);

  // A run that is SUBMITTED but not yet scored — show the trigger button.
  const submittedRun = !scoreRow
    ? allRuns.find((r) => r.status === 'SUBMITTED')
    : null;

  let result: MaturityScoreResult | null = null;
  if (scoreRow) {
    const assessmentRun = await getAssessmentRun(scoreRow.assessmentRunId, ctx.tenantId);
    const dimensions = await getDimensionsByTemplateId(assessmentRun.assessmentTemplateId);
    result = {
      overallScore: scoreRow.overallScore,
      maturityBand: scoreRow.maturityBand,
      dimensionScores: dimensions.map((dim) => ({
        dimensionId: dim.id,
        dimensionName: dim.name,
        dimensionWeight: dim.weight,
        rawScore: (scoreRow.dimensionScoresJson[dim.id] ?? 0) / 20,
        normalizedScore: scoreRow.dimensionScoresJson[dim.id] ?? 0,
      })),
      personaScores: scoreRow.personaScoresJson,
      confidenceScore: scoreRow.confidenceScore,
      personaDivergence: personaDivergenceFromRow(scoreRow.dimensionScoresJson, scoreRow.personaScoresJson),
      ...(scoreRow.benchmarkComparisonJson
        ? {
            benchmarkComparison: scoreRow.benchmarkComparisonJson as NonNullable<
              MaturityScoreResult['benchmarkComparison']
            >,
          }
        : {}),
      calculationVersion: scoreRow.calculationVersion,
    };
  }

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[
          { label: 'Engagements', href: '/engagements' },
          { label: engagement.name, href: `/engagements/${id}` },
          { label: 'Maturity' },
        ]}
      />
      <PageHeader title="Maturity Score" subtitle="Product 4.0 maturity index for this engagement" />
      <WorkflowProgress engagementId={id} />
      {result ? (
        <div className="space-y-6">
          <MaturityScoreCard result={result} />
          <DimensionScoreGrid dimensionScores={result.dimensionScores} personaDivergence={result.personaDivergence} />
        </div>
      ) : submittedRun && can(ctx.role, 'create', 'maturityScore') ? (
        <div className="rounded-lg border border-dashed p-10 text-center space-y-4">
          <p className="text-muted-foreground text-sm">
            Assessment submitted — ready to calculate the Product 4.0 maturity score.
          </p>
          <CalculateMaturityButton engagementId={id} assessmentRunId={submittedRun.id} />
        </div>
      ) : (
        <EmptyState message="Score not yet calculated — launch and score an assessment run first" />
      )}
    </div>
  );
}
