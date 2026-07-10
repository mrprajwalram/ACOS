# Section N — Deployment and Infrastructure Plan

**Target environment:** Vercel (production + preview) + Neon (Postgres) + Clerk + Upstash Redis + Vercel Blob + Inngest

---

## N.1 Vercel Project Setup

### Initial Setup
```bash
# Install Vercel CLI
npm install -g vercel

# Link project
vercel link

# Create environments
vercel env pull .env.local           # pull development secrets
```

### Project Settings in Vercel Dashboard
- **Framework preset:** Next.js
- **Node.js version:** 20.x
- **Build command:** `npm run build`
- **Output directory:** `.next`
- **Install command:** `npm ci`

### Environment Groups
Create three environment groups: `development`, `preview`, `production`

| Variable | Development | Preview | Production |
|----------|-----------|---------|-----------|
| `DATABASE_URL` | dev branch | staging branch | main branch |
| `CLERK_SECRET_KEY` | test keys | test keys | live keys |
| `ANTHROPIC_API_KEY` | shared test | shared test | production |
| `OPENAI_API_KEY` | shared test | shared test | production |
| `UPSTASH_REDIS_REST_URL` | dev instance | dev instance | prod instance |
| `BLOB_READ_WRITE_TOKEN` | dev store | staging store | prod store |
| `INNGEST_EVENT_KEY` | dev app | dev app | prod app |
| `INNGEST_SIGNING_KEY` | dev app | dev app | prod app |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | `https://<preview>.vercel.app` | `https://aidea.happiestminds.com` |
| `HM_TENANT_ID` | `tenant_dev_001` | `tenant_staging_001` | `tenant_prod_001` |

---

## N.2 Neon Postgres Setup

### Database Branches Strategy
```
main branch          → production database
staging branch       → preview deployments
dev branch           → local development
test branch          → CI/CD integration tests
```

### Connection Pooling
- Use Neon's built-in connection pooling (PgBouncer compatible)
- `DATABASE_URL` must use the **pooled** connection string (port 6432)
- Set pool mode: `transaction` for serverless compatibility

### Database Access Control
- Production: dedicated role `aidea_app_prod` with `CONNECT`, `SELECT`, `INSERT`, `UPDATE`, `DELETE` on all tables
- No `DROP`, `CREATE TABLE`, `ALTER TABLE` on app role (migration role is separate)

### Migration Workflow
```bash
# 1. Generate migration
npm run db:generate

# 2. Review generated SQL in db/migrations/

# 3. Apply to staging
DATABASE_URL=$STAGING_URL npm run db:migrate

# 4. Verify on staging

# 5. Apply to production (in deployment pipeline)
DATABASE_URL=$PROD_URL npm run db:migrate
```

---

## N.3 Clerk Setup Checklist

### Application Configuration
- [ ] Create Clerk application at clerk.com
- [ ] Enable Organizations
- [ ] Set organization name: "Happiest Minds"
- [ ] Configure custom roles: `org:platform_admin`, `org:consultant`, `org:reviewer`, `org:engagement_manager`, `org:client_admin`, `org:client_stakeholder`, `org:viewer`
- [ ] Set default organization role: `org:viewer`

### Authentication Options
- [ ] Enable Email/Password
- [ ] Enable Google OAuth (optional for enterprise)
- [ ] Disable "Allow users to sign up without invitation" (invitation-only for consulting platform)
- [ ] Enable Multi-Factor Authentication for all org admins

### Webhook Configuration
- [ ] Create webhook endpoint: `https://aidea.happiestminds.com/api/webhooks/clerk`
- [ ] Subscribe to events: `user.created`, `user.updated`, `organizationMembership.created`, `organizationMembership.deleted`
- [ ] Copy `CLERK_WEBHOOK_SECRET` to Vercel environment

