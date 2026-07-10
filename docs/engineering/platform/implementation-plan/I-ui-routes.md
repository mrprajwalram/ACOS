# Section I — UI Route and Page Plan

**All 22 UI pages with: component type, data fetch strategy, components used, auth guard, loading/error states.**

---

## I.1 Route Overview

| Route | Type | Auth | Phase |
|-------|------|------|-------|
| `/dashboard` | Server | CONSULTANT+ | Phase 0 |
| `/engagements` | Server | CONSULTANT+ | MVP 1 |
| `/engagements/new` | Client | CONSULTANT+ | MVP 1 |
| `/engagements/[id]` | Server | CONSULTANT+ | MVP 1 |
| `/engagements/[id]/stakeholders` | Server | CONSULTANT+ | MVP 1 |
| `/engagements/[id]/assessments` | Server | CONSULTANT+ | MVP 1 |
| `/engagements/[id]/assessments/[runId]` | Client | CLIENT_STAKEHOLDER+ | MVP 1 |
| `/engagements/[id]/maturity` | Server | CONSULTANT+ | MVP 1 |
| `/engagements/[id]/frameworks` | Server | CONSULTANT+ | MVP 1 |
| `/engagements/[id]/use-cases` | Server | CONSULTANT+ | MVP 2 |
| `/engagements/[id]/hotspots` | Server | CONSULTANT+ | MVP 2 |
| `/engagements/[id]/calculators` | Client | CONSULTANT+ | MVP 3 |
| `/engagements/[id]/risk` | Server | CONSULTANT+ | MVP 3 |
| `/engagements/[id]/simulator` | Client | CONSULTANT+ | MVP 4 |
| `/engagements/[id]/blueprint` | Server | CONSULTANT+ | MVP 3 |
| `/engagements/[id]/reports` | Server | CONSULTANT+ | MVP 1 |
| `/reviews` | Server | REVIEWER+ | MVP 1 |
| `/reviews/[taskId]` | Client | REVIEWER+ | MVP 1 |
| `/admin/content` | Server | PLATFORM_ADMIN | MVP 1 |
| `/admin/users` | Server | PLATFORM_ADMIN | MVP 1 |
| `/admin/audit-logs` | Server | PLATFORM_ADMIN | MVP 1 |

---

## I.2 `/dashboard` — Engagement Overview

**Type:** Server Component  
**Data fetch:** Server-side using `reportService.getDashboardSummary(ctx.tenantId)` — returns list of engagements with status badges and latest artifact summary  
**Auth guard:** `resolveAuthContext()` in layout; redirect to `/sign-in` if no session  
**Components:** `EngagementSummaryGrid`, `MetricCard`, `EmptyState`

```tsx
// app/dashboard/page.tsx
export default async function DashboardPage() {
  const ctx = await resolveAuthContext();
  const { engagements, metrics } = await engagementService.getDashboardSummary(ctx);

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle="Your active engagements" />
      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Active Engagements" value={metrics.active} />
        <MetricCard label="Pending Reviews" value={metrics.pendingReviews} alert={metrics.pendingReviews > 0} />
        <MetricCard label="Completed Assessments" value={metrics.completedAssessments} />
        <MetricCard label="Published Reports" value={metrics.publishedReports} />
      </div>
      {engagements.length === 0 ? (
        <EmptyState message="No engagements yet" action={{ label: 'Create Engagement', href: '/engagements/new' }} />
      ) : (
        <EngagementSummaryGrid engagements={engagements} />
      )}
    </div>
  );
}
```

**Loading:** `app/dashboard/loading.tsx` — 4 `Skeleton` metric cards + engagement grid skeletons  
**Error:** `error.tsx` — "Failed to load dashboard" with retry button

---

## I.3 `/engagements` — Engagement List

**Type:** Server Component  
**Data fetch:** `engagementService.listEngagements(ctx)` server-side  
**Components:** `EngagementList` (table with status filters), `Button` "New Engagement"  
**Loading/error:** standard Skeleton + Error boundary

---

## I.4 `/engagements/new` — New Engagement Wizard

**Type:** Client Component  
**Data fetch:** Pre-fetches client list on page load (server action); form state managed client-side  
**Key component:** `EngagementWizard` (3-step: client, engagement details, stakeholders)  
**Submission:** Server action `createEngagementAction(formData)` → redirects to `/engagements/[id]`  
**Auth guard:** `can('create', 'engagement')` checked server-side in action

---

## I.5 `/engagements/[id]` — Engagement Hub

**Type:** Server Component  
**Data fetch:** `engagementService.getEngagement(id, ctx)` — returns full engagement with artifacts summary  
**Components:** `EngagementDetail`, `EngagementBreadcrumb`, status badge, phase progress indicator  
**Key UI pattern:** Linked artifact cards — each module's current status is shown as a card with a link to the sub-page. Cards are disabled (not clickable) if the module's prerequisite hasn't been met.

