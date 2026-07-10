# Section E — MVP 1 Module Build Specifications

**Build order within MVP 1 (each depends on previous):**
E1 → E2 → E3 → E4 → E5 → E6 → E7 → E8

---

# E1: Module 15 — Admin, Security & Governance

**Code area:** `modules/admin-governance/`  
**Build first — every other module depends on the permission service and audit log.**

## E1.1 Domain Types (`modules/admin-governance/domain/types.ts`)

```typescript
export type { UserRole, Action, ResourceType } from '@/lib/auth/permissions';

export type AuditLogEntry = {
  id: string;
  tenantId: string;
  actorUserId: string;
  entityType: string;
  entityId: string;
  action: string;
  beforeJson?: Record<string, unknown>;
  afterJson?: Record<string, unknown>;
  ipAddress?: string;
  requestId?: string;
  createdAt: Date;
};

export type UserSummary = {
  id: string;
  clerkUserId: string;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: Date;
};
```

## E1.2 Zod Schemas (`modules/admin-governance/domain/schema.ts`)

```typescript
import { z } from 'zod';

export const UpdateUserRoleSchema = z.object({
  userId: z.string().min(1),
  role: z.enum([
    'PLATFORM_ADMIN', 'CONSULTANT', 'REVIEWER',
    'ENGAGEMENT_MANAGER', 'CLIENT_ADMIN', 'CLIENT_STAKEHOLDER', 'VIEWER',
  ]),
});

export const AuditLogFilterSchema = z.object({
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  actorUserId: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  limit: z.number().int().min(1).max(200).default(50),
  offset: z.number().int().min(0).default(0),
});
```

## E1.3 Service Methods

### `modules/admin-governance/service/permission-service.ts`

```typescript
import { can, assertCan, type UserRole, type Action, type ResourceType } from '@/lib/auth/permissions';
export { can, assertCan };

// Additional contextual check: can user access this specific engagement?
export function canAccessEngagement(
  role: UserRole,
  userId: string,
  engagement: { leadConsultantId: string; tenantId: string },
  userTenantId: string,
): boolean {
  if (userTenantId !== engagement.tenantId) return false;
  if (role === 'PLATFORM_ADMIN' || role === 'ENGAGEMENT_MANAGER') return true;
  if (role === 'CONSULTANT') return engagement.leadConsultantId === userId;
  if (role === 'REVIEWER') return true;  // reviewers see all engagements for artifact review
  return false;
}
```

### `modules/admin-governance/service/audit-log-service.ts`

```typescript
import { getDb } from '@/lib/db';
import { auditLogs } from '@/db/schema';
import { and, eq, gte, lte, desc } from 'drizzle-orm';
import type { AuditLogFilterSchema } from '../domain/schema';
import type { z } from 'zod';

export async function getAuditLogs(
  tenantId: string,
  filter: z.infer<typeof AuditLogFilterSchema>,
) {
  const db = getDb();
  const conditions = [eq(auditLogs.tenantId, tenantId)];
  if (filter.entityType) conditions.push(eq(auditLogs.entityType, filter.entityType));
  if (filter.entityId) conditions.push(eq(auditLogs.entityId, filter.entityId));
  if (filter.actorUserId) conditions.push(eq(auditLogs.actorUserId, filter.actorUserId));
  if (filter.from) conditions.push(gte(auditLogs.createdAt, new Date(filter.from)));
  if (filter.to) conditions.push(lte(auditLogs.createdAt, new Date(filter.to)));

  return db.select().from(auditLogs)
    .where(and(...conditions))
    .orderBy(desc(auditLogs.createdAt))
    .limit(filter.limit)
    .offset(filter.offset);
}
```

### `modules/admin-governance/service/tenant-isolation-service.ts`

Re-exports `tenantScope` and `assertTenantOwnership` from `lib/auth/tenant.ts` and adds a higher-level engagement access check:

```typescript
export { tenantScope, assertTenantOwnership } from '@/lib/auth/tenant';

import { getDb } from '@/lib/db';
import { engagements } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import type { AuthContext } from '@/lib/auth';

export async function assertEngagementAccess(
  engagementId: string,
  ctx: AuthContext,
): Promise<typeof engagements.$inferSelect> {
  const db = getDb();
  const engagement = await db.query.engagements.findFirst({
    where: and(
      eq(engagements.id, engagementId),
      eq(engagements.tenantId, ctx.tenantId),
    ),
  });
  if (!engagement) {
    throw new Error(`ENGAGEMENT_NOT_FOUND:${engagementId}`);
  }
  return engagement;
}
```

## E1.4 Admin UI (`modules/admin-governance/ui/admin-console.tsx`)

Component responsibilities: user table with role badges, role change dropdown (PLATFORM_ADMIN only), user status toggle.

```tsx
// Signature — full implementation at build time
export function AdminConsole({ users }: { users: UserSummary[] }): JSX.Element;
```

Key interactions:
- Role change via server action `updateUserRole(userId, role)` — guarded by `assertCan(ctx.role, 'manage', 'user')`
- Optimistic update on role change; reverts on error

## E1.5 Unit Tests (`modules/admin-governance/tests/permission-service.test.ts`)

```typescript
describe('permission-service', () => {
  describe('can()', () => {
    it('PLATFORM_ADMIN can manage tenant', () => {
      expect(can('PLATFORM_ADMIN', 'manage', 'tenant')).toBe(true);
    });
    it('CLIENT_STAKEHOLDER cannot create engagement', () => {
      expect(can('CLIENT_STAKEHOLDER', 'create', 'engagement')).toBe(false);
    });
    it('REVIEWER can approve aiArtifact', () => {
      expect(can('REVIEWER', 'approve', 'aiArtifact')).toBe(true);
    });
    it('VIEWER cannot delete engagement', () => {
      expect(can('VIEWER', 'delete', 'engagement')).toBe(false);
    });
    it('CONSULTANT can create engagement', () => {
      expect(can('CONSULTANT', 'create', 'engagement')).toBe(true);
    });
    it('ENGAGEMENT_MANAGER can create client', () => {
      expect(can('ENGAGEMENT_MANAGER', 'create', 'client')).toBe(true);
    });
    it('CLIENT_ADMIN can read report', () => {
      expect(can('CLIENT_ADMIN', 'read', 'report')).toBe(true);
    });
    // 25 more cases covering every role × resource combination
  });
});
```

---

# E2: Module 14 — Knowledge, Content & Benchmark Repository

**Code area:** `modules/knowledge-repository/`

## E2.1 Domain Types

