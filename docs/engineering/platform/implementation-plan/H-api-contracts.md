# Section H — API Contract Implementation

**Every route follows the `ApiResponse<T>` envelope and includes: auth check → permission check → Zod parse → service call → audit log → response.**

---

## H.1 Route Handler Template

```typescript
// Template used by every route handler
import { NextResponse, type NextRequest } from 'next/server';
import { checkApiAuth } from '@/lib/auth/with-auth';
import { handleApiError, apiSuccess } from '@/lib/utils/api-response';
import { logAuditEvent } from '@/lib/utils/audit';
import { SomeInputSchema } from '@/modules/some/domain/schema';
import { someService } from '@/modules/some/service/some-service';

export async function POST(req: NextRequest) {
  try {
    const ctx = await checkApiAuth('create', 'engagement');
    const body = SomeInputSchema.parse(await req.json());
    const result = await someService.create(body, ctx);
    await logAuditEvent({ action: 'ENGAGEMENT_CREATED', entityType: 'engagement', entityId: result.id, ctx, requestId: req.headers.get('x-request-id') ?? undefined });
    return apiSuccess(result, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
```

---

## H.2 Client & Engagement APIs

### `POST /api/clients`

**File:** `app/api/clients/route.ts`  
**Auth:** `create` on `client`  
**Body:** `CreateClientSchema` (Section E3.2)  
**Response:** `{ client_id: string }`  
**Audit:** `CLIENT_CREATED`

### `GET /api/engagements`

**File:** `app/api/engagements/route.ts`  
**Auth:** `read` on `engagement`  
**Response:** `{ engagements: Engagement[] }` — scoped to `ctx.tenantId`  
**No audit required** (read-only)

### `POST /api/engagements`

**File:** `app/api/engagements/route.ts`  
**Auth:** `create` on `engagement`  
**Body:** `CreateEngagementSchema`  
**Response:** `{ engagement: Engagement }`  
**Audit:** `ENGAGEMENT_CREATED`

### `GET /api/engagements/[id]`

**File:** `app/api/engagements/[id]/route.ts`  
**Auth:** `read` on `engagement`  
**Tenant check:** query includes `tenantId = ctx.tenantId`  
**Response:** `{ engagement: Engagement & { client: Client; stakeholders: Stakeholder[]; latestMaturityScore?: MaturityScore; pendingReviews: number } }`

### `PUT /api/engagements/[id]`

**File:** `app/api/engagements/[id]/route.ts`  
**Auth:** `update` on `engagement`  
**Body:** `UpdateEngagementSchema`  
**Response:** `{ engagement: Engagement }`  
**Audit:** `ENGAGEMENT_UPDATED`

### `DELETE /api/engagements/[id]`

**File:** `app/api/engagements/[id]/route.ts`  
**Auth:** `delete` on `engagement` (PLATFORM_ADMIN only — see RBAC matrix)  
**Response:** `{ deleted: true }`  
**Audit:** `ENGAGEMENT_DELETED`

---

## H.3 Stakeholder APIs

### `GET /api/engagements/[id]/stakeholders`

**File:** `app/api/engagements/[id]/stakeholders/route.ts`  
**Auth:** `read` on `stakeholder`  
**Response:** `{ stakeholders: Stakeholder[] }`

### `POST /api/engagements/[id]/stakeholders`

**Auth:** `create` on `stakeholder`  
**Body:** `CreateStakeholdersBulkSchema`  
**Response:** `{ stakeholders: Stakeholder[] }`  
**Audit:** `STAKEHOLDER_ADDED`

---

## H.4 Assessment APIs

### `GET /api/assessment-templates`

**File:** `app/api/assessment-templates/route.ts`  
**Auth:** `read` on `assessmentTemplate`  
**Query params:** `industry?: string`  
**Response:** `{ templates: AssessmentTemplate[] }`

### `POST /api/engagements/[id]/assessment-runs`

**File:** `app/api/engagements/[id]/assessment-runs/route.ts`  
**Auth:** `create` on `assessmentRun`  
**Body:** `LaunchAssessmentSchema` (Section E4.2)  
**Side effect:** Triggers `aidea/maturity-report.generate` Inngest event after sufficient completion  
**Response:** `{ run: AssessmentRun }`  
**Audit:** `ASSESSMENT_LAUNCHED`

### `GET /api/assessment-runs/[id]/questions`

**File:** `app/api/assessment-runs/[id]/questions/route.ts`  
**Auth:** `read` on `assessmentRun` (CLIENT_STAKEHOLDER can access their own run)  
**Header:** Clerk identity resolves `stakeholderId` → filters questions by `stakeholder.persona`  
**Response:** `{ questions: AssessmentQuestion[]; totalPages: number; currentPage: number }`  
**Query params:** `page: number` (5 questions per page)

### `POST /api/assessment-runs/[id]/responses`

