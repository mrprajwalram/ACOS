import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { nanoid } from 'nanoid';
import { getDb } from '@/db/index';
import { users, tenants } from '@/db/schema';
import { eq } from 'drizzle-orm';
import type { UserRole } from '@/lib/auth/permissions';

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

function mapClerkRole(clerkRole: string): UserRole {
  return CLERK_ROLE_TO_DB[clerkRole] ?? 'VIEWER';
}

async function ensureTenant(orgId: string, name: string) {
  const db = getDb();
  const existing = await db.query.tenants.findFirst({ where: eq(tenants.id, orgId) });
  if (!existing) {
    await db.insert(tenants).values({ id: orgId, name, status: 'ACTIVE' });
  }
}

async function upsertUser(params: {
  clerkUserId: string;
  tenantId: string;
  name: string;
  email: string;
  role: UserRole;
}) {
  const db = getDb();
  const existing = await db.query.users.findFirst({
    where: eq(users.clerkUserId, params.clerkUserId),
  });

  if (existing) {
    await db
      .update(users)
      .set({
        name: params.name,
        email: params.email,
        role: params.role,
        tenantId: params.tenantId,
        updatedAt: new Date(),
      })
      .where(eq(users.clerkUserId, params.clerkUserId));
  } else {
    await db.insert(users).values({
      id: nanoid(),
      tenantId: params.tenantId,
      clerkUserId: params.clerkUserId,
      name: params.name,
      email: params.email,
      role: params.role,
    });
  }
}

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
  if (!WEBHOOK_SECRET) return new Response('Webhook secret not configured', { status: 500 });

  const headerPayload = await headers();
  const svixId = headerPayload.get('svix-id');
  const svixTimestamp = headerPayload.get('svix-timestamp');
  const svixSignature = headerPayload.get('svix-signature');

  if (!svixId || !svixTimestamp || !svixSignature) {
    return new Response('Missing svix headers', { status: 400 });
  }

  const payload = (await req.json()) as unknown;
  const body = JSON.stringify(payload);

  const wh = new Webhook(WEBHOOK_SECRET);
  let evt: { type: string; data: Record<string, unknown> };

  try {
    evt = wh.verify(body, {
      'svix-id': svixId,
      'svix-timestamp': svixTimestamp,
      'svix-signature': svixSignature,
    }) as typeof evt;
  } catch {
    return new Response('Invalid webhook signature', { status: 400 });
  }

  if (evt.type === 'organization.created' || evt.type === 'organization.updated') {
    const org = evt.data as { id: string; name: string };
    await ensureTenant(org.id, org.name || `Org ${org.id.slice(0, 8)}`);
  }

  if (evt.type === 'user.created' || evt.type === 'user.updated') {
    const clerkUser = evt.data as {
      id: string;
      email_addresses: { email_address: string }[];
      first_name: string;
      last_name: string;
      organization_memberships?: { organization: { id: string; name?: string }; role: string }[];
    };

    const email = clerkUser.email_addresses[0]?.email_address ?? '';
    const name = `${clerkUser.first_name ?? ''} ${clerkUser.last_name ?? ''}`.trim() || email;
    const membership = clerkUser.organization_memberships?.[0];

    if (!membership) return new Response('No org membership — skipping', { status: 200 });

    await ensureTenant(
      membership.organization.id,
      membership.organization.name ?? `Org ${membership.organization.id.slice(0, 8)}`,
    );
    await upsertUser({
      clerkUserId: clerkUser.id,
      tenantId: membership.organization.id,
      name,
      email,
      role: mapClerkRole(membership.role),
    });
  }

  if (evt.type === 'organizationMembership.created' || evt.type === 'organizationMembership.updated') {
    const membership = evt.data as {
      role: string;
      public_user_data?: {
        user_id: string;
        first_name?: string | null;
        last_name?: string | null;
        identifier?: string;
      };
      organization: { id: string; name: string };
    };

    const clerkUserId = membership.public_user_data?.user_id;
    if (!clerkUserId) return new Response('Missing user id', { status: 200 });

    const email = membership.public_user_data?.identifier ?? `${clerkUserId}@unknown.local`;
    const name =
      [membership.public_user_data?.first_name, membership.public_user_data?.last_name]
        .filter(Boolean)
        .join(' ')
        .trim() || email;

    await ensureTenant(membership.organization.id, membership.organization.name);
    await upsertUser({
      clerkUserId,
      tenantId: membership.organization.id,
      name,
      email,
      role: mapClerkRole(membership.role),
    });
  }

  return new Response('OK', { status: 200 });
}
