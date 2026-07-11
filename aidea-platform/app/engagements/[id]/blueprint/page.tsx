import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/engagement/empty-state';
import { WorkflowProgress } from '@/components/engagement/workflow-progress';
import { blueprintRepository } from '@/modules/blueprint/repository/blueprint-repository';
import { budgetEstimationService } from '@/modules/blueprint/service/budget-estimation-service';
import { roadmapService } from '@/modules/blueprint/service/roadmap-service';
import { BlueprintEditor } from '@/modules/blueprint/ui/blueprint-editor';
import { BudgetRoadmap } from '@/modules/blueprint/ui/budget-roadmap';
import { RoadmapTimeline } from '@/modules/blueprint/ui/roadmap-timeline';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';

import { GenerateBlueprintForm } from './generate-blueprint-form';

type PageProps = { params: Promise<{ id: string }> };

export default async function BlueprintPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const [blueprintRow, roadmapItems, useCases] = await Promise.all([
    blueprintRepository.getLatestBlueprintForEngagement(id, ctx.tenantId),
    roadmapService.getRoadmapForEngagement(id, ctx.tenantId),
    useCaseRepository.getUseCasesForEngagement(id, ctx.tenantId),
  ]);

  const budget = budgetEstimationService.aggregateBlueprintBudget(roadmapItems);

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[
          { label: 'Engagements', href: '/engagements' },
          { label: engagement.name, href: `/engagements/${id}` },
          { label: 'Blueprint' },
        ]}
      />
      <PageHeader title="Blueprint & Roadmap" subtitle="Phased transformation roadmap and governance model" />
      <WorkflowProgress engagementId={id} />

      <GenerateBlueprintForm engagementId={id} useCases={useCases.map((uc) => ({ id: uc.id, title: uc.title }))} />

      {blueprintRow ? (
        <div className="space-y-6">
          <BlueprintEditor
            blueprint={{
              id: blueprintRow.id,
              engagementId: blueprintRow.engagementId,
              tenantId: blueprintRow.tenantId,
              title: blueprintRow.title,
              executiveSummary: blueprintRow.executiveSummary,
              roadmapJson: blueprintRow.roadmapJson,
              budgetJson: blueprintRow.budgetJson,
              governanceJson: blueprintRow.governanceJson,
              kpisJson: blueprintRow.kpisJson,
              recommendedEnablersJson: blueprintRow.recommendedEnablersJson,
              status: blueprintRow.status,
              version: blueprintRow.version,
              createdAt: blueprintRow.createdAt,
              updatedAt: blueprintRow.updatedAt,
            }}
          />
          <RoadmapTimeline items={roadmapItems} />
          <BudgetRoadmap budget={budget} />
        </div>
      ) : (
        <EmptyState message="No blueprint generated yet — select use cases above and generate one" />
      )}
    </div>
  );
}