**File:** `app/api/assessment-runs/[id]/responses/route.ts`  
**Auth:** `create` on `assessmentResponse`  
**Body:** `SaveResponsesSchema` (Section E4.2)  
**Response:** `{ saved: number; submitted: boolean }`  
**Audit (only on final submit):** `ASSESSMENT_SUBMITTED`

---

## H.5 Scoring APIs

### `POST /api/engagements/[id]/calculate-maturity`

**File:** `app/api/engagements/[id]/calculate-maturity/route.ts`  
**Auth:** `create` on `maturityScore`  
**Body:** `{ assessmentRunId: string }`  
**Side effect:** Triggers `aidea/maturity-report.generate` Inngest workflow  
**Response:** `{ workflowRunId: string; message: 'Maturity calculation started' }`  
**Audit:** `MATURITY_SCORED`

### `GET /api/engagements/[id]/maturity-score`

**File:** `app/api/engagements/[id]/maturity-score/route.ts`  
**Auth:** `read` on `maturityScore`  
**Response:** `{ maturityScore: MaturityScore & { dimensionScores: DimensionScoreResult[] } }`

---

## H.6 Framework APIs

### `GET /api/frameworks`

**File:** `app/api/frameworks/route.ts`  
**Auth:** `read` on `frameworkResult`  
**Response:** `{ frameworks: FrameworkDefinition[] }` — all ACTIVE frameworks

### `POST /api/engagements/[id]/framework-results`

**File:** `app/api/engagements/[id]/framework-results/route.ts`  
**Auth:** `create` on `frameworkResult`  
**Body:** `{ frameworkId: string }` — x/y scores derived from latest maturity score automatically  
**Logic:** calls `quadrantService.evaluateFramework(frameworkId, latestMaturityScore)`  
**Response:** `{ result: FrameworkResult & QuadrantPlacement }`  
**Audit:** `FRAMEWORK_EVALUATED`

---

## H.7 Agent APIs

### `POST /api/agents/orchestrate`

**File:** `app/api/agents/orchestrate/route.ts`  
**Auth:** `create` on `aiArtifact` (CONSULTANT+)  
**Body:**
```typescript
{ engagement_id: string; current_phase: string; user_action: string; artifact_ids: string[] }
```
**Response:** `{ next_agent: string | null; run_id: string; status: 'started' | 'requires_input' | 'blocked' }`

### `POST /api/agents/[agentId]/run`

**File:** `app/api/agents/[agentId]/run/route.ts`  
**Auth:** `create` on `aiArtifact`  
**Body:** `{ engagement_id: string; input: Record<string, unknown>; options?: { save_artifact?: boolean; require_review?: boolean } }`  
**Response:** `{ artifact_id: string; output: Record<string, unknown>; confidence_score: number; evidence_refs: string[]; status: 'generated' | 'needs_more_evidence' }`  
**Audit:** `AI_GENERATION_RUN`

---

## H.8 Workshop & Discovery APIs

### `POST /api/engagements/[id]/workshop-inputs`

**File:** `app/api/engagements/[id]/workshop-inputs/route.ts`  
**Auth:** `create` on `workshopInput`  
**Body:** `{ title: string; input_type: 'notes' | 'transcript' | 'observation' | 'document'; content: string; uploaded_file_id?: string }`  
**Response:** `{ input: WorkshopInput }`

### `POST /api/engagements/[id]/generate-use-cases`

**File:** `app/api/engagements/[id]/generate-use-cases/route.ts`  
**Auth:** `create` on `useCase`  
**Side effect:** Triggers `aidea/use-case-portfolio.generate` Inngest workflow  
**Response:** `{ workflowRunId: string; message: 'Use case generation started' }`

### `GET /api/engagements/[id]/use-cases`

**File:** `app/api/engagements/[id]/use-cases/route.ts`  
**Auth:** `read` on `useCase`  
**Response:** `{ use_cases: UseCase[]; total: number }`

### `POST /api/use-cases/[id]/score`

**File:** `app/api/use-cases/[id]/score/route.ts`  
**Auth:** `create` on `useCaseScore`  
**Body:** Scoring criteria object (11 numeric fields 1–10)  
**Response:** `{ score: UseCaseScore }`

---

## H.9 Business Case APIs

### `POST /api/use-cases/[id]/business-case`

**File:** `app/api/use-cases/[id]/business-case/route.ts`  
**Auth:** `create` on `businessCase`  
**Body:** `{ assumptions: Record<string, unknown>; currency: 'USD' | 'INR'; calculator_template_id: string }`  
**Side effect:** Triggers `aidea/business-case.generate` Inngest workflow  
**Response:** `{ workflowRunId: string }`

---

## H.10 Risk APIs

### `POST /api/engagements/[id]/risk-analysis`

