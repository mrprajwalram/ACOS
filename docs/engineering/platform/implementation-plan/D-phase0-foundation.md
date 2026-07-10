# Section D — Phase 0: Foundation Build Plan

**Prerequisites:** Sections A, B, C  
**Duration:** Sprint 0 (~2 weeks)  
**Done when:** User can log in, dashboard loads, seed data loads, migrations run

---

## D.1 Sprint 0 Objective

Build the load-bearing infrastructure that every subsequent module depends on:
- Working Next.js 15 app with Clerk authentication
- Drizzle schema created and first migration run
- Seed data system loads all Knowledge Repository content
- Design system installed and shell navigation working
- Audit log service wired into the app
- Protected dashboard route confirmed working

---

## D.2 Task D1 — Next.js App Initialization

**Acceptance criteria:** `npm run dev` starts without errors; `/sign-in` and `/sign-up` routes work; Clerk auth flow completes.

### Step-by-step

1. Initialize Next.js 15:
```bash
npx create-next-app@latest aidea-platform \
  --typescript --tailwind --eslint \
  --app --src-dir=no --import-alias="@/*"
```

2. Install all dependencies from Section A.2.

3. Replace `tsconfig.json` with Section A.3 version (strict mode).

4. Create `.env.local` from `.env.example`, fill in Clerk + Neon values.

5. Create `app/(auth)/sign-in/[[...sign-in]]/page.tsx`:
```tsx
import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <SignIn />
    </div>
  );
}
```

6. Create `app/(auth)/sign-up/[[...sign-up]]/page.tsx`:
```tsx
import { SignUp } from '@clerk/nextjs';

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <SignUp />
    </div>
  );
}
```

7. Create `app/(auth)/layout.tsx`:
```tsx
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-gradient-to-br from-brand-light to-white">{children}</div>;
}
```

8. Create `middleware.ts` from Section C.2.

9. Verify: sign up → redirects to `/dashboard`.

---

## D.3 Task D2 — Design System

**Acceptance criteria:** All shadcn/ui components installed; sidebar renders with correct nav links; color palette applied.

### Step-by-step

1. Initialize shadcn/ui:
```bash
npx shadcn@latest init
# Choose: style=default, base color=neutral, CSS variables=yes
```

2. Install all components listed in Section A.8.

3. Replace `tailwind.config.ts` with Section A.4 version (AIDEA brand palette).

4. Create `app/globals.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --radius: 0.5rem;
    --background: 250 250 250;
    --foreground: 15 23 42;
    --primary: 227 30 36;
    --primary-foreground: 255 255 255;
  }
}
```

5. Create `components/layout/sidebar.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Briefcase, ClipboardCheck, BarChart3,
  Grid2X2, Lightbulb, Flame, Calculator, AlertTriangle,
  Sliders, Map, FileText, ShieldCheck, Users, BookOpen, ScrollText
} from 'lucide-react';

const navItems = [
  { label: 'Dashboard',   href: '/dashboard',   icon: LayoutDashboard },
  { label: 'Engagements', href: '/engagements',  icon: Briefcase },
  { label: 'Reviews',     href: '/reviews',      icon: ShieldCheck },
];

const adminItems = [
  { label: 'Content',     href: '/admin/content', icon: BookOpen },
  { label: 'Users',       href: '/admin/users',   icon: Users },
  { label: 'Audit Logs',  href: '/admin/audit-logs', icon: ScrollText },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-60 flex-col border-r bg-surface-elevated">
      {/* Logo */}
      <div className="flex h-16 items-center border-b px-6">
        <span className="text-xl font-bold text-brand">AIDEA</span>
        <span className="ml-2 text-xs text-muted-foreground">by Happiest Minds</span>
      </div>

      {/* Main nav */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              pathname.startsWith(item.href)
                ? 'bg-brand/10 text-brand'
                : 'text-muted-foreground hover:bg-surface-sunken hover:text-foreground',
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        ))}
      </nav>

      {/* Admin section */}
      <div className="border-t px-3 py-4">
        <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Admin
        </p>
        {adminItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              pathname.startsWith(item.href)
                ? 'bg-brand/10 text-brand'
                : 'text-muted-foreground hover:bg-surface-sunken hover:text-foreground',
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        ))}
      </div>
    </aside>
  );
}
```

