# Section C — Authentication and Multi-Tenancy Architecture

**Prerequisites:** Section P (Clerk decision locked), Section B (users/tenants tables)  
**Produces:** middleware.ts, lib/auth/, RBAC matrix, tenant isolation pattern, server action wrapper

---

## C.1 Clerk Configuration for Multi-Tenant Setup

### Organization Model
AIDEA uses **Clerk Organizations** as the multi-tenant boundary:
- Each Happiest Minds deployment = 1 Clerk Organization (the `HM_TENANT_ID` tenant in DB)
- Client portal access (future): separate Clerk Organization per client
- Every Clerk user must belong to an organization before they can access the app

### Clerk Dashboard Settings
- Enable **Organizations** in your Clerk dashboard
- Set "Default organization role" to `org:viewer`
- Create custom roles matching AIDEA RBAC:
  - `org:platform_admin`
  - `org:consultant`
  - `org:reviewer`
  - `org:engagement_manager`
  - `org:client_admin`
  - `org:client_stakeholder`
  - `org:viewer`
- Enable **Webhook** for `user.created`, `user.updated`, `organizationMembership.created` events pointing to `/api/webhooks/clerk`

---

## C.2 `middleware.ts` — Route Protection and Tenant Context

```typescript
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

// Public routes — no auth required
const isPublicRoute = createRouteMatcher([
  '/',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/webhooks/clerk',
  '/api/health',
]);

// Admin routes — require PLATFORM_ADMIN role
const isAdminRoute = createRouteMatcher([
  '/admin(.*)',
  '/api/admin(.*)',
]);

export default clerkMiddleware(async (auth, req) => {
  if (isPublicRoute(req)) return NextResponse.next();

  // Force authentication for all non-public routes
  const { userId, orgId, orgRole } = await auth();

  if (!userId) {
    const signInUrl = new URL('/sign-in', req.url);
    signInUrl.searchParams.set('redirect_url', req.url);
    return NextResponse.redirect(signInUrl);
  }

  // User must belong to an organization (tenant)
  if (!orgId) {
    return NextResponse.redirect(new URL('/no-org', req.url));
  }

  // Admin route protection
  if (isAdminRoute(req) && orgRole !== 'org:platform_admin') {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  // Attach tenant context headers for server components and API routes
  const response = NextResponse.next();
  response.headers.set('x-clerk-org-id', orgId);
  response.headers.set('x-clerk-user-id', userId);
  if (orgRole) response.headers.set('x-clerk-org-role', orgRole);

  return response;
});

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
};
```

---

## C.3 `lib/auth/index.ts` — Auth Resolution Helpers

```typescript
import { auth, currentUser } from '@clerk/nextjs/server';
import { getDb } from '@/lib/db';
import { users, tenants } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import type { UserRole } from './permissions';

export type AuthContext = {
  userId: string;
  clerkUserId: string;
  tenantId: string;
  role: UserRole;
  orgId: string;
};

/**
 * Resolves the authenticated user from Clerk + DB.
 * Throws UNAUTHENTICATED if no session exists.
 * Throws TENANT_ACCESS_DENIED if user has no DB record for this org.
 * Use in Server Components and Server Actions.
 */
export async function resolveAuthContext(): Promise<AuthContext> {
  const { userId: clerkUserId, orgId } = await auth();

  if (!clerkUserId || !orgId) {
    throw new AuthError('UNAUTHENTICATED', 'No active session');
  }

  const db = getDb();
  const user = await db.query.users.findFirst({
    where: and(eq(users.clerkUserId, clerkUserId)),
  });

  if (!user) {
    throw new AuthError('TENANT_ACCESS_DENIED', 'User not provisioned in this tenant');
  }

  return {
    userId: user.id,
    clerkUserId,
    tenantId: user.tenantId,
    role: user.role as UserRole,
    orgId,
  };
}

/**
 * Use in API Route handlers.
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
 * Used to scope cross-tenant admin operations.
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
```

---

## C.4 `lib/auth/permissions.ts` — Full RBAC Matrix