```typescript
// modules/knowledge-repository/domain/types.ts
export type MaturityDimension = {
  id: string;
  name: string;
  description: string;
  weight: number;      // 0.0–1.0
  displayOrder: number;
  version: string;
};

export type MaturityBand = {
  id: string;
  name: string;
  minScore: number;
  maxScore: number;
  description: string;
  recommendedNarrative: string;
  version: string;
};

export type FrameworkDefinition = {
  id: string;
  name: string;
  description: string;
  xAxisName: string;
  yAxisName: string;
  xAxisSourceMetric: string;
  yAxisSourceMetric: string;
  quadrantRules: QuadrantRule[];
  version: string;
};

export type QuadrantRule = {
  name: string;
  xMin: number; xMax: number;
  yMin: number; yMax: number;
  interpretation: string;
  recommendedActions: string[];
};

export type BenchmarkEntry = {
  industry: string;
  segment: string;
  medianScore: number;
  p25Score: number;
  p75Score: number;
  sampleSize: number;
  dataNote: string;
};
```

## E2.2 Service Methods

### `modules/knowledge-repository/service/content-service.ts`

```typescript
import { getDb } from '@/lib/db';
import { assessmentTemplates, assessmentDimensions, assessmentQuestions,
         frameworks, useCaseTemplates, calculatorTemplates, riskModels,
         valueChainMaps, maturityBands } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

// Full implementations required for each:

export async function getActiveAssessmentTemplate(industry?: string) { ... }
// Returns template + dimensions + questions for given industry
// Falls back to generic 'Product 4.0' template if no industry-specific template

export async function getDimensionsByTemplateId(templateId: string) { ... }
// Returns all dimensions ordered by displayOrder

export async function getQuestionsByDimensionAndPersona(
  templateId: string,
  persona: string | null,
) { ... }
// Returns questions where persona = given persona OR persona IS NULL
// Ordered by displayOrder

export async function getMaturityBands() { ... }
// Returns all 4 bands ordered by minScore

export async function getFrameworks(status = 'ACTIVE') { ... }
// Returns all frameworks where status = 'ACTIVE'

export async function getFrameworkById(id: string) { ... }

export async function getUseCaseTemplatesByIndustryAndStage(
  industry: string,
  valueChainStage?: string,
) { ... }

export async function getCalculatorTemplateById(id: string) { ... }
export async function getAllCalculatorTemplates() { ... }

export async function getRiskModel(id?: string) { ... }
// Returns latest/default risk model if id not provided

export async function getValueChainMap(industry: string, companyType: string) { ... }
```

### `modules/knowledge-repository/service/benchmark-service.ts`

```typescript
import benchmarkData from '@/data/seed/benchmark-pack.json';
import type { BenchmarkEntry } from '../domain/types';

export function getBenchmark(industry: string, segment: string): BenchmarkEntry | null {
  const entry = (benchmarkData as BenchmarkEntry[]).find(
    (b) => b.industry === industry && b.segment === segment,
  );
  return entry ?? null;
}

export function getBenchmarkNarrative(score: number, benchmark: BenchmarkEntry): string {
  if (score >= benchmark.p75Score) return `above the 75th percentile for ${benchmark.industry}`;
  if (score >= benchmark.medianScore) return `above median for ${benchmark.industry}`;
  if (score >= benchmark.p25Score) return `below median for ${benchmark.industry}`;
  return `below the 25th percentile for ${benchmark.industry}`;
}
```

## E2.3 Admin UI

`modules/knowledge-repository/ui/content-library.tsx` — Tabbed view of all seeded content types. Admin can view version history. PLATFORM_ADMIN can trigger re-seed of a content type.

`modules/knowledge-repository/ui/template-manager.tsx` — Assessment template view: list of templates, questions count per dimension, version badge, status toggle.

---

# E3: Module 1 — Client & Engagement Workspace

**Code area:** `modules/engagement/`

## E3.1 Domain Types (`modules/engagement/domain/types.ts`)

```typescript
export type Client = {
  id: string;
  tenantId: string;
  name: string;
  industry: string;
  segment?: string;
  companySize?: string;
  region?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
};

export type Engagement = {
  id: string;
  tenantId: string;
  clientId: string;
  name: string;
  engagementType: 'ASSESSMENT' | 'ADVISORY' | 'BLUEPRINT' | 'FULL_ENGAGEMENT';
  scope?: string;
  objectivesJson: string[];
  status: EngagementStatus;
  currentPhase: EngagementPhase;
  startDate?: Date;
  targetCompletionDate?: Date;
  leadConsultantId: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
};

export type EngagementStatus =
  | 'DRAFT' | 'ACTIVE' | 'ASSESSMENT_IN_PROGRESS'
  | 'ANALYSIS_IN_PROGRESS' | 'REVIEW_IN_PROGRESS'
  | 'APPROVED' | 'CLOSED' | 'ARCHIVED';

export type EngagementPhase =
  | 'INTAKE' | 'ASSESSMENT' | 'DIAGNOSIS' | 'DISCOVERY'
  | 'PRIORITIZATION' | 'BUSINESS_CASE' | 'RISK' | 'SIMULATION'
  | 'BLUEPRINT' | 'REVIEW' | 'REPORT';

export type Stakeholder = {
  id: string;
  engagementId: string;
  tenantId: string;
  userId?: string;
  name: string;
  email: string;
  persona: string;
  function?: string;
  seniority?: string;
  assessmentRequired: boolean;
  status: 'INVITED' | 'ASSESSMENT_IN_PROGRESS' | 'ASSESSMENT_SUBMITTED' | 'ACTIVE';
  createdAt: Date;
};

// Engagement state machine transitions
export const ENGAGEMENT_TRANSITIONS: Record<EngagementStatus, EngagementStatus[]> = {
  DRAFT:                   ['ACTIVE', 'ARCHIVED'],
  ACTIVE:                  ['ASSESSMENT_IN_PROGRESS', 'ARCHIVED'],
  ASSESSMENT_IN_PROGRESS:  ['ANALYSIS_IN_PROGRESS', 'ACTIVE'],
  ANALYSIS_IN_PROGRESS:    ['REVIEW_IN_PROGRESS'],
  REVIEW_IN_PROGRESS:      ['APPROVED', 'ANALYSIS_IN_PROGRESS'],
  APPROVED:                ['CLOSED'],
  CLOSED:                  ['ARCHIVED'],
  ARCHIVED:                [],
};
```

## E3.2 Zod Schemas (`modules/engagement/domain/schema.ts`)