**Module card dependency rules:**
- Maturity score card: disabled until assessment run exists
- Framework card: disabled until maturity score exists
- Use case card: disabled until maturity score + framework exist
- Business case card: disabled until use cases exist
- Blueprint card: disabled until use cases exist + at least 1 approved

```tsx
// app/engagements/[id]/page.tsx
export default async function EngagementHubPage({ params }: { params: { id: string } }) {
  const ctx = await resolveAuthContext();
  const engagement = await engagementService.getEngagement(params.id, ctx);
  if (!engagement) notFound();

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb crumbs={[
        { label: 'Engagements', href: '/engagements' },
        { label: engagement.name },
      ]} />
      <EngagementDetail engagement={engagement} ctx={ctx} />
    </div>
  );
}
```

---

## I.6 `/engagements/[id]/stakeholders`

**Type:** Server Component  
**Data fetch:** `engagementService.listStakeholders(id, ctx)` server-side  
**Components:** `StakeholderMap` — table with persona badges, assessment status, invite button

---

## I.7 `/engagements/[id]/assessments` — Assessment Management

**Type:** Server Component  
**Data fetch:** `assessmentRunService.getRunsForEngagement(id, ctx)` + completion status per run  
**Components:** `AssessmentProgress` — table of stakeholders × completion status per run; "Launch Assessment" button (CONSULTANT only)

---

## I.8 `/engagements/[id]/assessments/[runId]` — Assessment Runner

**Type:** Client Component (requires interactivity for form + save-draft)  
**Auth:** CLIENT_STAKEHOLDER can only access their own run; CONSULTANT can view all  
**Data fetch:** Loads questions on mount from `/api/assessment-runs/[id]/questions?page=1`; subsequent pages loaded on "Next" click  
**Key component:** `SurveyRunner` — paginated form with progress bar, save draft, submit

**Client Component because:** dynamic page navigation (5 questions/page), optimistic save-draft, form state management

```tsx
'use client';
// app/engagements/[id]/assessments/[runId]/page.tsx
export default function AssessmentRunnerPage({ params }: { params: { id: string; runId: string } }) {
  return (
    <SurveyRunner
      engagementId={params.id}
      runId={params.runId}
      onComplete={() => router.push(`/engagements/${params.id}/assessments`)}
    />
  );
}
```

---

## I.9 `/engagements/[id]/maturity` — Maturity Score View

**Type:** Server Component  
**Data fetch:** `maturityIndexService.getLatestScore(engagementId, ctx)` — includes dimension scores + persona divergence + benchmark  
**Components:** `MaturityScoreCard`, `DimensionScoreGrid`, `RadarChart`, persona divergence table  
**Gate:** Shows "Score not yet calculated" state if no maturity score exists; shows "Calculation in progress" if workflow is running (reads from Redis pub/sub via `workflow:${id}` channel)

**Workflow progress streaming:** Uses `useEffect` to subscribe to Redis pub/sub via a Server-Sent Events endpoint `/api/engagements/[id]/workflow-events`.

---

## I.10 `/engagements/[id]/frameworks` — 2x2 Results

**Type:** Server Component  
**Data fetch:** Fetches all 8 framework results for this engagement; if not yet evaluated, evaluates them from latest maturity score automatically  
**Components:** Grid of 8 `FrameworkCanvas` components (2×4 layout) + `QuadrantResultCard` below each

---

## I.11 `/engagements/[id]/use-cases` — Use Case Portfolio

**Type:** Server Component  
**Data fetch:** `useCaseService.listUseCases(engagementId, ctx)` with status filter  
**Components:** `UseCaseList` (table with filters: value chain stage, priority band, AI pattern), "Generate Use Cases" button triggers workflow  
**Gate:** Requires maturity score to exist; shows empty state otherwise

---

## I.12 `/engagements/[id]/hotspots` — Heatmap View

**Type:** Server Component  
**Data fetch:** Latest hotspots/whitespaces artifact (if approved)  
**Components:** `HotspotHeatmap`, `WhitespaceMap`

---

## I.13 `/engagements/[id]/calculators` — Business Case Calculator

**Type:** Client Component (form-heavy, needs real-time calculation preview)  
**Data fetch:** Calculator templates loaded server-side, passed as props  
**Key component:** `CalculatorForm` — selects template, fills assumptions, previews output in real-time (client-side calculation), submits to generate business case

---

## I.14 `/engagements/[id]/risk` — Risk of Inaction View

**Type:** Server Component  
**Data fetch:** Latest approved risk analysis artifact  
**Components:** `RiskOfInactionView`, `ValueAtRiskCard`  
**Gate:** Requires maturity score to exist; "Run Risk Analysis" button triggers workflow

---

## I.15 `/engagements/[id]/simulator` — Transformation Simulator

**Type:** Client Component (highly interactive: select/deselect items, see real-time maturity delta)  
**Data fetch:** Blueprint roadmap items loaded server-side; scenario state managed client-side  
**Key component:** `SimulatorWorkbench` — left panel (roadmap item checkboxes), right panel (before/after maturity + outcomes); "Save Scenario" triggers workflow

