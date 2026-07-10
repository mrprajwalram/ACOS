import { eq, type SQL } from 'drizzle-orm';
import type { AuthContext } from './index';

/**
 * Returns a WHERE clause fragment that scopes a query to the current tenant.
 * Every repository method MUST include this in its WHERE clause.
 */
export function tenantScope(ctx: AuthContext, tenantIdColumn: SQL): SQL {
  return eq(tenantIdColumn, ctx.tenantId);
}

/**
 * Asserts that a retrieved entity belongs to the current tenant.
 * Use when fetching by primary key to prevent IDOR.
 */
export function assertTenantOwnership(
  entityTenantId: string,
  ctx: AuthContext,
  entityType: string,
  entityId: string,
): void {
  if (entityTenantId !== ctx.tenantId) {
    throw new TenantAccessError(entityType, entityId);
  }
}

export class TenantAccessError extends Error {
  readonly code = 'TENANT_ACCESS_DENIED';
  constructor(entityType: string, entityId: string) {
    super(`Access denied to ${entityType}:${entityId}`);
    this.name = 'TenantAccessError';
  }
}