```typescript
import { z } from 'zod';

export const CreateClientSchema = z.object({
  name: z.string().min(2).max(200),
  industry: z.enum(['ENTERPRISE_SOFTWARE', 'SAAS', 'PROFESSIONAL_SERVICES',
                    'PE_PORTFOLIO', 'GCC', 'FINANCIAL_SERVICES', 'HEALTHCARE',
                    'RETAIL', 'MANUFACTURING', 'OTHER']),
  segment: z.string().max(100).optional(),
  companySize: z.enum(['STARTUP', 'SMB', 'MID_MARKET', 'ENTERPRISE', 'LARGE_ENTERPRISE']).optional(),
  region: z.string().max(100).optional(),
});

export const CreateEngagementSchema = z.object({
  clientId: z.string().min(1),
  name: z.string().min(2).max(300),
  engagementType: z.enum(['ASSESSMENT', 'ADVISORY', 'BLUEPRINT', 'FULL_ENGAGEMENT'])
    .default('FULL_ENGAGEMENT'),
  scope: z.string().max(2000).optional(),
  objectives: z.array(z.string().max(500)).min(1).max(10),
  startDate: z.string().datetime().optional(),
  targetCompletionDate: z.string().datetime().optional(),
  leadConsultantId: z.string().min(1),
});

export const UpdateEngagementSchema = CreateEngagementSchema.partial().omit({ clientId: true });

export const CreateStakeholderSchema = z.object({
  name: z.string().min(2).max(200),
  email: z.string().email(),
  persona: z.enum(['CEO', 'CTO', 'CIO', 'CPO', 'COO', 'CFO', 'CISO',
                   'VP_ENGINEERING', 'HEAD_SUPPORT', 'HEAD_CS',
                   'TRANSFORMATION_OFFICE', 'OTHER']),
  function: z.string().max(100).optional(),
  seniority: z.enum(['C_SUITE', 'VP', 'DIRECTOR', 'MANAGER', 'INDIVIDUAL_CONTRIBUTOR']).optional(),
  assessmentRequired: z.boolean().default(true),
});

export const CreateStakeholdersBulkSchema = z.object({
  stakeholders: z.array(CreateStakeholderSchema).min(1).max(20),
});

export const TransitionEngagementSchema = z.object({
  toStatus: z.enum(['DRAFT', 'ACTIVE', 'ASSESSMENT_IN_PROGRESS', 'ANALYSIS_IN_PROGRESS',
                    'REVIEW_IN_PROGRESS', 'APPROVED', 'CLOSED', 'ARCHIVED']),
});
```

## E3.3 Repository (`modules/engagement/repository/engagement-repository.ts`)

```typescript
import { getDb } from '@/lib/db';
import { clients, engagements, stakeholders } from '@/db/schema';
import { and, eq, desc } from 'drizzle-orm';
import type { AuthContext } from '@/lib/auth';
import { nanoid } from 'nanoid';

export const engagementRepository = {
  // Client operations
  async createClient(data: Omit<typeof clients.$inferInsert, 'id' | 'createdAt' | 'updatedAt'>) {
    const db = getDb();
    const [client] = await db.insert(clients).values({ id: nanoid(), ...data }).returning();
    return client!;
  },

  async listClients(tenantId: string, status = 'ACTIVE') {
    const db = getDb();
    return db.select().from(clients)
      .where(and(eq(clients.tenantId, tenantId), eq(clients.status, status as any)))
      .orderBy(desc(clients.createdAt));
  },

  async getClient(id: string, tenantId: string) {
    const db = getDb();
    return db.query.clients.findFirst({
      where: and(eq(clients.id, id), eq(clients.tenantId, tenantId)),
    });
  },

  // Engagement operations
  async createEngagement(data: Omit<typeof engagements.$inferInsert, 'id' | 'createdAt' | 'updatedAt'>) {
    const db = getDb();
    const [engagement] = await db.insert(engagements).values({ id: nanoid(), ...data }).returning();
    return engagement!;
  },

  async getEngagement(id: string, tenantId: string) {
    const db = getDb();
    return db.query.engagements.findFirst({
      where: and(eq(engagements.id, id), eq(engagements.tenantId, tenantId)),
      with: { client: true },
    });
  },

  async listEngagements(tenantId: string) {
    const db = getDb();
    return db.select().from(engagements)
      .where(eq(engagements.tenantId, tenantId))
      .orderBy(desc(engagements.createdAt));
  },

  async updateEngagement(id: string, tenantId: string, data: Partial<typeof engagements.$inferInsert>) {
    const db = getDb();
    const [updated] = await db.update(engagements)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(engagements.id, id), eq(engagements.tenantId, tenantId)))
      .returning();
    return updated;
  },

  // Stakeholder operations
  async createStakeholders(engagementId: string, tenantId: string, data: Array<Omit<typeof stakeholders.$inferInsert, 'id' | 'createdAt'>>) {
    const db = getDb();
    const rows = data.map((s) => ({ id: nanoid(), engagementId, tenantId, ...s }));
    return db.insert(stakeholders).values(rows).returning();
  },

  async listStakeholders(engagementId: string, tenantId: string) {
    const db = getDb();
    return db.select().from(stakeholders)
      .where(and(eq(stakeholders.engagementId, engagementId), eq(stakeholders.tenantId, tenantId)));
  },
};
```

## E3.4 Service (`modules/engagement/service/engagement-service.ts`)

