import { auth } from '@clerk/nextjs/server';
import { resolveAuthContext } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { MetricCard } from '@/components/engagement/metric-card';
import { EmptyState } from '@/components/engagement/empty-state';
import { EngagementSummaryGrid } from '@/components/engagement/engagement-summary-grid';
import { engagementService } from '@/modules/engagement/service/engagement-service';

export default async function DashboardPage() {
  // Only send truly unauthenticated users to sign-in.
  // Authenticated-but-unprovisioned users must NOT go to /sign-in
  // (Clerk would bounce them straight back → infinite loop).
  const { userId, orgId } = await auth();
  if (!userId) redirect('/sign-in');
  if (!orgId) redirect('/no-org');

  const ctx = await resolveAuthContext().catch(() => null);
  if (!ctx) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-8 text-center">
        <h1 className="text-xl font-semibold">Account setup incomplete</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your Clerk session is valid, but we could not provision your workspace.
          Check database connectivity and try refreshing.
        </p>
      </div>
    );
  }

  const { engagements, metrics } = await engagementService.getDashboardSummary(ctx);

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle="Your active engagements" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <MetricCard label="Active Engagements" value={metrics.active} />
        <MetricCard label="Pending Reviews" value={metrics.pendingReviews} alert={metrics.pendingReviews > 0} />
        <MetricCard label="Completed Assessments" value={metrics.completedAssessments} />
        <MetricCard label="Published Reports" value={metrics.publishedReports} />
      </div>
      {engagements.length === 0 ? (
        <EmptyState message="No engagements yet" action={{ label: 'Create Engagement', href: '/engagements/new' }} />
      ) : (
        <EngagementSummaryGrid engagements={engagements} />
      )}
    </div>
  );
}