6. Create `components/layout/header.tsx`:
```tsx
import { UserButton, OrganizationSwitcher } from '@clerk/nextjs';

export function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-surface-elevated px-6">
      <div className="flex items-center gap-4">
        <OrganizationSwitcher
          hidePersonal
          afterSelectOrganizationUrl="/dashboard"
        />
      </div>
      <div className="flex items-center gap-3">
        <UserButton afterSignOutUrl="/sign-in" />
      </div>
    </header>
  );
}
```

7. Create `components/layout/engagement-breadcrumb.tsx`:
```tsx
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

type Crumb = { label: string; href?: string };

export function EngagementBreadcrumb({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav className="flex items-center gap-1 text-sm text-muted-foreground">
      {crumbs.map((crumb, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ChevronRight className="h-3 w-3" />}
          {crumb.href ? (
            <Link href={crumb.href} className="hover:text-foreground">
              {crumb.label}
            </Link>
          ) : (
            <span className="text-foreground font-medium">{crumb.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
```

---

## D.4 Task D3 — Database Setup

**Acceptance criteria:** `npm run db:migrate` runs without error; tables exist in Neon.

### Step-by-step

1. All table definition files per Section B (B.2–B.19).

2. Create `db/schema/index.ts` per Section B.20.

3. Create `db/index.ts` per Section B.21.

4. Create `db/migrate.ts` per Section B.22.

5. Create `drizzle.config.ts` per Section A.5.

6. Generate initial migration:
```bash
npm run db:generate
# Creates db/migrations/0000_initial.sql
```

7. Apply migration to Neon dev branch:
```bash
npm run db:migrate
```

8. Verify all tables exist using Drizzle Studio:
```bash
npm run db:studio
```

---

## D.5 Task D4 — Seed Data System

**Acceptance criteria:** `npm run db:seed` loads all seed files; Knowledge Repository queries return seeded data.

### `scripts/seed.ts` — Master Seed Runner