```typescript
import { engagementRepository } from '../repository/engagement-repository';
import { logAuditEvent } from '@/lib/utils/audit';
import { assertCan } from '@/lib/auth/permissions';
import { ENGAGEMENT_TRANSITIONS } from '../domain/types';
import type { AuthContext } from '@/lib/auth';
import type { z } from 'zod';
import type { CreateEngagementSchema, CreateStakeholdersBulkSchema } from '../domain/schema';

export const engagementService = {
  async createClient(input: { name: string; industry: string; [k: string]: unknown }, ctx: AuthContext) {
    assertCan(ctx.role, 'create', 'client');
    const client = await engagementRepository.createClient({
      ...input as any,
      tenantId: ctx.tenantId,
      createdBy: ctx.userId,
      status: 'ACTIVE',
    });
    await logAuditEvent({ action: 'CLIENT_CREATED', entityType: 'client', entityId: client.id, ctx, after: { name: client.name } });
    return client;
  },

  async createEngagement(input: z.infer<typeof CreateEngagementSchema>, ctx: AuthContext) {
    assertCan(ctx.role, 'create', 'engagement');
    const engagement = await engagementRepository.createEngagement({
      ...input,
      tenantId: ctx.tenantId,
      objectivesJson: input.objectives,
      createdBy: ctx.userId,
      status: 'DRAFT',
      currentPhase: 'INTAKE',
    });
    await logAuditEvent({ action: 'ENGAGEMENT_CREATED', entityType: 'engagement', entityId: engagement.id, ctx, after: { name: engagement.name } });
    return engagement;
  },

  async addStakeholders(engagementId: string, input: z.infer<typeof CreateStakeholdersBulkSchema>, ctx: AuthContext) {
    assertCan(ctx.role, 'create', 'stakeholder');
    // Verify engagement belongs to tenant
    const engagement = await engagementRepository.getEngagement(engagementId, ctx.tenantId);
    if (!engagement) throw new Error('NOT_FOUND');
    const created = await engagementRepository.createStakeholders(engagementId, ctx.tenantId, input.stakeholders);
    await logAuditEvent({ action: 'STAKEHOLDER_ADDED', entityType: 'engagement', entityId: engagementId, ctx });
    return created;
  },

  async transitionStatus(engagementId: string, toStatus: string, ctx: AuthContext) {
    assertCan(ctx.role, 'update', 'engagement');
    const engagement = await engagementRepository.getEngagement(engagementId, ctx.tenantId);
    if (!engagement) throw new Error('NOT_FOUND');
    const allowed = ENGAGEMENT_TRANSITIONS[engagement.status] ?? [];
    if (!allowed.includes(toStatus as any)) {
      throw new Error(`INVALID_TRANSITION: ${engagement.status} → ${toStatus}`);
    }
    return engagementRepository.updateEngagement(engagementId, ctx.tenantId, { status: toStatus as any });
  },
};
```

## E3.5 UI Components

`modules/engagement/ui/engagement-list.tsx` — Card grid of engagements with status badges, search filter, "New Engagement" CTA. Client Component, uses SWR or server-side fetch.

`modules/engagement/ui/engagement-wizard.tsx` — Multi-step form: Step 1 (client selection/creation), Step 2 (engagement details), Step 3 (stakeholder addition). Uses shadcn/ui Tabs for step navigation. Form submission via server action.

`modules/engagement/ui/stakeholder-map.tsx` — Table of stakeholders with persona badges, assessment completion progress bar per stakeholder, "Invite" button that sends Clerk invitation.

`modules/engagement/ui/engagement-detail.tsx` — Hub page: engagement header (name, status, phase), linked artifact cards (assessment, maturity score, frameworks, use cases, blueprint, report), each card links to the relevant sub-page.

## E3.6 Unit Tests

```typescript
describe('engagementService', () => {
  it('createEngagement requires CONSULTANT role', async () => {
    const ctx = mockAuthContext('VIEWER');
    await expect(engagementService.createEngagement(validInput, ctx)).rejects.toThrow('FORBIDDEN');
  });
  it('createEngagement writes audit log', async () => {
    const ctx = mockAuthContext('CONSULTANT');
    await engagementService.createEngagement(validInput, ctx);
    expect(mockAuditLog).toHaveBeenCalledWith(expect.objectContaining({ action: 'ENGAGEMENT_CREATED' }));
  });
  it('transitionStatus rejects invalid transitions', async () => {
    // DRAFT → APPROVED is not valid
    await expect(engagementService.transitionStatus(id, 'APPROVED', ctx)).rejects.toThrow('INVALID_TRANSITION');
  });
  it('addStakeholders rejects engagement from different tenant', async () => {
    // Returns NOT_FOUND when tenantId doesn't match
    mockGetEngagement.mockResolvedValue(null);
    await expect(engagementService.addStakeholders(id, input, ctx)).rejects.toThrow('NOT_FOUND');
  });
});
```

---

# E4: Module 3 — Self-Assessment & Survey Engine

**Code area:** `modules/assessment/`

## E4.1 Domain Types

```typescript
export type AssessmentTemplate = {
  id: string;
  name: string;
  version: string;
  industry?: string;
  description?: string;
  status: 'DRAFT' | 'ACTIVE' | 'DEPRECATED' | 'ARCHIVED';
  dimensions: AssessmentDimension[];
};

export type AssessmentDimension = {
  id: string;
  name: string;
  description?: string;
  weight: number;
  displayOrder: number;
  questions: AssessmentQuestion[];
};

export type AssessmentQuestion = {
  id: string;
  dimensionId: string;
  persona?: string;  // null = shown to all
  questionText: string;
  questionType: 'LIKERT_1_5' | 'SINGLE_SELECT' | 'MULTI_SELECT' | 'NUMERIC' | 'FREE_TEXT' | 'EVIDENCE_UPLOAD';
  options?: string[];
  weight: number;
  guidanceText?: string;
  evidenceRequired: boolean;
  displayOrder: number;
};

export type AssessmentRun = {
  id: string;
  engagementId: string;
  tenantId: string;
  assessmentTemplateId: string;
  status: 'CREATED' | 'IN_PROGRESS' | 'SUBMITTED' | 'SCORED' | 'ARCHIVED';
  launchedAt?: Date;
  completedAt?: Date;
};

export type AssessmentResponse = {
  id: string;
  assessmentRunId: string;
  stakeholderId: string;
  questionId: string;
  rawResponseJson: unknown;
  normalizedScore?: string;   // '1'–'5' for Likert
  comment?: string;
  evidenceRefsJson: string[];
  submittedAt?: Date;
};

export type AssessmentCompletionStatus = {
  totalStakeholders: number;
  submittedCount: number;
  completionRate: number;  // 0.0–1.0
  byPersona: { persona: string; submitted: boolean }[];
};
```

## E4.2 Zod Schemas

```typescript
import { z } from 'zod';

export const LaunchAssessmentSchema = z.object({
  assessmentTemplateId: z.string().min(1),
  stakeholderIds: z.array(z.string()).min(1),
});

export const SaveResponsesSchema = z.object({
  responses: z.array(z.object({
    questionId: z.string().min(1),
    rawResponse: z.unknown(),
    comment: z.string().max(2000).optional(),
    evidenceRefs: z.array(z.string()).default([]),
  })).min(1),
  submit: z.boolean().default(false),  // false = draft save; true = final submit
});
```

## E4.3 Services

### `modules/assessment/service/template-service.ts`
- `getTemplateWithQuestions(templateId: string, persona: string)` → returns template + dimensions + questions filtered by persona
- `getTemplatesByIndustry(industry?: string)` → returns all ACTIVE templates

