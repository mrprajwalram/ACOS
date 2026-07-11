/**
 * Provisions real Clerk test-mode fixtures (one org + 3 users) used by Playwright's
 * `signInAs()`-equivalent flow in tests/e2e/global-setup.ts.
 *
 * These are REAL objects in the Clerk *development* instance configured by
 * CLERK_SECRET_KEY / NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY in .env.local (sk_test_/pk_test_),
 * created via the Clerk Backend API — not mocks. Safe to re-run: every step is
 * find-by-email-first, so re-running never creates duplicates. Nothing pre-existing in
 * the Clerk instance is ever modified or deleted — this script only touches the
 * "AIDEA E2E Fixtures" org and the 3 `e2e-*@aidea-e2e-test.dev` users it owns.
 *
 * Rotate/regenerate: delete tests/e2e/.clerk-test-users.json and either (a) also delete
 * the "AIDEA E2E Fixtures" org + the 3 e2e-* users from the Clerk dashboard for a full
 * reset, or (b) just delete the JSON — the next run will find the existing org/users by
 * name/email, reuse them, and rewrite the cache.
 *
 * Run standalone: npx tsx --env-file=.env.local tests/e2e/provision-clerk-fixtures.ts
 */
import { createClerkClient } from '@clerk/backend';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Uses @clerk/backend's createClerkClient(options) directly (with an explicit secretKey
 * argument) rather than @clerk/nextjs/server's clerkClient(). The latter reads
 * process.env.CLERK_SECRET_KEY at *module-evaluation* time via a top-level constant in
 * its constants module, and also pulls in Next.js request-context machinery that isn't
 * meaningful outside a Next.js request (and doesn't resolve cleanly when this module is
 * loaded by Playwright's Node runner rather than Next's). Passing the key explicitly
 * avoids both problems and keeps this script runnable standalone
 * (`npx tsx --env-file=.env.local ...`) and from Playwright's global-setup.ts alike.
 */
function getClerkClient() {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    throw new Error(
      'CLERK_SECRET_KEY is not set. Run with `npx tsx --env-file=.env.local ...`, or make ' +
        'sure something has loaded .env.local before this module runs (global-setup.ts ' +
        'loads it via clerkSetup() before calling provisionClerkFixtures()).',
    );
  }
  return createClerkClient({ secretKey });
}

const CACHE_PATH = path.join(__dirname, '.clerk-test-users.json');
const ORG_NAME = 'AIDEA E2E Fixtures';

// Clerk rejects `.local` TLD email addresses as invalid format (confirmed against the
// live Backend API) — `.dev` is accepted and is unambiguously a test-fixture domain.
const TEST_PASSWORD = process.env.E2E_CLERK_TEST_PASSWORD ?? 'Aidea-E2E-Fixture-Passw0rd!23';

export type RoleKey = 'consultant' | 'stakeholder' | 'reviewer';

const ROLE_DEFS: Record<
  RoleKey,
  { email: string; firstName: string; lastName: string; orgRole: string }
> = {
  consultant: {
    email: 'e2e-consultant@aidea-e2e-test.dev',
    firstName: 'E2E',
    lastName: 'Consultant',
    orgRole: 'org:consultant',
  },
  stakeholder: {
    email: 'e2e-stakeholder@aidea-e2e-test.dev',
    firstName: 'E2E',
    lastName: 'Stakeholder',
    orgRole: 'org:client_stakeholder',
  },
  reviewer: {
    email: 'e2e-reviewer@aidea-e2e-test.dev',
    firstName: 'E2E',
    lastName: 'Reviewer',
    orgRole: 'org:reviewer',
  },
};

export type ClerkFixtures = {
  orgId: string;
  password: string;
  users: Record<RoleKey, { id: string; email: string }>;
};

type Cache = ClerkFixtures;

type ClerkClient = ReturnType<typeof createClerkClient>;

async function findOrCreateOrg(client: ClerkClient): Promise<string> {
  const list = await client.organizations.getOrganizationList({ limit: 100 });
  const existing = list.data.find((o) => o.name === ORG_NAME);
  if (existing) return existing.id;
  const created = await client.organizations.createOrganization({ name: ORG_NAME });
  return created.id;
}