```typescript
import { getDb } from '@/lib/db';
import { nanoid } from 'nanoid';
import {
  assessmentTemplates, assessmentDimensions,
  maturityBands, frameworks, useCaseTemplates,
  calculatorTemplates, riskModels, valueChainMaps,
} from '@/db/schema';

// Seed file imports
import dimensions from '@/data/seed/product40-dimensions.json';
import bands from '@/data/seed/maturity-bands.json';
import frameworkData from '@/data/seed/framework-library.json';
import useCaseData from '@/data/seed/use-case-library.json';
import calculatorData from '@/data/seed/calculator-templates.json';
import riskModelData from '@/data/seed/risk-models.json';
import valueChainData from '@/data/seed/value-chain-maps.json';

async function seed() {
  const db = getDb();
  console.log('🌱 Starting seed...');

  // 1. Maturity bands
  console.log('Seeding maturity bands...');
  for (const band of bands) {
    await db.insert(maturityBands).values(band).onConflictDoNothing();
  }

  // 2. Default assessment template + dimensions
  console.log('Seeding assessment template...');
  const templateId = 'template_product40_v1';
  await db.insert(assessmentTemplates).values({
    id: templateId,
    name: 'Product 4.0 Maturity Assessment',
    version: '1.0.0',
    description: 'Standard Product 4.0 maturity assessment covering all 9 dimensions.',
    status: 'ACTIVE',
    createdBy: 'system',
  }).onConflictDoNothing();

  for (const dim of dimensions) {
    await db.insert(assessmentDimensions).values({
      id: dim.id,
      templateId,
      name: dim.name,
      description: dim.description,
      weight: dim.weight,
      displayOrder: dim.displayOrder,
    }).onConflictDoNothing();
  }

  // 3. Frameworks
  console.log('Seeding 2x2 frameworks...');
  for (const fw of frameworkData) {
    await db.insert(frameworks).values({
      id: fw.id,
      name: fw.name,
      description: fw.description,
      xAxisName: fw.xAxisName,
      yAxisName: fw.yAxisName,
      xAxisSourceMetric: fw.xAxisSourceMetric,
      yAxisSourceMetric: fw.yAxisSourceMetric,
      quadrantRulesJson: fw.quadrantRules,
      version: fw.version,
      status: 'ACTIVE',
    }).onConflictDoNothing();
  }

  // 4. Use case templates
  console.log('Seeding use case templates...');
  for (const uc of useCaseData) {
    await db.insert(useCaseTemplates).values({
      id: uc.id,
      title: uc.title,
      description: uc.description,
      industry: uc.industry,
      valueChainStage: uc.valueChainStage,
      businessFunction: uc.businessFunction,
      aiPattern: uc.aiPattern,
      valueDriver: uc.valueDriver,
      complexity: uc.complexity,
      dataRequirementsJson: uc.dataRequirements ?? [],
      recommendedEnablersJson: uc.recommendedEnablers ?? [],
      valueHypothesis: uc.valueHypothesis,
      version: '1.0.0',
    }).onConflictDoNothing();
  }

  // 5. Calculator templates
  console.log('Seeding calculator templates...');
  for (const ct of calculatorData) {
    await db.insert(calculatorTemplates).values({
      id: ct.id,
      name: ct.name,
      type: ct.type,
      inputsSchemaJson: ct.inputsSchema,
      formulaJson: ct.formula,
      assumptionsJson: ct.assumptions ?? [],
      outputSchemaJson: ct.outputSchema,
      version: '1.0.0',
    }).onConflictDoNothing();
  }

  // 6. Risk models
  console.log('Seeding risk models...');
  for (const rm of riskModelData) {
    await db.insert(riskModels).values({
      id: rm.id,
      name: rm.name,
      version: '1.0.0',
      riskFactorsJson: rm.riskFactors,
    }).onConflictDoNothing();
  }

  // 7. Value chain maps
  console.log('Seeding value chain maps...');
  for (const vc of valueChainData) {
    await db.insert(valueChainMaps).values({
      id: vc.id,
      industry: vc.industry,
      companyType: vc.companyType,
      version: '1.0.0',
      stagesJson: vc.stages,
    }).onConflictDoNothing();
  }

  console.log('✅ Seed complete.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
```

---

## D.6 Task D5 — Audit Log Service

**Acceptance criteria:** Every mutation route calls `logAuditEvent()`; audit_logs table records are created.

### `lib/utils/audit.ts`

```typescript
import { getDb } from '@/lib/db';
import { auditLogs } from '@/db/schema';
import { nanoid } from 'nanoid';
import type { AuthContext } from '@/lib/auth';

export type AuditAction =
  | 'ENGAGEMENT_CREATED'    | 'ENGAGEMENT_UPDATED'    | 'ENGAGEMENT_DELETED'
  | 'CLIENT_CREATED'        | 'CLIENT_UPDATED'
  | 'STAKEHOLDER_ADDED'     | 'STAKEHOLDER_REMOVED'
  | 'ASSESSMENT_LAUNCHED'   | 'ASSESSMENT_SUBMITTED'
  | 'MATURITY_SCORED'
  | 'FRAMEWORK_EVALUATED'
  | 'AI_GENERATION_RUN'
  | 'ARTIFACT_APPROVED'     | 'ARTIFACT_REJECTED'     | 'ARTIFACT_REVISED'
  | 'REPORT_GENERATED'      | 'REPORT_EXPORTED'
  | 'BLUEPRINT_APPROVED'
  | 'USE_CASE_CREATED'      | 'USE_CASE_VALIDATED'
  | 'BUSINESS_CASE_CREATED'
  | 'RISK_ANALYSIS_RUN'
  | 'SIMULATION_CREATED'
  | 'USER_ROLE_CHANGED'
  | 'TEMPLATE_UPDATED'
  | 'USER_LOGIN'
  | 'PERMISSION_DENIED';

export async function logAuditEvent({
  action,
  entityType,
  entityId,
  ctx,
  before,
  after,
  requestId,
  ipAddress,
}: {
  action: AuditAction;
  entityType: string;
  entityId: string;
  ctx: AuthContext;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  requestId?: string;
  ipAddress?: string;
}) {
  try {
    const db = getDb();
    await db.insert(auditLogs).values({
      id: nanoid(),
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      entityType,
      entityId,
      action,
      beforeJson: before,
      afterJson: after,
      requestId,
      ipAddress,
    });
  } catch (err) {
    // Audit log failure must never crash the primary operation
    console.error('[AuditLog] Failed to write audit event:', err);
  }
}
```

