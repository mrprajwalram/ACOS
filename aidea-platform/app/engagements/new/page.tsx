import Link from 'next/link';

import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { resolveAuthContext } from '@/lib/auth';
import { can } from '@/lib/auth/permissions';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { EngagementWizard } from '@/modules/engagement/ui/engagement-wizard';

export default async function NewEngagementPage() {
  const ctx = await resolveAuthContext();

  // CLIENT_ADMIN / CLIENT_STAKEHOLDER / VIEWER / REVIEWER are read-oriented roles.
  // Creating engagements requires CONSULTANT, ENGAGEMENT_MANAGER, or PLATFORM_ADMIN.
  if (!can(ctx.role, 'create', 'engagement') || !can(ctx.role, 'read', 'client')) {
    return (
      <div className="space-y-6">
        <PageHeader title="New Engagement" subtitle="Create a client and engagement to get started" />
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-6 space-y-3">
          <p className="font-medium">You do not have permission to create engagements.</p>
          <p className="text-sm text-muted-foreground">
            Your role is <span className="font-mono">{ctx.role}</span>. Use a Clerk org role of{' '}
            <span className="font-mono">org:consultant</span> or{' '}
            <span className="font-mono">org:engagement_manager</span>, then refresh.
          </p>
          <Button asChild variant="outline">
            <Link href="/engagements">Back to engagements</Link>
          </Button>
        </div>
      </div>
    );
  }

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