---

## I.16 `/engagements/[id]/blueprint` — Blueprint Editor

**Type:** Server Component with inline Client Component for editing  
**Data fetch:** Latest approved blueprint artifact  
**Components:** `BlueprintEditor`, `RoadmapTimeline` (4 horizons), `BudgetRoadmap`

---

## I.17 `/engagements/[id]/reports` — Reporting Studio

**Type:** Server Component  
**Data fetch:** All reports for this engagement; approved artifact list for report assembly  
**Components:** `ReportBuilder` (select artifacts → generate report), `ReportPreview`

---

## I.18 `/reviews` — Expert Audit Inbox

**Type:** Server Component  
**Data fetch:** `reviewTaskService.getReviewQueue(ctx.userId, ctx.tenantId)` — all pending tasks for this reviewer  
**Auth guard:** REVIEWER or PLATFORM_ADMIN only; redirect to `/dashboard` otherwise  
**Components:** `ReviewInbox` — table with artifact type, engagement name, created-at, status badge

---

## I.19 `/reviews/[taskId]` — Artifact Review Panel

**Type:** Client Component (interactive: edit comments, approve/reject buttons)  
**Data fetch:** `reviewTaskService.getReviewTask(taskId, ctx)` — loads task + artifact + evidence  
**Components:** `ArtifactReviewPanel`, `CommentThread`

**Panel layout:**
```
┌─────────────────────────┬──────────────────────────┐
│ AI-Generated Content     │ Supporting Evidence        │
│ (markdown rendered)      │ (assessment responses,     │
│                          │  workshop notes,           │
│                          │  attachments)              │
├─────────────────────────┴──────────────────────────┤
│ [Approve] [Request Changes] [Reject]  [Comment box] │
└────────────────────────────────────────────────────┘
```

---

## I.20 `/admin/content` — Knowledge Repository Management

**Type:** Server Component  
**Data fetch:** All seeded content types via `contentService`  
**Auth guard:** PLATFORM_ADMIN only  
**Components:** `ContentLibrary` — tabs for each content type (dimensions, templates, frameworks, value chains, use case templates, calculator templates)

---

## I.21 `/admin/users` — User Management

**Type:** Server Component  
**Data fetch:** `adminService.listUsers(ctx.tenantId)` — all users in tenant  
**Auth guard:** PLATFORM_ADMIN only  
**Components:** `AdminConsole` — user table with role dropdown, status toggle

---

## I.22 `/admin/audit-logs` — Audit Trail

**Type:** Server Component with client-side filter controls  
**Data fetch:** `auditLogService.getAuditLogs(tenantId, filters)`  
**Auth guard:** PLATFORM_ADMIN or REVIEWER  
**Components:** `AuditLogView` — paginated table with filter row (entity type, actor, date range)

---

## I.23 Shared Layout Pattern for Engagement Sub-Pages

All `/engagements/[id]/*` pages share a layout that provides:
- Engagement breadcrumb (from `EngagementBreadcrumb`)
- Engagement status/phase indicator
- Module navigation tabs (all sub-sections listed)

```tsx
// app/engagements/[id]/layout.tsx
export default async function EngagementLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { id: string };
}) {
  const ctx = await resolveAuthContext();
  const engagement = await engagementService.getEngagement(params.id, ctx);
  if (!engagement) notFound();

  return (
    <div className="space-y-4">
      <EngagementBreadcrumb crumbs={[
        { label: 'Engagements', href: '/engagements' },
        { label: engagement.client.name, href: `/engagements?clientId=${engagement.clientId}` },
        { label: engagement.name },
      ]} />
      <EngagementModuleTabs engagementId={params.id} engagement={engagement} />
      {children}
    </div>
  );
}
```

`EngagementModuleTabs` renders a horizontal scrollable tab bar with all sub-page links. Tabs are visually disabled (not locked) if a prerequisite phase hasn't been completed — this provides guidance without hard-blocking exploration.

---

## I.24 Workflow Progress Streaming (SSE)

Long-running workflows stream progress to the UI via Server-Sent Events:

```typescript
// app/api/engagements/[id]/workflow-events/route.ts
import { NextRequest } from 'next/server';
import { getRedis } from '@/lib/redis';

export const runtime = 'edge';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const redis = getRedis();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const sub = redis.subscribe(`workflow:${params.id}`, (message) => {
        controller.enqueue(encoder.encode(`data: ${message}\n\n`));
      });
      req.signal.addEventListener('abort', () => {
        sub.then((s) => s.unsubscribe());
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
```

Client usage:
```tsx
useEffect(() => {
  const es = new EventSource(`/api/engagements/${engagementId}/workflow-events`);
  es.onmessage = (e) => {
    const event = JSON.parse(e.data) as WorkflowEvent;
    // Update progress state
  };
  return () => es.close();
}, [engagementId]);
```
