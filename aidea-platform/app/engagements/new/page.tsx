import { PageHeader } from '@/components/layout/page-header';
import { resolveAuthContext } from '@/lib/auth';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { EngagementWizard } from '@/modules/engagement/ui/engagement-wizard';

export default async function NewEngagementPage() {
  const ctx = await resolveAuthContext();
  const clients = await engagementService.listClients(ctx);

  return (
    <div className="space-y-6">
      <PageHeader title="New Engagement" subtitle="Create a client and engagement to get started" />
      <EngagementWizard
        clients={clients.map((c) => ({ id: c.id, name: c.name, industry: c.industry }))}
        currentUserId={ctx.userId}
      />
    </div>
  );
}
