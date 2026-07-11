import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { WorkflowProgress } from '@/components/engagement/workflow-progress';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { valueChainService } from '@/modules/use-case-discovery/service/value-chain-service';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';
import { ValueChainMap } from '@/modules/use-case-discovery/ui/value-chain-map';
import { UseCaseList } from '@/modules/use-case-discovery/ui/use-case-list';
import { WorkshopNotesForm } from '@/modules/workshop-input/ui/workshop-notes-form';

import { GenerateUseCasesButton } from './generate-use-cases-button';

type PageProps = { params: Promise<{ id: string }> };

export default async function UseCasesPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const maturityScore = await maturityRepository.getLatestMaturityScore(id, ctx.tenantId);

  const [valueChainMap, useCases] = await Promise.all([
    maturityScore ? valueChainService.getValueChainForEngagement(engagement.client?.industry ?? 'OTHER', engagement.client?.companySize) : null,
    useCaseRepository.getUseCasesForEngagement(id, ctx.tenantId),
  ]);

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[
          { label: 'Engagements', href: '/engagements' },
          { label: engagement.name, href: `/engagements/${id}` },
          { label: 'Use Cases' },
        ]}
      />
      <PageHeader
        title="Use Case Discovery"
        subtitle="AI-generated use case portfolio for this engagement"
        actions={maturityScore ? <GenerateUseCasesButton engagementId={id} /> : undefined}
      />
      <WorkflowProgress engagementId={id} />
      {maturityScore ? (
        <div className="space-y-6">
          {valueChainMap ? <ValueChainMap stages={valueChainMap.stages} /> : null}
          <WorkshopNotesForm engagementId={id} />
          <UseCaseList useCases={useCases} />
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
          Calculate a maturity score first to discover use cases.
        </p>
      )}
    </div>
  );
}
