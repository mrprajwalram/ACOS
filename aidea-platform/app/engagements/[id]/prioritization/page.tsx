import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/engagement/empty-state';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';
import { PriorityMatrix } from '@/modules/prioritization/ui/priority-matrix';
import { UseCasePortfolio } from '@/modules/prioritization/ui/use-case-portfolio';
import { useCaseScoreRepository } from '@/modules/prioritization/repository/prioritization-repository';
import { prioritizationService } from '@/modules/prioritization/service/prioritization-service';
import type { ScoredUseCase } from '@/modules/prioritization/domain/types';

import { GenerateNarrativeButton } from './generate-narrative-button';
import { ScoreUseCaseForm } from './score-use-case-form';

type PageProps = { params: Promise<{ id: string }> };

export default async function PrioritizationPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const [useCases, scores, narrative] = await Promise.all([
    useCaseRepository.getUseCasesForEngagement(id, ctx.tenantId),
    useCaseScoreRepository.listForEngagement(id, ctx.tenantId),
    prioritizationService.getLatestNarrative(id, ctx.tenantId),
  ]);

  const scoredUseCaseIds = new Set(scores.map((s) => s.useCaseId));
  const unscoredUseCases = useCases.filter((uc) => !scoredUseCaseIds.has(uc.id));

  const scoredUseCases: ScoredUseCase[] = scores.map((s) => ({
    useCaseId: s.useCaseId,
    title: s.title,
    weightedScore: s.weightedScore,
    priorityBand: s.priorityBand,
    rationale: '',
    scores: {
      businessValue: s.businessValue,
      revenueImpact: s.revenueImpact,
      costReduction: s.costReduction,
      marginImprovement: s.marginImprovement,
      customerImpact: s.customerImpact,
      strategicImportance: s.strategicImportance,
      dataReadiness: s.dataReadiness,
      techReadiness: s.techReadiness,
      executionComplexity: s.executionComplexity,
      risk: s.risk,
      timeToValue: s.timeToValue,
    },
  }));

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[
          { label: 'Engagements', href: '/engagements' },
          { label: engagement.name, href: `/engagements/${id}` },
          { label: 'Prioritization' },
        ]}
      />
      <PageHeader
        title="Prioritization"
        subtitle="Score use cases and view the priority portfolio"
        actions={scoredUseCases.length > 0 ? <GenerateNarrativeButton engagementId={id} /> : undefined}
      />

      {useCases.length === 0 ? (
        <EmptyState message="Discover use cases first, then score them here" />
      ) : (
        <div className="space-y-6">
          {unscoredUseCases.length > 0 ? (
            <div className="space-y-3">
              <h3 className="font-semibold">Score Use Cases</h3>
              <div className="space-y-3">
                {unscoredUseCases.map((uc) => (
                  <ScoreUseCaseForm key={uc.id} useCaseId={uc.id} title={uc.title} />
                ))}
              </div>
            </div>
          ) : null}

          {scoredUseCases.length > 0 ? (
            <div className="space-y-6">
              <PriorityMatrix scoredUseCases={scoredUseCases} />
              <UseCasePortfolio scoredUseCases={scoredUseCases} />
              {narrative ? (
                <div className="rounded-lg border bg-muted/30 p-4 text-sm">
                  <h3 className="mb-2 font-semibold">Portfolio Narrative</h3>
                  <p className="text-muted-foreground">{narrative}</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