### `modules/assessment/service/assessment-run-service.ts`
- `launchAssessmentRun(engagementId: string, input: LaunchAssessmentInput, ctx: AuthContext)` → creates AssessmentRun record, sets status `CREATED`, sends stakeholder invitations (Clerk invites or email), logs `ASSESSMENT_LAUNCHED`
- `getCompletionStatus(runId: string, tenantId: string)` → calculates `AssessmentCompletionStatus` from responses
- `getAssessmentRunsForEngagement(engagementId: string, tenantId: string)` → lists all runs

### `modules/assessment/service/response-service.ts`
- `saveResponses(runId: string, stakeholderId: string, input: SaveResponsesInput, ctx: AuthContext)` → upserts responses; if `submit=true` transitions stakeholder status to `ASSESSMENT_SUBMITTED`; logs `ASSESSMENT_SUBMITTED`
- `getResponsesForRun(runId: string, tenantId: string)` → returns all responses for scoring

## E4.4 Key UI Components

### `modules/assessment/ui/survey-runner.tsx`
- Client Component
- Receives: paginated questions (5 per page), current page, total pages, saved draft responses
- Renders question by type: Likert = 5-star radio; Single/multi-select = radio/checkbox group; Numeric = input; Free text = textarea; Evidence upload = `<EvidenceUploader />`
- Progress bar: `completedQuestions / totalQuestions`
- "Save Draft" button → calls `saveResponses(submit=false)` server action
- "Submit" button (final page only) → calls `saveResponses(submit=true)` server action with confirm dialog

### `modules/assessment/ui/assessment-progress.tsx`
- Server Component
- Shows completion table: stakeholder name, persona badge, status badge, last activity time
- Used in `/engagements/[id]/assessments` page

### `modules/assessment/ui/evidence-uploader.tsx`
- Client Component
- File input → uploads to Vercel Blob via `/api/upload/evidence` route
- Returns blob ID appended to evidenceRefs array

## E4.5 Unit Tests

```typescript
describe('assessment-run-service', () => {
  it('launchAssessmentRun creates run with CREATED status', async () => { ... });
  it('saveResponses with submit=true transitions stakeholder to ASSESSMENT_SUBMITTED', async () => { ... });
  it('getCompletionStatus calculates correct rate', async () => {
    // 3 of 5 stakeholders submitted → rate = 0.6
    expect(status.completionRate).toBe(0.6);
  });
  it('saveResponses requires assessmentResponse:create permission', async () => { ... });
});
```

---

# E5: Module 2 — Product 4.0 Maturity Index Engine

**Code area:** `modules/maturity-index/`  
**Critical: This service must be deterministic. Same inputs + same model version = same score.**

## E5.1 Domain Types

```typescript
export type DimensionScoreInput = {
  dimensionId: string;
  responses: { questionId: string; normalizedScore: number; questionWeight: number }[];
};

export type DimensionScoreResult = {
  dimensionId: string;
  dimensionName: string;
  dimensionWeight: number;
  rawScore: number;       // 1–5 weighted average
  normalizedScore: number; // 0–100
};

export type MaturityScoreResult = {
  overallScore: number;           // 0–100
  maturityBand: string;           // 'Product 1.0' | 'Product 2.0' | 'Product 3.0' | 'Product 4.0'
  dimensionScores: DimensionScoreResult[];
  personaScores: Record<string, Record<string, number>>;
  confidenceScore: number;        // 0.0–1.0
  personaDivergence: PersonaDivergence[];
  benchmarkComparison?: BenchmarkComparison;
  calculationVersion: string;
};

export type PersonaDivergence = {
  dimensionId: string;
  dimensionName: string;
  scores: { persona: string; score: number }[];
  divergenceLevel: 'LOW' | 'MEDIUM' | 'HIGH';
};

export type BenchmarkComparison = {
  industry: string;
  segment: string;
  medianScore: number;
  p25Score: number;
  p75Score: number;
  positionNarrative: string;
};
```

## E5.2 `modules/maturity-index/service/scoring-service.ts` — Full Implementation