```typescript
export type UserRole =
  | 'PLATFORM_ADMIN'
  | 'CONSULTANT'
  | 'REVIEWER'
  | 'ENGAGEMENT_MANAGER'
  | 'CLIENT_ADMIN'
  | 'CLIENT_STAKEHOLDER'
  | 'VIEWER';

export type ResourceType =
  | 'tenant'
  | 'user'
  | 'client'
  | 'engagement'
  | 'stakeholder'
  | 'assessmentTemplate'
  | 'assessmentRun'
  | 'assessmentResponse'
  | 'maturityScore'
  | 'frameworkResult'
  | 'workshopInput'
  | 'useCase'
  | 'useCaseScore'
  | 'businessCase'
  | 'riskAnalysis'
  | 'simulationScenario'
  | 'blueprint'
  | 'aiArtifact'
  | 'review'
  | 'report'
  | 'auditLog'
  | 'knowledgeContent'
  | 'benchmarkData';

export type Action = 'create' | 'read' | 'update' | 'delete' | 'approve' | 'export' | 'manage';

// Permission matrix: role → resource → allowed actions
const PERMISSIONS: Record<UserRole, Partial<Record<ResourceType, Action[]>>> = {
  PLATFORM_ADMIN: {
    // Full access to everything
    tenant:              ['create', 'read', 'update', 'delete', 'manage'],
    user:                ['create', 'read', 'update', 'delete', 'manage'],
    client:              ['create', 'read', 'update', 'delete'],
    engagement:          ['create', 'read', 'update', 'delete', 'approve', 'export'],
    stakeholder:         ['create', 'read', 'update', 'delete'],
    assessmentTemplate:  ['create', 'read', 'update', 'delete', 'manage'],
    assessmentRun:       ['create', 'read', 'update', 'delete'],
    assessmentResponse:  ['create', 'read', 'update', 'delete'],
    maturityScore:       ['create', 'read', 'update', 'delete'],
    frameworkResult:     ['create', 'read', 'update', 'delete'],
    workshopInput:       ['create', 'read', 'update', 'delete'],
    useCase:             ['create', 'read', 'update', 'delete'],
    useCaseScore:        ['create', 'read', 'update', 'delete'],
    businessCase:        ['create', 'read', 'update', 'delete', 'approve'],
    riskAnalysis:        ['create', 'read', 'update', 'delete', 'approve'],
    simulationScenario:  ['create', 'read', 'update', 'delete'],
    blueprint:           ['create', 'read', 'update', 'delete', 'approve'],
    aiArtifact:          ['create', 'read', 'update', 'delete', 'approve'],
    review:              ['create', 'read', 'update', 'delete', 'approve'],
    report:              ['create', 'read', 'update', 'delete', 'approve', 'export'],
    auditLog:            ['read'],
    knowledgeContent:    ['create', 'read', 'update', 'delete', 'manage'],
    benchmarkData:       ['create', 'read', 'update', 'delete'],
  },

  ENGAGEMENT_MANAGER: {
    client:              ['create', 'read', 'update'],
    engagement:          ['create', 'read', 'update'],
    stakeholder:         ['create', 'read', 'update', 'delete'],
    assessmentTemplate:  ['read'],
    assessmentRun:       ['create', 'read', 'update'],
    assessmentResponse:  ['read'],
    maturityScore:       ['read'],
    frameworkResult:     ['read', 'create'],
    workshopInput:       ['create', 'read', 'update'],
    useCase:             ['create', 'read', 'update'],
    useCaseScore:        ['read'],
    businessCase:        ['read'],
    riskAnalysis:        ['read'],
    simulationScenario:  ['create', 'read'],
    blueprint:           ['read'],
    aiArtifact:          ['read'],
    review:              ['read'],
    report:              ['read', 'export'],
    knowledgeContent:    ['read'],
  },

  CONSULTANT: {
    client:              ['create', 'read', 'update'],
    engagement:          ['create', 'read', 'update'],
    stakeholder:         ['create', 'read', 'update', 'delete'],
    assessmentTemplate:  ['read'],
    assessmentRun:       ['create', 'read', 'update'],
    assessmentResponse:  ['read'],
    maturityScore:       ['create', 'read'],
    frameworkResult:     ['create', 'read'],
    workshopInput:       ['create', 'read', 'update', 'delete'],
    useCase:             ['create', 'read', 'update', 'delete'],
    useCaseScore:        ['create', 'read', 'update'],
    businessCase:        ['create', 'read', 'update'],
    riskAnalysis:        ['create', 'read'],
    simulationScenario:  ['create', 'read', 'update'],
    blueprint:           ['create', 'read', 'update'],
    aiArtifact:          ['create', 'read'],
    review:              ['read'],
    report:              ['create', 'read', 'export'],
    knowledgeContent:    ['read'],
    benchmarkData:       ['read'],
  },

  REVIEWER: {
    engagement:          ['read'],
    assessmentResponse:  ['read'],
    maturityScore:       ['read'],
    frameworkResult:     ['read'],
    workshopInput:       ['read'],
    useCase:             ['read'],
    useCaseScore:        ['read'],
    businessCase:        ['read', 'approve'],
    riskAnalysis:        ['read', 'approve'],
    blueprint:           ['read', 'approve'],
    aiArtifact:          ['read', 'approve', 'update'],
    review:              ['create', 'read', 'update', 'approve'],
    report:              ['read', 'approve', 'export'],
    knowledgeContent:    ['read'],
  },

  CLIENT_ADMIN: {
    engagement:          ['read'],
    stakeholder:         ['read'],
    assessmentRun:       ['read'],
    maturityScore:       ['read'],
    frameworkResult:     ['read'],
    useCase:             ['read'],
    businessCase:        ['read'],
    riskAnalysis:        ['read'],
    blueprint:           ['read'],
    report:              ['read', 'export'],
  },

  CLIENT_STAKEHOLDER: {
    assessmentRun:       ['read'],
    assessmentResponse:  ['create', 'read', 'update'],  // own responses only
    report:              ['read'],  // approved reports only
  },

  VIEWER: {
    engagement:          ['read'],
    maturityScore:       ['read'],
    report:              ['read'],
  },
};

/**
 * Check if a user role has permission to perform an action on a resource.
 * Usage: can('CONSULTANT', 'create', 'engagement')
 */
export function can(role: UserRole, action: Action, resource: ResourceType): boolean {
  const allowedActions = PERMISSIONS[role]?.[resource];
  if (!allowedActions) return false;
  return allowedActions.includes(action);
}

/**
 * Assert permission — throws FORBIDDEN if not allowed.
 * Usage in API routes and server actions.
 */
export function assertCan(role: UserRole, action: Action, resource: ResourceType): void {
  if (!can(role, action, resource)) {
    throw new PermissionError(
      `Role ${role} cannot ${action} ${resource}`,
    );
  }
}

export class PermissionError extends Error {
  readonly code = 'FORBIDDEN';
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}
```