### User Invitation Flow
```typescript
// Send invitation programmatically when consultant adds stakeholder
import { clerkClient } from '@clerk/nextjs/server';

await clerkClient().invitations.createInvitation({
  emailAddress: stakeholder.email,
  organizationId: ctx.orgId,
  redirectUrl: `https://aidea.happiestminds.com/sign-up`,
});
```

---

## N.4 Upstash Redis Setup

### Redis Databases
- Production: `aidea-prod` (Standard plan, global replication, TLS enabled)
- Staging: `aidea-staging` (Standard plan)

### Usage in AIDEA
- **Pub/Sub:** `workflow:${engagementId}` channels for SSE workflow progress
- **Rate limiting:** API routes use `@upstash/ratelimit` for AI generation endpoints
- **Session caching:** Auth context cached for 60 seconds per request (optional optimization)

### `lib/redis/index.ts`

```typescript
import { Redis } from '@upstash/redis';

let redis: Redis;

export function getRedis(): Redis {
  if (!redis) {
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
      throw new Error('Upstash Redis not configured');
    }
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  return redis;
}
```

### Rate Limiting for AI Endpoints

```typescript
// lib/ai/rate-limit.ts
import { Ratelimit } from '@upstash/ratelimit';
import { getRedis } from '@/lib/redis';

const ratelimit = new Ratelimit({
  redis: getRedis(),
  limiter: Ratelimit.slidingWindow(10, '1 m'),  // 10 AI calls per minute per user
  prefix: '@aidea/ai-generation',
});

export async function checkAiRateLimit(identifier: string): Promise<void> {
  const { success, limit, remaining, reset } = await ratelimit.limit(identifier);
  if (!success) {
    throw new Error(`RATE_LIMITED: ${remaining} calls remaining. Resets at ${new Date(reset).toISOString()}`);
  }
}
```

---

## N.5 Vercel Blob Storage

### Blob Store Setup
- Create blob store: `aidea-evidence` in Vercel dashboard → Storage → Blob
- Copy `BLOB_READ_WRITE_TOKEN` to environment variables

### `lib/storage/blob.ts`

```typescript
import { put, del, head } from '@vercel/blob';
import type { AuthContext } from '@/lib/auth';

const MAX_EVIDENCE_FILE_SIZE = 10 * 1024 * 1024;  // 10 MB
const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'text/plain'];

