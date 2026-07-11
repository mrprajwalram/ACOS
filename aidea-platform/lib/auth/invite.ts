import { clerkClient } from '@clerk/nextjs/server';
import type { UserRole } from './permissions';

const DB_ROLE_TO_CLERK: Record<UserRole, string> = {
  PLATFORM_ADMIN: 'org:platform_admin',
  CLIENT_ADMIN: 'org:client_admin',
  CONSULTANT: 'org:consultant',
  REVIEWER: 'org:reviewer',
  ENGAGEMENT_MANAGER: 'org:engagement_manager',
  CLIENT_STAKEHOLDER: 'org:client_stakeholder',
  VIEWER: 'org:viewer',
};

/**
 * Sends a real Clerk organization invitation — Clerk delivers the email itself,
 * no separate email provider is involved. Acceptance is linked back to app data
 * by ensureProvisioned's email-match lookup (lib/auth/index.ts), not by this call.
 */
export async function inviteOrgMember(
  tenantId: string,
  email: string,
  role: UserRole,
  inviterUserId: string,
): Promise<void> {
  const client = await clerkClient();
  await client.organizations.createOrganizationInvitation({
    organizationId: tenantId,
    emailAddress: email,
    role: DB_ROLE_TO_CLERK[role],
    inviterUserId,
  });
}
