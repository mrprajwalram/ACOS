import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { StakeholderMap } from '@/modules/engagement/ui/stakeholder-map';

type PageProps = { params: Promise<{ id: string }> };

export default async function StakeholdersPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const stakeholders = await engagementService.listStakeholders(id, ctx);

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[
          { label: 'Engagements', href: '/engagements' },
          { label: engagement.name, href: `/engagements/${id}` },
          { label: 'Stakeholders' },
        ]}
      />
      <PageHeader title="Stakeholders" subtitle="Manage the stakeholder map for this engagement" />
      <StakeholderMap stakeholders={stakeholders} />
    </div>
  );
}