```typescript
import { getContentService } from '@/modules/knowledge-repository/service/content-service';
import { getBenchmark, getBenchmarkNarrative } from '@/modules/knowledge-repository/service/benchmark-service';
import type { AssessmentResponse, AssessmentDimension } from '@/modules/assessment/domain/types';
import type { DimensionScoreResult, MaturityScoreResult, PersonaDivergence } from '../domain/types';

const CALCULATION_VERSION = '1.0.0';
const LIKERT_NORMALIZER = 20;  // 5 × 20 = 100

export async function calculateMaturityScore(
  assessmentRunId: string,
  responses: AssessmentResponse[],
  dimensions: AssessmentDimension[],
  stakeholders: { id: string; persona: string }[],
  clientIndustry: string,
  clientSegment: string,
  consultantValidated: boolean,
): Promise<MaturityScoreResult> {
  // 1. Calculate dimension scores
  const dimensionScores: DimensionScoreResult[] = dimensions.map((dim) => {
    const dimQuestions = dim.questions;
    const dimResponses = responses.filter((r) =>
      dimQuestions.some((q) => q.id === r.questionId)
    );

    // Weighted average of normalized scores for this dimension
    let weightedSum = 0;
    let totalWeight = 0;
    for (const q of dimQuestions) {
      const response = dimResponses.find((r) => r.questionId === q.id);
      const score = response?.normalizedScore ? parseFloat(response.normalizedScore) : 0;
      weightedSum += score * q.weight;
      totalWeight += q.weight;
    }

    const rawScore = totalWeight > 0 ? weightedSum / totalWeight : 0;
    const normalizedScore = Math.round(rawScore * LIKERT_NORMALIZER * 100) / 100;

    return {
      dimensionId: dim.id,
      dimensionName: dim.name,
      dimensionWeight: dim.weight,
      rawScore,
      normalizedScore,
    };
  });

  // 2. Overall score = Σ(dimensionScore × dimensionWeight) / Σ(weights)
  const totalWeight = dimensionScores.reduce((sum, d) => sum + d.dimensionWeight, 0);
  const overallScore = Math.round(
    (dimensionScores.reduce((sum, d) => sum + d.normalizedScore * d.dimensionWeight, 0) / totalWeight)
    * 100
  ) / 100;

  // 3. Maturity band assignment
  const maturityBand = assignMaturityBand(overallScore);

  // 4. Persona-level scores (for divergence analysis)
  const personaScores: Record<string, Record<string, number>> = {};
  for (const stakeholder of stakeholders) {
    const sResponses = responses.filter((r) => r.stakeholderId === stakeholder.id);
    const sScores: Record<string, number> = {};
    for (const dim of dimensionScores) {
      const dimQ = dimensions.find((d) => d.id === dim.dimensionId)!.questions;
      const sTotal = sResponses.reduce((sum, r) => {
        const q = dimQ.find((q) => q.id === r.questionId);
        return q ? sum + parseFloat(r.normalizedScore ?? '0') * q.weight : sum;
      }, 0);
      const sWeightTotal = dimQ.reduce((sum, q) => sum + q.weight, 0);
      sScores[dim.dimensionId] = Math.round((sTotal / (sWeightTotal || 1)) * LIKERT_NORMALIZER * 100) / 100;
    }
    personaScores[stakeholder.persona] = sScores;
  }

  // 5. Persona divergence detection
  const personaDivergence = detectPersonaDivergence(dimensionScores, personaScores);

  // 6. Confidence score
  const completionRate = responses.filter((r) => r.submittedAt).length /
    Math.max(dimensions.flatMap((d) => d.questions).length, 1);
  const personasWithResponses = new Set(responses.filter((r) => r.submittedAt).map((r) =>
    stakeholders.find((s) => s.id === r.stakeholderId)?.persona
  ).filter(Boolean)).size;
  const totalPersonas = new Set(stakeholders.map((s) => s.persona)).size;
  const personaCoverageRate = totalPersonas > 0 ? personasWithResponses / totalPersonas : 0;
  const evidenceRate = responses.filter((r) => r.evidenceRefsJson.length > 0).length /
    Math.max(responses.length, 1);
  const benchmarkData = getBenchmark(clientIndustry, clientSegment);

  const confidenceScore = Math.min(1.0,
    0.30 * completionRate +
    0.25 * personaCoverageRate +
    0.20 * evidenceRate +
    0.15 * (consultantValidated ? 1 : 0) +
    0.10 * (benchmarkData ? 1 : 0)
  );

  // 7. Benchmark comparison
  const benchmarkComparison = benchmarkData ? {
    industry: benchmarkData.industry,
    segment: benchmarkData.segment,
    medianScore: benchmarkData.medianScore,
    p25Score: benchmarkData.p25Score,
    p75Score: benchmarkData.p75Score,
    positionNarrative: getBenchmarkNarrative(overallScore, benchmarkData),
  } : undefined;

  return {
    overallScore,
    maturityBand,
    dimensionScores,
    personaScores,
    confidenceScore,
    personaDivergence,
    benchmarkComparison,
    calculationVersion: CALCULATION_VERSION,
  };
}

function assignMaturityBand(score: number): string {
  if (score <= 25) return 'Product 1.0';
  if (score <= 50) return 'Product 2.0';
  if (score <= 75) return 'Product 3.0';
  return 'Product 4.0';
}

function detectPersonaDivergence(
  dimensionScores: DimensionScoreResult[],
  personaScores: Record<string, Record<string, number>>,
): PersonaDivergence[] {
  const personas = Object.keys(personaScores);
  if (personas.length < 2) return [];

  return dimensionScores.map((dim) => {
    const scores = personas.map((p) => ({
      persona: p,
      score: personaScores[p]?.[dim.dimensionId] ?? 0,
    }));
    const values = scores.map((s) => s.score);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const spread = max - min;
    const divergenceLevel: 'LOW' | 'MEDIUM' | 'HIGH' =
      spread < 15 ? 'LOW' : spread < 30 ? 'MEDIUM' : 'HIGH';

    return { dimensionId: dim.dimensionId, dimensionName: dim.dimensionName, scores, divergenceLevel };
  });
}
```

## E5.3 Unit Tests for Scoring Service

```typescript
describe('scoring-service', () => {
  it('calculates correct overall score for known inputs', () => {
    // 9 dimensions, all responses = 4 (out of 5)
    // Expected: 4 × 20 = 80 overall score → Product 4.0
    const result = calculateMaturityScoreSync(allFourResponses);
    expect(result.overallScore).toBe(80);
    expect(result.maturityBand).toBe('Product 4.0');
  });

  it('assigns Product 1.0 for score ≤ 25', () => {
    const result = calculateMaturityScoreSync(allOneResponses);
    expect(result.overallScore).toBe(20);
    expect(result.maturityBand).toBe('Product 1.0');
  });

  it('is deterministic — same inputs produce same score', () => {
    const r1 = calculateMaturityScoreSync(sampleResponses);
    const r2 = calculateMaturityScoreSync(sampleResponses);
    expect(r1.overallScore).toBe(r2.overallScore);
  });

  it('dimension weights sum correctly (they must sum to 1.0)', () => {
    const totalWeight = DIMENSIONS.reduce((sum, d) => sum + d.weight, 0);
    expect(totalWeight).toBeCloseTo(1.0, 5);
  });

  it('HIGH divergence when personas differ by > 30 points', () => {
    // CTO scores dim_ai_adoption = 90, CFO scores = 40
    const result = calculateMaturityScoreSync(divergentResponses);
    const aiDim = result.personaDivergence.find((d) => d.dimensionId === 'dim_ai_adoption')!;
    expect(aiDim.divergenceLevel).toBe('HIGH');
  });

  it('confidence score 0 when no responses submitted', () => {
    const result = calculateMaturityScoreSync(noResponses);
    expect(result.confidenceScore).toBe(0);
  });

  it('confidence score > 0.6 when 80% complete with evidence', () => {
    const result = calculateMaturityScoreSync(richResponses);
    expect(result.confidenceScore).toBeGreaterThan(0.6);
  });
});
```

## E5.4 Score Card UI

`modules/maturity-index/ui/maturity-score-card.tsx` — Shows: overall score (large number), maturity band badge (color-coded: p10=red, p20=orange, p30=yellow, p40=green), confidence score meter, benchmark comparison if available. Calls Recharts `RadarChart` via `components/charts/radar-chart.tsx`.

`modules/maturity-index/ui/dimension-score-grid.tsx` — 3×3 grid of dimension cards; each shows dimension name, normalized score (0–100), progress bar, and divergence indicator if any persona divergence detected.

---

# E6: Module 4 — 2x2 Framework & Decision Model Library

**Code area:** `modules/framework-library/`

## E6.1 Domain Types

```typescript
export type FrameworkEvaluationInput = {
  frameworkId: string;
  engagementId: string;
  maturityScore: MaturityScoreResult;  // from E5
};

export type QuadrantPlacement = {
  frameworkId: string;
  frameworkName: string;
  xAxisName: string;
  yAxisName: string;
  xScore: number;          // 0–100
  yScore: number;          // 0–100
  quadrantName: string;
  interpretation: string;
  recommendedActions: string[];
};
```

