import { engagements } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import {
  assertTenantOwnership,
  tenantScope,
} from '@/lib/auth/tenant';
import { getDb } from '@/lib/db';
import { and, eq, type SQL } from 'drizzle-orm';

export { assertTenantOwnership, tenantScope };

export async function assertEngagementAccess(
  engagementId: string,
  ctx: AuthContext,
): Promise<typeof engagements.$inferSelect> {
  assertCan(ctx.role, 'read', 'engagement');

  // tenantScope()'s declared parameter type is `SQL`, but every Drizzle table column is
  // a `PgColumn` — cast through `unknown` to satisfy the upstream (non-modifiable) signature.
  const engagement = await getDb().query.engagements.findFirst({
    where: and(
      eq(engagements.id, engagementId),
      tenantScope(ctx, engagements.tenantId as unknown as SQL),
    ),
  });

  if (!engagement) {
    throw new Error(`ENGAGEMENT_NOT_FOUND:${engagementId}`);
  }

  return engagement;
}