async function findOrCreateUser(
  client: ClerkClient,
  def: { email: string; firstName: string; lastName: string },
): Promise<{ id: string; email: string }> {
  const list = await client.users.getUserList({ emailAddress: [def.email], limit: 1 });
  const found = list.data[0];
  if (found) {
    // Found via email lookup but not from our own cache — we can't know its current
    // password, so reset it to the fixed fixture password to guarantee sign-in works.
    await client.users.updateUser(found.id, {
      password: TEST_PASSWORD,
      skipPasswordChecks: true,
    });
    return { id: found.id, email: def.email };
  }
  const user = await client.users.createUser({
    emailAddress: [def.email],
    password: TEST_PASSWORD,
    firstName: def.firstName,
    lastName: def.lastName,
    skipPasswordChecks: true,
  });
  return { id: user.id, email: def.email };
}

async function ensureMembership(
  client: ClerkClient,
  orgId: string,
  userId: string,
  role: string,
): Promise<void> {
  const memberships = await client.organizations.getOrganizationMembershipList({
    organizationId: orgId,
    limit: 100,
  });
  const existing = memberships.data.find((m) => m.publicUserData?.userId === userId);
  if (existing) {
    if (existing.role !== role) {
      await client.organizations.updateOrganizationMembership({ organizationId: orgId, userId, role });
    }
    return;
  }
  await client.organizations.createOrganizationMembership({ organizationId: orgId, userId, role });
}

function loadCache(): Cache | null {
  if (!existsSync(CACHE_PATH)) return null;
  try {
    return JSON.parse(readFileSync(CACHE_PATH, 'utf-8')) as Cache;
  } catch {
    return null;
  }
}

function saveCache(cache: Cache): void {
  writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2));
}

/**
 * A stale cached id (e.g. the fixture was deleted in the Clerk dashboard) would otherwise
 * cause confusing downstream failures — so every cache hit is confirmed live before trust.
 */
async function verifyCacheIsLive(client: ClerkClient, cache: Cache): Promise<boolean> {
  try {
    await client.organizations.getOrganization({ organizationId: cache.orgId });
    const memberships = await client.organizations.getOrganizationMembershipList({
      organizationId: cache.orgId,
      limit: 100,
    });
    for (const role of Object.keys(ROLE_DEFS) as RoleKey[]) {
      const cachedUser = cache.users[role];
      if (!cachedUser) return false;
      await client.users.getUser(cachedUser.id);
      const membership = memberships.data.find((m) => m.publicUserData?.userId === cachedUser.id);
      if (!membership || membership.role !== ROLE_DEFS[role].orgRole) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function provisionClerkFixtures(): Promise<ClerkFixtures> {
  const client = getClerkClient();

  const cached = loadCache();
  if (cached && (await verifyCacheIsLive(client, cached))) {
    return cached;
  }

  const orgId = await findOrCreateOrg(client);

  const users = {} as Record<RoleKey, { id: string; email: string }>;
  for (const role of Object.keys(ROLE_DEFS) as RoleKey[]) {
    const def = ROLE_DEFS[role];
    const user = await findOrCreateUser(client, def);
    await ensureMembership(client, orgId, user.id, def.orgRole);
    users[role] = user;
  }

  const fixtures: ClerkFixtures = { orgId, users, password: TEST_PASSWORD };
  saveCache(fixtures);
  return fixtures;
}

// Allow standalone execution: npx tsx --env-file=.env.local tests/e2e/provision-clerk-fixtures.ts
if (require.main === module) {
  provisionClerkFixtures()
    .then((fixtures) => {
      console.log('Clerk E2E fixtures ready.');
      console.log('Org ID:', fixtures.orgId);
      for (const role of Object.keys(fixtures.users) as RoleKey[]) {
        console.log(`  ${role}: ${fixtures.users[role].id} <${fixtures.users[role].email}>`);
      }
      console.log(
        `Password: [redacted — stored in ${path.relative(process.cwd(), CACHE_PATH)}, which is gitignored]`,
      );
    })
    .catch((err) => {
      console.error('Failed to provision Clerk fixtures:', err);
      process.exit(1);
    });
}