---

## C.5 `lib/auth/tenant.ts` — Tenant Isolation Helpers

```typescript
import { and, eq, SQL } from 'drizzle-orm';
import type { AuthContext } from './index';

/**
 * Returns a WHERE clause fragment that scopes a query to the current tenant.
 * Every repository method MUST include this in its WHERE clause.
 *
 * Usage:
 *   const scope = tenantScope(ctx, engagements.tenantId);
 *   await db.select().from(engagements).where(and(scope, eq(engagements.id, id)));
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
```

**Pattern every repository must follow:**

```typescript
// CORRECT — always includes tenant_id filter
async function getEngagement(id: string, ctx: AuthContext) {
  return db.query.engagements.findFirst({
    where: and(
      eq(engagements.id, id),
      eq(engagements.tenantId, ctx.tenantId),  // ← MANDATORY
    ),
  });
}

// WRONG — missing tenant scope → security vulnerability
async function getEngagementUnsafe(id: string) {
  return db.query.engagements.findFirst({
    where: eq(engagements.id, id),  // ← NEVER do this for multi-tenant data
  });
}
```

---

## C.6 Server Action Auth Wrapper

```typescript
// lib/auth/with-auth.ts
import { resolveAuthContext, AuthError } from './index';
import { assertCan, PermissionError } from './permissions';
import type { Action, ResourceType } from './permissions';
import type { AuthContext } from './index';

type ServerActionFn<TInput, TOutput> = (
  input: TInput,
  ctx: AuthContext,
) => Promise<TOutput>;

/**
 * Wraps a server action with authentication and permission check.
 * Returns a typed server action function.
 *
 * Usage:
 *   export const createEngagement = withAuth('create', 'engagement',
 *     async (input: CreateEngagementInput, ctx) => {
 *       return engagementService.create(input, ctx);
 *     }
 *   );
 */
export function withAuth<TInput, TOutput>(
  action: Action,
  resource: ResourceType,
  fn: ServerActionFn<TInput, TOutput>,
) {
  return async (input: TInput): Promise<TOutput> => {
    const ctx = await resolveAuthContext();
    assertCan(ctx.role, action, resource);
    return fn(input, ctx);
  };
}

/**
 * API Route auth check helper — returns ApiResponse on error.
 */
export async function checkApiAuth(action: Action, resource: ResourceType) {
  const ctx = await resolveAuthContext();
  assertCan(ctx.role, action, resource);
  return ctx;
}
```