export async function uploadEvidence(
  file: File,
  engagementId: string,
  ctx: AuthContext,
): Promise<{ blobId: string; url: string; filename: string }> {
  if (file.size > MAX_EVIDENCE_FILE_SIZE) {
    throw new Error(`FILE_TOO_LARGE: Max ${MAX_EVIDENCE_FILE_SIZE / 1024 / 1024}MB`);
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error(`INVALID_FILE_TYPE: ${file.type}`);
  }

  // Path: {tenantId}/{engagementId}/{timestamp}-{sanitizedName}
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${ctx.tenantId}/${engagementId}/${Date.now()}-${sanitizedName}`;

  const blob = await put(path, file, {
    access: 'private',   // Never public — requires signed URL
    addRandomSuffix: false,
  });

  return {
    blobId: blob.pathname,
    url: blob.url,
    filename: file.name,
  };
}

export async function getEvidenceUrl(blobId: string): Promise<string> {
  const blob = await head(blobId);
  if (!blob) throw new Error(`Blob not found: ${blobId}`);
  return blob.url;
}

export async function deleteEvidence(blobId: string): Promise<void> {
  await del(blobId);
}
```

### Evidence Upload API Route

```typescript
// app/api/upload/evidence/route.ts
import { checkApiAuth } from '@/lib/auth/with-auth';
import { uploadEvidence } from '@/lib/storage/blob';
import { handleApiError, apiSuccess } from '@/lib/utils/api-response';

export async function POST(req: Request) {
  try {
    const ctx = await checkApiAuth('create', 'assessmentResponse');
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const engagementId = formData.get('engagementId') as string;

    if (!file || !engagementId) {
      return apiError('VALIDATION_FAILED', 'file and engagementId are required', 422);
    }

    const result = await uploadEvidence(file, engagementId, ctx);
    return apiSuccess(result, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
```

---

## N.6 Inngest Setup

### Account Setup
1. Create Inngest account at inngest.com
2. Create app: `aidea-platform`
3. Copy `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` to Vercel environment

### Serve Route
```typescript
// app/api/inngest/route.ts
import { serve } from 'inngest/next';
import { inngest } from '@/lib/workflow/inngest';
import {
  generateMaturityReport,
  generateUseCasePortfolio,
  generateBusinessCase,
  generateRiskView,
  generateBlueprint,
  runSimulation,
  exportReport,
} from '@/workflows';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    generateMaturityReport,
    generateUseCasePortfolio,
    generateBusinessCase,
    generateRiskView,
    generateBlueprint,
    runSimulation,
    exportReport,
  ],
  signingKey: process.env.INNGEST_SIGNING_KEY,
});
```

### Inngest Dashboard Monitoring
- Set failure alert webhook → Slack channel `#aidea-alerts`
- Set concurrency limits per function (see Section G)
- Enable function replay for failed runs (consultant can retry from Inngest dashboard)

---

## N.7 CI/CD Pipeline

### Branch Strategy
```
main         → production deployment (Vercel)
staging      → staging deployment (Vercel preview + Neon staging branch)
feature/*    → PR preview deployment (Vercel preview + Neon dev branch)
```

### `.github/workflows/deploy.yml`

```yaml
name: Deploy

on:
  push:
    branches: [main, staging]
  pull_request:
    branches: [main]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npm run typecheck
      - run: npm run lint
      - run: npm run test -- --coverage
        env:
          DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}

  migrate-staging:
    needs: [validate]
    if: github.ref == 'refs/heads/staging'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npm run db:migrate
        env:
          DATABASE_URL: ${{ secrets.STAGING_DATABASE_URL }}

  migrate-production:
    needs: [validate]
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production  # Requires manual approval in GitHub
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npm run db:migrate
        env:
          DATABASE_URL: ${{ secrets.PRODUCTION_DATABASE_URL }}

  e2e:
    needs: [validate]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm run dev &
      - run: npx wait-on http://localhost:3000 --timeout 60000
      - run: npm run test:e2e
        env:
          DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}
          NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: ${{ secrets.TEST_CLERK_PUBLISHABLE_KEY }}
          CLERK_SECRET_KEY: ${{ secrets.TEST_CLERK_SECRET_KEY }}
```

---

## N.8 Production Readiness Checklist

### Before First Production Deployment
- [ ] All environment variables set in Vercel production environment
- [ ] Neon production branch created and migrations applied
- [ ] `npm run db:seed` run on production (seed data loaded)
- [ ] Clerk live keys configured (not test keys)
- [ ] Inngest production app configured with correct event key
- [ ] CORS headers verified (`next.config.ts`)
- [ ] Security headers in `next.config.ts` applied
- [ ] Rate limiting on AI generation routes active
- [ ] Audit log table indexes verified in Neon
- [ ] First `PLATFORM_ADMIN` user invited through Clerk dashboard

### Observability
- Vercel Analytics enabled on project (request latency, error rates)
- Inngest dashboard monitored for workflow failures
- Neon's Query Performance Insights checked weekly for slow queries
- Upstash Redis console checked for OOM or eviction events

### Incident Response
- Workflow failures: Inngest dashboard → replay failed function runs
- DB migration rollback: Neon branch restore (point-in-time recovery available)
- Blob storage failure: Vercel Blob replication is automatic; check Vercel status
- Auth failure: Clerk status page + webhook replay

---

## N.9 Scaling Considerations

| Component | Current limit | Scale path |
|-----------|------------|------------|
| Next.js API routes | Vercel serverless (128MB, 10s) | Long ops → Inngest (no 10s limit) |
| Database connections | Neon pooled (100 connections) | Neon connection pooling + read replicas |
| AI generation | 10 calls/min/user (rate limited) | Raise ratelimit; switch to Vercel AI Gateway for caching |
| Blob storage | 500GB (Vercel Blob Pro) | Vercel Blob scales automatically |
| Redis | Upstash Standard (10K commands/day) | Upgrade to Pro for high-volume pubsub |
| Workflows | Inngest 10K events/month (free) | Inngest Pro for production volume |