**File:** `app/api/engagements/[id]/risk-analysis/route.ts`  
**Auth:** `create` on `riskAnalysis`  
**Body:** `{ time_horizon_years?: number }`  
**Side effect:** Triggers `aidea/risk-view.generate` Inngest workflow  
**Response:** `{ workflowRunId: string }`

---

## H.11 Simulation APIs

### `GET /api/engagements/[id]/simulation-scenarios`

**Auth:** `read` on `simulationScenario`  
**Response:** `{ scenarios: SimulationScenario[] }`

### `POST /api/engagements/[id]/simulation-scenarios`

**Auth:** `create` on `simulationScenario`  
**Body:** `{ name: string; selected_initiatives: string[]; assumptions: Record<string, unknown> }`  
**Side effect:** Triggers `aidea/simulation.run` Inngest workflow  
**Response:** `{ workflowRunId: string }`

---

## H.12 Blueprint APIs

### `POST /api/engagements/[id]/blueprints`

**Auth:** `create` on `blueprint`  
**Body:** `{ selected_use_case_ids: string[]; selected_scenario_id?: string; time_horizon: 12 | 24 | 36 }`  
**Side effect:** Triggers `aidea/blueprint.generate` Inngest workflow  
**Response:** `{ workflowRunId: string }`

---

## H.13 Review APIs

### `GET /api/engagements/[id]/review-queue`

**Auth:** `read` on `review`  
**Response:** `{ tasks: (ReviewTask & { artifact: AiArtifact })[] }`

### `POST /api/artifacts/[id]/reviews`

**Auth:** `approve` on `review`  
**Body:** `{ status: 'approved' | 'rejected' | 'needs_revision'; comments: string; required_edits?: string[] }`  
**Side effect:**  
  - If `approved`: sends `aidea/artifact.approved` Inngest event (resumes workflow gate)  
  - Updates artifact status  
**Response:** `{ review: Review }`  
**Audit:** `ARTIFACT_APPROVED` | `ARTIFACT_REJECTED` | `ARTIFACT_REVISED`

---

## H.14 Report APIs

### `POST /api/engagements/[id]/reports`

**Auth:** `create` on `report`  
**Body:** `{ report_type: 'MATURITY' | 'OPPORTUNITY' | 'BLUEPRINT' | 'EXECUTIVE' | 'RISK'; artifact_ids: string[]; format: 'html' }`  
**Side effect:** calls `reportService.generateReport()` which asserts all artifacts are APPROVED  
**Response:** `{ report: GeneratedReport }`  
**Audit:** `REPORT_GENERATED`

### `GET /api/reports/[id]`

**Auth:** `read` on `report`  
**Response:** `{ report: GeneratedReport & { sections: ReportSection[] } }`

### `POST /api/reports/[id]/export`

**Auth:** `export` on `report`  
**Side effect:** Triggers `aidea/report.export` Inngest workflow  
**Response:** `{ workflowRunId: string }`

---

## H.15 Admin APIs

### `GET /api/admin/users`

**Auth:** `manage` on `user` (PLATFORM_ADMIN)  
**Response:** `{ users: UserSummary[] }`

### `POST /api/admin/users`

**Auth:** `create` on `user` (PLATFORM_ADMIN)  
**Body:** `{ clerkUserId: string; role: UserRole }`  
**Audit:** `USER_ROLE_CHANGED`

### `PATCH /api/admin/users/[id]`

**Auth:** `update` on `user` (PLATFORM_ADMIN)  
**Body:** `UpdateUserRoleSchema`  
**Audit:** `USER_ROLE_CHANGED`

### `GET /api/admin/templates`

**Auth:** `manage` on `assessmentTemplate`  
**Response:** `{ templates: AssessmentTemplate[] }`

### `GET /api/admin/audit-logs`

**Auth:** `read` on `auditLog` (PLATFORM_ADMIN + REVIEWER)  
**Query:** `AuditLogFilterSchema` (entity_type, from, to, actor, limit, offset)  
**Response:** `{ logs: AuditLogEntry[]; total: number }`

---

## H.16 Error Codes Reference

| Code | HTTP Status | When |
|------|------------|------|
| `UNAUTHENTICATED` | 401 | No Clerk session |
| `FORBIDDEN` | 403 | Role lacks permission |
| `TENANT_ACCESS_DENIED` | 403 | Cross-tenant data access attempt |
| `NOT_FOUND` | 404 | Resource not found in tenant scope |
| `VALIDATION_FAILED` | 422 | Zod schema parse error |
| `MISSING_EVIDENCE` | 422 | Agent needs more evidence to proceed |
| `AGENT_GENERATION_FAILED` | 500 | AI agent threw after retries |
| `APPROVAL_REQUIRED` | 409 | Operation blocked pending expert approval |
| `ARTIFACT_NOT_APPROVED` | 409 | Attempt to use unapproved artifact for client output |
| `CONFLICT` | 409 | Duplicate or invalid state transition |
| `INTERNAL_ERROR` | 500 | Unhandled exception |