---

## D.7 Task D6 — Dashboard Scaffold

**Acceptance criteria:** Authenticated users see the dashboard at `/dashboard`; unauthenticated users are redirected to `/sign-in`.

### `app/dashboard/page.tsx`

```tsx
import { resolveAuthContext } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function DashboardPage() {
  const ctx = await resolveAuthContext().catch(() => null);
  if (!ctx) redirect('/sign-in');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back. Select an engagement to continue or create a new one.
        </p>
      </div>
      {/* EngagementSummaryGrid rendered here in Sprint 1 */}
      <div className="rounded-lg border border-dashed p-12 text-center">
        <p className="text-muted-foreground">No engagements yet.</p>
        <a href="/engagements/new" className="mt-4 inline-block text-brand hover:underline">
          Create your first engagement →
        </a>
      </div>
    </div>
  );
}
```

### `app/dashboard/loading.tsx`

```tsx
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
```

---

## D.8 Task D7 — `lib/ai/index.ts` — AI Generation Wrapper

**Acceptance criteria:** `generateStructuredOutput()` callable from any agent runner; uses correct model per agent type; saves AiArtifact record.

```typescript
// lib/ai/index.ts
import { generateObject } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createOpenAI } from '@ai-sdk/openai';
import { z } from 'zod';
import { nanoid } from 'nanoid';
import { createHash } from 'crypto';
import { getDb } from '@/lib/db';
import { aiArtifacts } from '@/db/schema';
import { MODEL_CONFIG, type AgentId } from './models';

const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY! });

export type GenerateOptions<TOutput> = {
  agentId: AgentId;
  engagementId: string;
  tenantId: string;
  input: Record<string, unknown>;
  outputSchema: z.ZodType<TOutput>;
  systemPrompt: string;
  artifactType: string;
};

export async function generateStructuredOutput<TOutput>({
  agentId,
  engagementId,
  tenantId,
  input,
  outputSchema,
  systemPrompt,
  artifactType,
}: GenerateOptions<TOutput>): Promise<{ output: TOutput; artifactId: string }> {
  const config = MODEL_CONFIG[agentId];
  const inputHash = createHash('sha256').update(JSON.stringify(input)).digest('hex').slice(0, 16);

  const model = config.provider === 'anthropic'
    ? anthropic(config.model)
    : openai(config.model);

  let result: { object: TOutput };
  try {
    result = await generateObject({
      model,
      schema: outputSchema,
      system: systemPrompt,
      prompt: JSON.stringify(input),
      maxTokens: config.maxTokens,
      temperature: config.temperature,
    });
  } catch (err) {
    throw new AgentGenerationError(agentId, String(err));
  }

  // Post-generation Zod validation (defensive)
  const validated = outputSchema.parse(result.object);

  // Save AI artifact
  const db = getDb();
  const artifactId = nanoid();
  await db.insert(aiArtifacts).values({
    id: artifactId,
    engagementId,
    tenantId,
    agentId,
    artifactType: artifactType as any,
    inputHash,
    outputJson: validated as Record<string, unknown>,
    confidenceScore: (validated as any).confidence_score ?? 0.7,
    evidenceRefsJson: (validated as any).evidence_refs ?? [],
    assumptionsJson: (validated as any).assumptions ?? [],
    status: 'GENERATED',
    version: '1',
  });

  return { output: validated, artifactId };
}

export class AgentGenerationError extends Error {
  readonly code = 'AGENT_GENERATION_FAILED';
  constructor(agentId: string, cause: string) {
    super(`Agent ${agentId} failed: ${cause}`);
    this.name = 'AgentGenerationError';
  }
}
```