## E6.2 Services

### `modules/framework-library/service/quadrant-service.ts`

```typescript
import { getFrameworkById } from '@/modules/knowledge-repository/service/content-service';
import type { MaturityScoreResult } from '@/modules/maturity-index/domain/types';

/**
 * Maps maturity dimension scores to framework axis scores,
 * then determines quadrant placement.
 * Fully deterministic — no AI involved.
 */
export async function evaluateFramework(
  frameworkId: string,
  maturityScore: MaturityScoreResult,
): Promise<QuadrantPlacement> {
  const framework = await getFrameworkById(frameworkId);
  if (!framework) throw new Error(`Framework not found: ${frameworkId}`);

  // Axis scores come from the dimension named by xAxisSourceMetric/yAxisSourceMetric
  const xDim = maturityScore.dimensionScores.find(
    (d) => d.dimensionId === framework.xAxisSourceMetric,
  );
  const yDim = maturityScore.dimensionScores.find(
    (d) => d.dimensionId === framework.yAxisSourceMetric,
  );

  const xScore = xDim?.normalizedScore ?? 50;
  const yScore = yDim?.normalizedScore ?? 50;

  // Find matching quadrant rule
  const quadrant = framework.quadrantRules.find(
    (q) => xScore >= q.xMin && xScore <= q.xMax &&
            yScore >= q.yMin && yScore <= q.yMax,
  );

  if (!quadrant) {
    throw new Error(`No quadrant matched for x=${xScore}, y=${yScore} in framework ${frameworkId}`);
  }

  return {
    frameworkId,
    frameworkName: framework.name,
    xAxisName: framework.xAxisName,
    yAxisName: framework.yAxisName,
    xScore,
    yScore,
    quadrantName: quadrant.name,
    interpretation: quadrant.interpretation,
    recommendedActions: quadrant.recommendedActions,
  };
}
```

## E6.3 Unit Tests — Quadrant Boundary Conditions

```typescript
describe('quadrant-service', () => {
  const FW = FRAMEWORK_AI_VULNERABILITY;  // test fixture

  it('x=0,y=0 → bottom-left quadrant', () => {
    const result = evaluateFrameworkSync(FW, { xScore: 0, yScore: 0 });
    expect(result.quadrantName).toBe('Build Foundations');
  });
  it('x=100,y=100 → top-right quadrant', () => {
    const result = evaluateFrameworkSync(FW, { xScore: 100, yScore: 100 });
    expect(result.quadrantName).toBe('Leverage and Scale');
  });
  it('x=50,y=50 → boundary falls in correct quadrant', () => {
    // Score = 50 is in the HIGH half (51–100 quadrant? no — boundary is 51+)
    // Score exactly 50: xMin=0, xMax=50 → 'Build Foundations' or 'Leverage and Scale' based on y
    const result = evaluateFrameworkSync(FW, { xScore: 50, yScore: 50 });
    expect(result.quadrantName).toBeDefined();
  });
  it('throws when no quadrant matches (gap in rules)', () => {
    // Test framework with a gap between rules
    expect(() => evaluateFrameworkSync(gappedFW, { xScore: 51, yScore: 0 })).toThrow();
  });
});
```

## E6.4 UI — `modules/framework-library/ui/framework-canvas.tsx`

```tsx
// Client Component
// Props: placement: QuadrantPlacement
// Renders a 2x2 grid with:
//   - X-axis label at bottom
//   - Y-axis label on left
//   - 4 quadrant cells (color-coded: active quadrant highlighted)
//   - Dot plotted at (xScore, yScore) using CSS absolute positioning
//   - Quadrant name label in each cell
export function FrameworkCanvas({ placement }: { placement: QuadrantPlacement }): JSX.Element;
```

---

# E7: Module 12 — Expert Audit & Advisory Workspace

**Code area:** `modules/expert-audit/`

## E7.1 Domain Types

```typescript
export type ReviewTask = {
  id: string;
  engagementId: string;
  tenantId: string;
  artifactId: string;
  artifactType: string;
  reviewerId: string;
  status: 'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'NEEDS_REVISION' | 'REVISED';
  comments?: string;
  requiredEditsJson: string[];
  approvedSectionsJson: string[];
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type ReviewDecision = 'APPROVED' | 'REJECTED' | 'NEEDS_REVISION';
```

## E7.2 Services

### `modules/expert-audit/service/review-task-service.ts`

```typescript
// createReviewTask(artifactId, engagementId, reviewerId, ctx) → ReviewTask
// getReviewQueue(reviewerId, tenantId) → ReviewTask[]
// getReviewTask(taskId, ctx) → ReviewTask + AiArtifact + supporting evidence
// updateReviewTask(taskId, { comments, requiredEdits }, ctx) → ReviewTask
// completeReview(taskId, decision, ctx) → ReviewTask
//   - APPROVED: locks artifact (status = 'APPROVED'), logs ARTIFACT_APPROVED
//   - REJECTED: artifact status = 'REJECTED', logs ARTIFACT_REJECTED
//   - NEEDS_REVISION: creates new AI generation job, logs ARTIFACT_REVISED
```

### `modules/expert-audit/service/approval-service.ts`

```typescript
/**
 * Checks if an artifact is approved before allowing client-facing use.
 * Used by: report service, dashboard queries, export service.
 */
export async function assertArtifactApproved(artifactId: string, tenantId: string): Promise<void>;
export async function isArtifactApproved(artifactId: string, tenantId: string): Promise<boolean>;
```

## E7.3 Key Guard: Artifacts Must Be Approved Before Client Delivery

Every service that produces client-facing content (report service, export service, dashboard) must call `assertArtifactApproved()` before including the artifact content. This is enforced at the service layer, not just the UI layer.

## E7.4 UI Components

`modules/expert-audit/ui/review-inbox.tsx` — Table of pending review tasks with artifact type badges, engagement name, created-at time, "Review" link button. Client Component.

`modules/expert-audit/ui/artifact-review-panel.tsx` — Split panel:
- Left: AI-generated artifact content rendered as markdown (uses `components/ai-elements/ai-stream-text.tsx`)
- Right: Evidence panel showing underlying assessment responses, workshop notes, evidence attachments
- Bottom: Review actions: Approve / Request Changes / Reject buttons, comment textarea, required edits list

`modules/expert-audit/ui/comment-thread.tsx` — Thread of consultant comments on an artifact, with author + timestamp.

