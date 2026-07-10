# AIDEA Platform — Complete Implementation Plan Index

**Audience:** Engineering agents, build squads, solution architects  
**Grounded in:** All documents under `docs/product/aidea/`, `docs/engineering/platform/`, and `docs/AIDEA-ACOS-BRIDGE.md`  
**Status:** Authoritative implementation reference

---

## Reading Order and Cross-Section Dependencies

```
P  → Architectural Decisions (read first — gates all technology choices)
A  → Repository Scaffold      (foundation file tree and configs)
B  → Database Schema          (all Drizzle tables — required by every module)
C  → Auth & Multi-Tenancy     (Clerk + RBAC matrix + tenant isolation — required by all APIs)
D  → Phase 0 Foundation       (Sprint 0 task-by-task, consumes A + B + C)
E  → MVP 1 Modules            (8 modules, consumes B + C + D)
F  → Runtime Agents           (13 agents, consumes B + C + E)
G  → Durable Workflows        (7 Inngest workflows, consumes E + F)
H  → API Contracts            (all route handlers, consumes B + C + E)
I  → UI Routes                (all pages, consumes E + H)
J  → MVP 2 Modules            (use-case discovery, hotspots, prioritization; requires E)
K  → MVP 3 Modules            (calculator, risk, blueprint; requires J)
L  → MVP 4 Simulator          (requires J + K)
M  → Testing Strategy         (unit, integration, E2E, agent evals; requires E-L)
N  → Deployment & Infra       (Vercel, Neon, Clerk, Redis, Blob, Inngest, CI/CD)
O  → Build Sequence           (60+ ordered tasks, each with file list and acceptance criteria)
```

---

## Section Files

| Section | File | Scope |
|---------|------|-------|
| Index | `README.md` | This file |
| A | [`A-repository-scaffold.md`](A-repository-scaffold.md) | Full dir tree, all config files |
| B | [`B-database-schema.md`](B-database-schema.md) | All 25+ Drizzle tables + relations + indexes + seed shapes |
| C | [`C-auth-multitenancy.md`](C-auth-multitenancy.md) | Clerk setup, middleware, RBAC matrix, tenant isolation |
| D | [`D-phase0-foundation.md`](D-phase0-foundation.md) | Sprint 0 task-by-task with exact file contents |
| E | [`E-mvp1-modules.md`](E-mvp1-modules.md) | 8 modules: types/schema/repo/service/routes/UI/tests |
| F | [`F-runtime-agents.md`](F-runtime-agents.md) | 13 agents: prompts/schemas/tools/runners/evals |
| G | [`G-durable-workflows.md`](G-durable-workflows.md) | 7 Inngest workflows with step definitions |
| H | [`H-api-contracts.md`](H-api-contracts.md) | All REST route handlers with Zod + auth + audit |
| I | [`I-ui-routes.md`](I-ui-routes.md) | All 22 UI pages with component/fetch/guard specs |
| J | [`J-mvp2-modules.md`](J-mvp2-modules.md) | Modules 5, 6, 7 |
| K | [`K-mvp3-modules.md`](K-mvp3-modules.md) | Modules 8, 9, 11 |
| L | [`L-mvp4-simulator.md`](L-mvp4-simulator.md) | Module 10 |
| M | [`M-testing-strategy.md`](M-testing-strategy.md) | All test cases: Vitest + Playwright + agent evals |
| N | [`N-deployment-infra.md`](N-deployment-infra.md) | Vercel, Neon, Clerk, Upstash, Blob, Inngest, CI/CD |
| O | [`O-build-sequence.md`](O-build-sequence.md) | 60+ numbered tasks, dependency-ordered |
| P | [`P-architectural-decisions.md`](P-architectural-decisions.md) | 10 ADR recommendations |

---

## Non-Negotiable Locked Assumptions

These are resolved before implementation begins. See Section P for full rationale.

