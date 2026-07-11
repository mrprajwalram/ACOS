import { auth, currentUser } from '@clerk/nextjs/server';
import { getDb } from '@/db/index';
import { users, tenants, stakeholders } from '@/db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import type { UserRole } from './permissions';
import { isDemoMode, getDemoRole } from './demo';

export type AuthContext = {
  userId: string;
  clerkUserId: string;
  tenantId: string;
  role: UserRole;
  orgId: string;
};

const CLERK_ROLE_TO_DB: Record<string, UserRole> = {
  'org:platform_admin': 'PLATFORM_ADMIN',
  'org:admin': 'CLIENT_ADMIN',
  'org:consultant': 'CONSULTANT',
  'org:reviewer': 'REVIEWER',
  'org:engagement_manager': 'ENGAGEMENT_MANAGER',
  'org:client_admin': 'CLIENT_ADMIN',
  'org:client_stakeholder': 'CLIENT_STAKEHOLDER',
  'org:viewer': 'VIEWER',
  'org:member': 'VIEWER',
};

function mapClerkRole(clerkRole: string | null | undefined): UserRole {
  if (!clerkRole) return 'VIEWER';
  return CLERK_ROLE_TO_DB[clerkRole] ?? 'VIEWER';
}

/**
 * Ensures tenant + user rows exist for the current Clerk session.
 * Needed when webhooks have not run (local/dev) or membership was created after user.created.
 */
async function ensureProvisioned(
  clerkUserId: string,
  orgId: string,
  orgRole: string | null | undefined,
): Promise<{ id: string; tenantId: string; role: UserRole }> {
  const db = getDb();

  const existingTenant = await db.query.tenants.findFirst({
    where: eq(tenants.id, orgId),
  });

  if (!existingTenant) {
    await db
      .insert(tenants)
      .values({
        id: orgId,
        name: `Org ${orgId.slice(0, 8)}`,
        status: 'ACTIVE',
      })
      .onConflictDoNothing({ target: tenants.id });
  }

  const existingUser = await db.query.users.findFirst({
    where: eq(users.clerkUserId, clerkUserId),
  });

  if (existingUser) {
    const role = mapClerkRole(orgRole);
    const tenantChanged = existingUser.tenantId !== orgId;
    const roleChanged = existingUser.role !== role;

    // Keep DB role/tenant in sync with the active Clerk org membership.
    // Without this, a Clerk role change (e.g. org:admin → org:consultant) never
    // takes effect and the user stays stuck on the originally provisioned role.
    if (tenantChanged || roleChanged) {
      await db
        .update(users)
        .set({
          ...(tenantChanged ? { tenantId: orgId } : {}),
          ...(roleChanged ? { role } : {}),
          updatedAt: new Date(),
        })
        .where(eq(users.clerkUserId, clerkUserId));
      return { id: existingUser.id, tenantId: orgId, role };
    }

    return {
      id: existingUser.id,
      tenantId: existingUser.tenantId,
      role: existingUser.role as UserRole,
    };
  }

  const clerkUser = await currentUser();
  const email =
    clerkUser?.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId)
      ?.emailAddress ??
    clerkUser?.emailAddresses?.[0]?.emailAddress ??
    `${clerkUserId}@unknown.local`;
  const name =
    [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(' ').trim() ||
    email;

  const id = nanoid();
  const role = mapClerkRole(orgRole);

  await db
    .insert(users)
    .values({
      id,
      tenantId: orgId,
      clerkUserId,
      name,
      email,
      role,
    })
    .onConflictDoNothing({ target: users.clerkUserId });

  // Re-read in case a concurrent request won the insert race.
  const provisioned = await db.query.users.findFirst({
    where: eq(users.clerkUserId, clerkUserId),
  });

  if (!provisioned) {
    throw new AuthError('TENANT_ACCESS_DENIED', 'Failed to provision user');
  }

  // Link this brand-new user back to any stakeholder record awaiting them —
  // stakeholders are invited by email before they have a Clerk account.
  await db
    .update(stakeholders)
    .set({ userId: provisioned.id, status: 'ACTIVE' })
    .where(
      and(
        eq(stakeholders.tenantId, orgId),
        eq(stakeholders.email, email),
        isNull(stakeholders.userId),
      ),
    );

  return {
    id: provisioned.id,
    tenantId: provisioned.tenantId,
    role: provisioned.role as UserRole,
  };
}

/**
 * Resolves the authenticated user from Clerk + DB.
 * Throws UNAUTHENTICATED if no session exists.
 * Auto-provisions tenant/user when Clerk session is valid but DB rows are missing.
 */
export async function resolveAuthContext(): Promise<AuthContext> {
  const { userId: clerkUserId, orgId, orgRole } = await auth();

  if (!clerkUserId || !orgId) {
    throw new AuthError('UNAUTHENTICATED', 'No active session');
  }

  const provisioned = await ensureProvisioned(clerkUserId, orgId, orgRole);

  // In demo mode, allow the demo role cookie to override the DB role so the
  // presenter can switch personas live without changing Clerk membership.
  const demoRole = isDemoMode() ? await getDemoRole() : null;

  return {
    userId: provisioned.id,
    clerkUserId,
    tenantId: provisioned.tenantId,
    role: demoRole ?? provisioned.role,
    orgId,
  };
}

/**
 * Returns null instead of throwing — caller decides response shape.
 */
export async function tryResolveAuthContext(): Promise<AuthContext | null> {
  try {
    return await resolveAuthContext();
  } catch {
    return null;
  }
}

/**
 * Resolves tenantId from the DB mapping of Clerk orgId.
 */
export async function resolveTenantId(orgId: string): Promise<string> {
  const db = getDb();
  const tenant = await db.query.tenants.findFirst({
    where: eq(tenants.id, orgId),
  });
  if (!tenant) throw new AuthError('TENANT_ACCESS_DENIED', `Tenant not found: ${orgId}`);
  return tenant.id;
}

export class AuthError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}
