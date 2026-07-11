import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/engagement/empty-state';
import { blueprintRepository } from '@/modules/blueprint/repository/blueprint-repository';
import { roadmapItemRepository } from '@/modules/blueprint/repository/roadmap-item-repository';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { simulationService } from '@/modules/simulator/service/simulation-service';
import { SimulatorWorkbench } from '@/modules/simulator/ui/simulator-workbench';

type PageProps = { params: Promise<{ id: string }> };

export default async function SimulatorPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const [latestBlueprint, roadmapItems, scenarios] = await Promise.all([
    blueprintRepository.getLatestBlueprintForEngagement(id, ctx.tenantId),
    roadmapItemRepository.getRoadmapItemsForEngagement(id, ctx.tenantId),
    simulationService.listScenarios(id, ctx),
  ]);

  const blueprintApproved = latestBlueprint?.status === 'APPROVED';

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[
          { label: 'Engagements', href: '/engagements' },
          { label: engagement.name, href: `/engagements/${id}` },
          { label: 'Simulator' },
        ]}
      />
      <PageHeader title="Transformation Simulator" subtitle="Model maturity uplift scenarios from roadmap initiatives" />

      {!blueprintApproved ? (
        <EmptyState message="Generate and approve a blueprint first to populate roadmap initiatives" />
      ) : (
        <SimulatorWorkbench engagementId={id} roadmapItems={roadmapItems} scenarios={scenarios} />
      )}
    </div>
  );
}
