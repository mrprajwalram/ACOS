import Link from 'next/link';

import { resolveAuthContext } from '@/lib/auth';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { EngagementList } from '@/modules/engagement/ui/engagement-list';

export default async function EngagementsPage() {
  const ctx = await resolveAuthContext();
  const engagements = await engagementService.listEngagements(ctx);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Engagements"
        subtitle="All engagements for your organization"
        actions={
          <Button asChild>
            <Link href="/engagements/new">New Engagement</Link>
          </Button>
        }
      />
      <EngagementList engagements={engagements} />
    </div>
  );
}