---

## C.7 Clerk Webhook Handler for User Sync

```typescript
// app/api/webhooks/clerk/route.ts
import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { nanoid } from 'nanoid';
import { getDb } from '@/lib/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
  if (!WEBHOOK_SECRET) return new Response('Webhook secret not configured', { status: 500 });

  const headerPayload = headers();
  const svixId = headerPayload.get('svix-id');
  const svixTimestamp = headerPayload.get('svix-timestamp');
  const svixSignature = headerPayload.get('svix-signature');

  if (!svixId || !svixTimestamp || !svixSignature) {
    return new Response('Missing svix headers', { status: 400 });
  }

  const payload = await req.json();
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

  const db = getDb();

  if (evt.type === 'user.created' || evt.type === 'user.updated') {
    const clerkUser = evt.data as {
      id: string;
      email_addresses: { email_address: string }[];
      first_name: string;
      last_name: string;
      organization_memberships?: { organization: { id: string }; role: string }[];
    };

    const email = clerkUser.email_addresses[0]?.email_address ?? '';
    const name = `${clerkUser.first_name ?? ''} ${clerkUser.last_name ?? ''}`.trim();
    const membership = clerkUser.organization_memberships?.[0];

    if (!membership) return new Response('No org membership — skipping', { status: 200 });

    const tenantId = membership.organization.id;
    const clerkRole = membership.role; // 'org:consultant', etc.
    const dbRole = clerkRole.replace('org:', '').toUpperCase() as string;

    const existing = await db.query.users.findFirst({
      where: eq(users.clerkUserId, clerkUser.id),
    });

    if (existing) {
      await db.update(users)
        .set({ name, email, role: dbRole as any, updatedAt: new Date() })
        .where(eq(users.clerkUserId, clerkUser.id));
    } else {
      await db.insert(users).values({
        id: nanoid(),
        tenantId,
        clerkUserId: clerkUser.id,
        name,
        email,
        role: dbRole as any,
      });
    }
  }

  return new Response('OK', { status: 200 });
}
```

---

## C.8 Protected Route Layout Pattern

```tsx
// app/dashboard/layout.tsx  (applies to all authenticated routes)
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { userId, orgId } = await auth();

  if (!userId) redirect('/sign-in');
  if (!orgId) redirect('/no-org');

  return (
    <div className="flex h-screen overflow-hidden bg-surface">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
```

---

## C.9 `lib/utils/api-response.ts`

```typescript
import type { NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { AuthError } from '@/lib/auth';
import { PermissionError } from '@/lib/auth/permissions';
import { TenantAccessError } from '@/lib/auth/tenant';
import { ZodError } from 'zod';

export function apiSuccess<T>(data: T, status = 200) {
  return Response.json(
    { ok: true, data, meta: { requestId: nanoid() } },
    { status },
  );
}

export function apiError(
  code: string,
  message: string,
  status: number,
  details?: unknown,
) {
  return Response.json(
    { ok: false, error: { code, message, details }, meta: { requestId: nanoid() } },
    { status },
  );
}

/**
 * Unified error handler for API routes.
 * Maps known error classes to appropriate HTTP status codes.
 */
export function handleApiError(err: unknown) {
  console.error('[API Error]', err);

  if (err instanceof AuthError) {
    const status = err.code === 'UNAUTHENTICATED' ? 401 : 403;
    return apiError(err.code, err.message, status);
  }
  if (err instanceof PermissionError) {
    return apiError('FORBIDDEN', err.message, 403);
  }
  if (err instanceof TenantAccessError) {
    return apiError('TENANT_ACCESS_DENIED', err.message, 403);
  }
  if (err instanceof ZodError) {
    return apiError('VALIDATION_FAILED', 'Invalid request data', 422, err.flatten());
  }
  return apiError('INTERNAL_ERROR', 'An unexpected error occurred', 500);
}
```
