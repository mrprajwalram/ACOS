import { auditLogs } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { assertTenantOwnership, tenantScope } from '@/lib/auth/tenant';
import { getDb } from '@/lib/db';
import { and, desc, eq, gte, lte, type SQL } from 'drizzle-orm';
import type { z } from 'zod';

import type { AuditLogFilterSchema } from '@/modules/admin-governance/domain/schema';

export async function getAuditLogs(
  tenantId: string,
  filter: z.infer<typeof AuditLogFilterSchema>,
  ctx: AuthContext,
) {
  assertCan(ctx.role, 'read', 'auditLog');
  assertTenantOwnership(tenantId, ctx, 'tenant', tenantId);

  // tenantScope()'s declared parameter type is `SQL`, but every Drizzle table column is
  // a `PgColumn` — cast through `unknown` to satisfy the upstream (non-modifiable) signature.
  const conditions: SQL[] = [tenantScope(ctx, auditLogs.tenantId as unknown as SQL)];
  if (filter.entityType) {
    conditions.push(eq(auditLogs.entityType, filter.entityType));
  }
  if (filter.entityId) {
    conditions.push(eq(auditLogs.entityId, filter.entityId));
  }
  if (filter.actorUserId) {
    conditions.push(eq(auditLogs.actorUserId, filter.actorUserId));
  }
  if (filter.from) {
    conditions.push(gte(auditLogs.createdAt, new Date(filter.from)));
  }
  if (filter.to) {
    conditions.push(lte(auditLogs.createdAt, new Date(filter.to)));
  }

  return getDb()
    .select()
    .from(auditLogs)
    .where(and(...conditions))
    .orderBy(desc(auditLogs.createdAt))
    .limit(filter.limit)
    .offset(filter.offset);
}
