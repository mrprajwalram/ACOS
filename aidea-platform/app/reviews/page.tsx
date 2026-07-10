import { and, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { aiArtifacts, engagements } from '@/db/schema';
import { resolveAuthContext } from '@/lib/auth';
import { can } from '@/lib/auth/permissions';
import { getDb } from '@/lib/db';
import { PageHeader } from '@/components/layout/page-header';
import { reviewTaskService } from '@/modules/expert-audit/service/review-task-service';
import { ReviewInbox, type ReviewInboxItem } from '@/modules/expert-audit/ui/review-inbox';

export default async function ReviewsPage() {
  const ctx = await resolveAuthContext();
  if (!can(ctx.role, 'read', 'review')) redirect('/dashboard');

  const tasks = await reviewTaskService.getReviewQueue(ctx.userId, ctx.tenantId);

  const db = getDb();
  const items: ReviewInboxItem[] = await Promise.all(
    tasks.map(async (task) => {
      const [artifact, engagement] = await Promise.all([
        db.query.aiArtifacts.findFirst({ where: and(eq(aiArtifacts.id, task.artifactId), eq(aiArtifacts.tenantId, ctx.tenantId)) }),
        db.query.engagements.findFirst({ where: and(eq(engagements.id, task.engagementId), eq(engagements.tenantId, ctx.tenantId)) }),
      ]);
      return {
        taskId: task.id,
        artifactType: artifact?.artifactType ?? 'UNKNOWN',
        engagementName: engagement?.name ?? 'Unknown engagement',
        status: task.status,
        createdAt: task.createdAt.toISOString(),
      };
    }),
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Expert Audit Inbox" subtitle="Artifacts awaiting your review" />
      <ReviewInbox items={items} />
    </div>
  );
}