### `lib/ai/models.ts`

```typescript
export type AgentId =
  | 'orchestrator'
  | 'engagement-intake'
  | 'assessment-guidance'
  | 'maturity-interpretation'
  | 'workshop-synthesis'
  | 'use-case-discovery'
  | 'hotspots-whitespaces'
  | 'prioritization'
  | 'business-case'
  | 'risk-of-inaction'
  | 'simulation'
  | 'blueprint'
  | 'report';

type ModelConfig = {
  provider: 'anthropic' | 'openai';
  model: string;
  temperature: number;
  maxTokens: number;
  retryOnSchemaFailure: number;  // number of retry attempts
};

export const MODEL_CONFIG: Record<AgentId, ModelConfig> = {
  // Interpretation and narrative agents — use Claude for nuanced language
  'maturity-interpretation': { provider: 'anthropic', model: 'claude-3-5-sonnet-20241022', temperature: 0.2, maxTokens: 4096, retryOnSchemaFailure: 2 },
  'workshop-synthesis':       { provider: 'anthropic', model: 'claude-3-5-sonnet-20241022', temperature: 0.3, maxTokens: 4096, retryOnSchemaFailure: 2 },
  'business-case':            { provider: 'anthropic', model: 'claude-3-5-sonnet-20241022', temperature: 0.1, maxTokens: 4096, retryOnSchemaFailure: 2 },
  'risk-of-inaction':         { provider: 'anthropic', model: 'claude-3-5-sonnet-20241022', temperature: 0.2, maxTokens: 4096, retryOnSchemaFailure: 2 },
  'report':                   { provider: 'anthropic', model: 'claude-3-5-sonnet-20241022', temperature: 0.2, maxTokens: 8192, retryOnSchemaFailure: 2 },
  'blueprint':                { provider: 'anthropic', model: 'claude-3-5-sonnet-20241022', temperature: 0.2, maxTokens: 6144, retryOnSchemaFailure: 2 },

  // Structured extraction agents — use GPT-4o for schema compliance
  'use-case-discovery':       { provider: 'openai', model: 'gpt-4o', temperature: 0.2, maxTokens: 4096, retryOnSchemaFailure: 3 },
  'hotspots-whitespaces':     { provider: 'openai', model: 'gpt-4o', temperature: 0.2, maxTokens: 2048, retryOnSchemaFailure: 2 },
  'prioritization':           { provider: 'openai', model: 'gpt-4o', temperature: 0.1, maxTokens: 2048, retryOnSchemaFailure: 2 },
  'simulation':               { provider: 'openai', model: 'gpt-4o', temperature: 0.1, maxTokens: 2048, retryOnSchemaFailure: 2 },
  'engagement-intake':        { provider: 'openai', model: 'gpt-4o', temperature: 0.3, maxTokens: 2048, retryOnSchemaFailure: 2 },
  'assessment-guidance':      { provider: 'openai', model: 'gpt-4o', temperature: 0.4, maxTokens: 1024, retryOnSchemaFailure: 1 },
  'orchestrator':             { provider: 'openai', model: 'gpt-4o', temperature: 0.0, maxTokens: 1024, retryOnSchemaFailure: 1 },
};
```

---

## D.9 Phase 0 Done Criteria

- [ ] `npm run dev` starts without errors
- [ ] `/sign-in` and `/sign-up` routes work via Clerk
- [ ] Authenticated user reaches `/dashboard`
- [ ] `npm run db:migrate` runs without errors; all tables exist in Neon
- [ ] `npm run db:seed` loads all seed data; `SELECT COUNT(*) FROM maturity_bands` returns 4
- [ ] `npm run typecheck` passes with zero errors
- [ ] `npm run lint` passes with zero errors
- [ ] Sidebar navigation renders all links
- [ ] Audit log service test: calling `logAuditEvent()` writes a row to `audit_logs`
- [ ] No secrets committed to version control
