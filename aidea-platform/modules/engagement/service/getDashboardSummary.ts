import { and, count, eq, ne } from 'drizzle-orm';

import { assessmentRuns, reports, reviews } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { getDb } from '@/lib/db';

import { engagementRepository } from '../repository/engagement-repository';

export type DashboardMetrics = {
  active: number;
  pendingReviews: number;
  completedAssessments: number;
  publishedReports: number;
};

export type DashboardSummary = {
  engagements: Awaited<ReturnType<typeof engagementRepository.listEngagements>>;
  metrics: DashboardMetrics;
};

/**
 * Scoped entirely to `ctx.tenantId` — every count query below filters by tenant
 * before any other predicate, per the platform's non-negotiable tenant isolation rule.
 */
export async function getDashboardSummary(ctx: AuthContext): Promise<DashboardSummary> {
  assertCan(ctx.role, 'read', 'engagement');
  const db = getDb();

  const engagementList = await engagementRepository.listEngagements(ctx.tenantId);

  const active = engagementList.filter((e) => !['CLOSED', 'ARCHIVED', 'DRAFT'].includes(e.status)).length;

  const [{ value: pendingReviews } = { value: 0 }] = await db
    .select({ value: count() })
    .from(reviews)
    .where(and(eq(reviews.tenantId, ctx.tenantId), ne(reviews.status, 'APPROVED'), ne(reviews.status, 'REJECTED')));

  const [{ value: completedAssessments } = { value: 0 }] = await db
    .select({ value: count() })
    .from(assessmentRuns)
    .where(and(eq(assessmentRuns.tenantId, ctx.tenantId), eq(assessmentRuns.status, 'SCORED')));

  const [{ value: publishedReports } = { value: 0 }] = await db
    .select({ value: count() })
    .from(reports)
    .where(and(eq(reports.tenantId, ctx.tenantId), eq(reports.status, 'PUBLISHED')));

  return {
    engagements: engagementList,
    metrics: {
      active,
      pendingReviews: Number(pendingReviews),
      completedAssessments: Number(completedAssessments),
      publishedReports: Number(publishedReports),
    },
  };
}