| Decision | Chosen Option |
|----------|--------------|
| Auth provider | Clerk with Organization support (multi-tenant) |
| ORM | Drizzle ORM |
| Deployment target | Vercel-first |
| AI provider strategy | Vercel AI SDK + model routing (Anthropic for interpretation, OpenAI for extraction) |
| Report export strategy | HTML-first; PDF via Puppeteer server action later |
| Benchmark data strategy | Manual seed pack first; anonymized aggregation later |
| Multi-tenancy model | Shared DB + mandatory `tenant_id` scoping on every table |
| Document ingestion | Vercel Blob attachment storage only (no RAG pipeline in MVP) |
| Simulator sophistication | Deterministic rules + AI narrative layer (no probabilistic model in MVP) |
| CAPTAIN integration | Separate product — map use cases to CAPTAIN via `recommendedEnablers` only |

---

## Naming Conventions

| Artifact type | Convention | Example |
|---------------|-----------|---------|
| TypeScript identifiers | `camelCase` | `engagementId`, `overallScore` |
| File names | `kebab-case` | `engagement-service.ts`, `maturity-score-card.tsx` |
| React components | `PascalCase` | `MaturityScoreCard`, `AssessmentRunner` |
| Database tables | `snake_case` plural | `assessment_responses`, `maturity_scores` |
| Drizzle table exports | `camelCase` | `assessmentResponses`, `maturityScores` |
| Zod schema exports | `PascalCase + Schema` | `CreateEngagementSchema`, `MaturityScoreSchema` |
| API route files | `app/api/[resource]/route.ts` | `app/api/engagements/route.ts` |
| Enum values | `SCREAMING_SNAKE` | `ASSESSMENT_IN_PROGRESS`, `PRODUCT_4_0` |
| Module directories | `kebab-case` | `modules/maturity-index/`, `modules/expert-audit/` |

---

## Build Philosophy Checklist (applied to every task)

Before any task is marked complete, verify:

1. Does it make the consulting engagement more repeatable?
2. Does it preserve evidence and traceability?
3. Does it require expert validation before client delivery?
4. Is the output versioned?
5. Is client data isolated (tenant_id + engagement_id on every query)?
6. Is configuration possible without a code change?
7. Does it expose observability for long-running work?

If any answer is "No", redesign before shipping.

---

## Module Build Contract (every module must deliver)

| Deliverable | Path pattern | Required |
|-------------|-------------|---------|
| Domain types | `modules/<mod>/domain/types.ts` | Yes |
| Zod schemas | `modules/<mod>/domain/schema.ts` | Yes |
| Repository | `modules/<mod>/repository/<mod>-repository.ts` | Yes |
| Service | `modules/<mod>/service/<mod>-service.ts` | Yes |
| Route handlers | `modules/<mod>/api/routes.ts` | Yes |
| UI components | `modules/<mod>/ui/*.tsx` | Yes (where applicable) |
| Unit tests | `modules/<mod>/tests/<mod>-service.test.ts` | Yes |
| Seed data | `data/seed/*.json` | Yes (config-driven modules) |

---

## API Envelope (used in every route handler)

```typescript
type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: {
    code: string;   // SCREAMING_SNAKE error code
    message: string;
    details?: unknown;
  };
  meta?: {
    requestId?: string;
    traceId?: string;
  };
};
```

Required error codes: `UNAUTHENTICATED`, `FORBIDDEN`, `TENANT_ACCESS_DENIED`, `NOT_FOUND`, `VALIDATION_FAILED`, `MISSING_EVIDENCE`, `AGENT_GENERATION_FAILED`, `APPROVAL_REQUIRED`, `ARTIFACT_NOT_APPROVED`, `CONFLICT`, `INTERNAL_ERROR`

---

## WorkflowEvent Type (used in every durable workflow)

```typescript
type WorkflowEvent =
  | { type: 'step_started';    step: string; message: string }
  | { type: 'step_completed';  step: string; message: string }
  | { type: 'narrative';       section: string; text: string }
  | { type: 'artifact_created'; artifactType: string; artifactId: string }
  | { type: 'approval_required'; artifactId: string; reviewTaskId: string }
  | { type: 'workflow_failed'; errorCode: string; message: string }
  | { type: 'workflow_completed'; resultId: string };
```
