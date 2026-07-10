import { and, eq } from 'drizzle-orm';
import type { z } from 'zod';

import { users } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { assertTenantOwnership } from '@/lib/auth/tenant';
import { getDb } from '@/lib/db';
import { logAuditEvent } from '@/lib/utils/audit';

import type { UpdateUserRoleSchema } from '../domain/schema';
import type { UserSummary } from '../domain/types';

export class UserNotFoundError extends Error {
  readonly code = 'NOT_FOUND';
  constructor(userId: string) {
    super(`User not found: ${userId}`);
    this.name = 'UserNotFoundError';
  }
}

export async function listUsers(ctx: AuthContext): Promise<UserSummary[]> {
  assertCan(ctx.role, 'manage', 'user');
  const db = getDb();
  const rows = await db.select().from(users).where(eq(users.tenantId, ctx.tenantId));
  return rows.map((row) => ({
    id: row.id,
    clerkUserId: row.clerkUserId,
    name: row.name,
    email: row.email,
    role: row.role,
    status: row.status,
    createdAt: row.createdAt,
  }));
}

export async function updateUserRole(input: z.infer<typeof UpdateUserRoleSchema>, ctx: AuthContext) {
  assertCan(ctx.role, 'update', 'user');
  const db = getDb();
  const user = await db.query.users.findFirst({ where: eq(users.id, input.userId) });
  if (!user) throw new UserNotFoundError(input.userId);
  assertTenantOwnership(user.tenantId, ctx, 'user', input.userId);

  const [updated] = await db
    .update(users)
    .set({ role: input.role, updatedAt: new Date() })
    .where(and(eq(users.id, input.userId), eq(users.tenantId, ctx.tenantId)))
    .returning();

  await logAuditEvent({
    action: 'USER_ROLE_CHANGED',
    entityType: 'user',
    entityId: input.userId,
    ctx,
    before: { role: user.role },
    after: { role: input.role },
  });

  return updated!;
}

export const userService = { listUsers, updateUserRole };