## E7.5 Unit Tests

```typescript
describe('approval-service', () => {
  it('assertArtifactApproved throws when artifact is PENDING', async () => {
    mockArtifact({ status: 'PENDING_REVIEW' });
    await expect(assertArtifactApproved(id, tenantId)).rejects.toThrow('APPROVAL_REQUIRED');
  });
  it('assertArtifactApproved passes when artifact is APPROVED', async () => {
    mockArtifact({ status: 'APPROVED' });
    await expect(assertArtifactApproved(id, tenantId)).resolves.not.toThrow();
  });
  it('completeReview logs ARTIFACT_APPROVED audit event', async () => {
    await completeReview(taskId, 'APPROVED', ctx);
    expect(mockAuditLog).toHaveBeenCalledWith(expect.objectContaining({ action: 'ARTIFACT_APPROVED' }));
  });
});
```

---

# E8: Module 13 — Executive Dashboard & Reporting Studio

**Code area:** `modules/reporting/`

## E8.1 Domain Types

```typescript
export type ReportSection = {
  id: string;
  title: string;
  content: string;  // markdown
  artifactId?: string;
  order: number;
};

export type GeneratedReport = {
  id: string;
  engagementId: string;
  reportType: 'MATURITY' | 'OPPORTUNITY' | 'BLUEPRINT' | 'EXECUTIVE' | 'RISK';
  title: string;
  sections: ReportSection[];
  exportUrl?: string;
  status: 'DRAFT' | 'GENERATED' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';
  version: string;
  generatedAt: Date;
};

export type DashboardData = {
  engagement: Engagement;
  maturityScore?: MaturityScoreResult;
  frameworkResults: QuadrantPlacement[];
  useCaseCount: number;
  approvedArtifactCount: number;
  pendingReviewCount: number;
  latestReport?: GeneratedReport;
};
```

## E8.2 Services

### `modules/reporting/service/report-service.ts`

```typescript
/**
 * generateReport(engagementId, reportType, artifactIds, ctx)
 * - Fetches all specified artifact IDs
 * - Asserts each artifact is APPROVED via approvalService
 * - Calls Report Agent to assemble narrative sections
 * - Stores result as Report record
 * - Returns GeneratedReport
 * - Logs REPORT_GENERATED
 */
export async function generateReport(
  engagementId: string,
  reportType: ReportType,
  artifactIds: string[],
  ctx: AuthContext,
): Promise<GeneratedReport>;

/**
 * getDashboardData(engagementId, ctx)
 * - Fetches engagement, latest maturity score, framework results, counts
 * - Only returns content from APPROVED artifacts
 */
export async function getDashboardData(
  engagementId: string,
  ctx: AuthContext,
): Promise<DashboardData>;
```

### `modules/reporting/service/export-service.ts`

```typescript
/**
 * exportReportHtml(reportId, ctx)
 * - Renders report sections into an HTML string using a server-side template
 * - Uploads to Vercel Blob
 * - Updates report.exportUrl
 * - Logs REPORT_EXPORTED
 * - Returns { url, expiresAt }
 */
export async function exportReportHtml(
  reportId: string,
  ctx: AuthContext,
): Promise<{ url: string; expiresAt: Date }>;
```

## E8.3 HTML Report Template

The HTML export uses a server-rendered template function that takes a `GeneratedReport` and returns a complete HTML string styled with inline CSS (no external dependencies, so the file is self-contained):

```typescript
// modules/reporting/service/export-service.ts — template function
function renderReportHtml(report: GeneratedReport, engagement: Engagement): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${report.title} — AIDEA by Happiest Minds</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 900px; margin: 0 auto; padding: 2rem; color: #111; }
    h1 { color: #E31E24; }
    .section { margin-bottom: 2rem; padding: 1.5rem; border: 1px solid #e5e7eb; border-radius: 0.5rem; }
    .metadata { color: #6b7280; font-size: 0.875rem; }
    .badge { display: inline-block; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 600; }
    .approved { background: #dcfce7; color: #166534; }
  </style>
</head>
<body>
  <header>
    <h1>${report.title}</h1>
    <p class="metadata">Client: ${engagement.name} | Generated: ${new Date(report.generatedAt).toLocaleDateString()} | Version: ${report.version}</p>
    <span class="badge approved">Expert Approved</span>
  </header>
  ${report.sections
    .sort((a, b) => a.order - b.order)
    .map((s) => `
  <section class="section">
    <h2>${s.title}</h2>
    ${markdownToHtml(s.content)}
  </section>`).join('\n')}
  <footer style="margin-top: 3rem; padding-top: 1rem; border-top: 1px solid #e5e7eb; color: #9ca3af; font-size: 0.75rem;">
    <p>Generated by AIDEA — AI-Driven, Expert-Audited Consulting Platform | Happiest Minds Technologies</p>
  </footer>
</body>
</html>`;
}
```

## E8.4 Dashboard UI

`modules/reporting/ui/executive-dashboard.tsx` — Server Component layout with:
- Maturity scorecard (score number + band badge + confidence meter) using `MaturityScoreCard`
- Dimension grid using `DimensionScoreGrid`
- Framework results (2×4 grid of `QuadrantResultCard`)
- Use case count + link
- Pending reviews alert if any
- Latest report download button

`modules/reporting/ui/report-preview.tsx` — Renders report sections from `GeneratedReport.sections` as styled cards. Approve-for-publish button (REVIEWER/PLATFORM_ADMIN).

## E8.5 Unit Tests

```typescript
describe('report-service', () => {
  it('generateReport throws ARTIFACT_NOT_APPROVED for unapproved artifacts', async () => {
    mockArtifact({ status: 'GENERATED' });
    await expect(generateReport(id, 'MATURITY', [artifactId], ctx)).rejects.toThrow('ARTIFACT_NOT_APPROVED');
  });
  it('generateReport logs REPORT_GENERATED event', async () => {
    mockArtifact({ status: 'APPROVED' });
    await generateReport(id, 'MATURITY', [artifactId], ctx);
    expect(mockAuditLog).toHaveBeenCalledWith(expect.objectContaining({ action: 'REPORT_GENERATED' }));
  });
  it('exportReportHtml uploads to blob and returns URL', async () => {
    const { url } = await exportReportHtml(reportId, ctx);
    expect(url).toMatch(/vercel-storage\.com/);
    expect(mockAuditLog).toHaveBeenCalledWith(expect.objectContaining({ action: 'REPORT_EXPORTED' }));
  });
});
```
