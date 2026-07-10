# Section O — Build Sequence and Agent Task Assignment

**60+ dependency-ordered tasks with: owner role, complexity, exact files to create, and acceptance criteria.**

---

## Legend

| Field | Values |
|-------|--------|
| Owner | `BUILD_AGENT_A` (scaffold/infra), `BUILD_AGENT_B` (modules), `BUILD_AGENT_C` (AI/agents), `REVIEWER` (human) |
| Complexity | `XS` (< 30 min), `S` (30–90 min), `M` (2–4 hrs), `L` (4–8 hrs), `XL` (> 8 hrs) |
| Depends on | Task IDs that must be complete before this task starts |

---

## Phase 0: Foundation (Sprint 0)

| # | Task | Owner | Complexity | Files | Depends on | Done when |
|---|------|-------|-----------|-------|-----------|-----------|
| T01 | Next.js 15 app initialization | BUILD_AGENT_A | S | `package.json`, `tsconfig.json`, `next.config.ts`, `.env.example` | — | `npm run dev` starts; `/` route renders |
| T02 | Clerk auth integration | BUILD_AGENT_A | S | `middleware.ts`, `app/(auth)/sign-in/`, `app/(auth)/sign-up/`, `app/layout.tsx` | T01 | Sign-in → dashboard redirect works |
| T03 | Design system install | BUILD_AGENT_A | S | `tailwind.config.ts`, `app/globals.css`, `components/ui/*` (shadcn init + 20 components) | T01 | All shadcn components render without errors |
| T04 | Sidebar + header layout | BUILD_AGENT_A | S | `components/layout/sidebar.tsx`, `components/layout/header.tsx`, `components/layout/engagement-breadcrumb.tsx`, `app/dashboard/layout.tsx` | T02, T03 | Authenticated user sees sidebar + header |
| T05 | Database schema — all tables | BUILD_AGENT_A | L | All files in `db/schema/` (18 files), `db/schema/index.ts`, `db/index.ts` | T01 | `npm run db:generate` produces valid migration SQL |
| T06 | First DB migration | BUILD_AGENT_A | XS | `db/migrations/0000_initial.sql` | T05 | `npm run db:migrate` completes; all 20 tables exist in Neon |
| T07 | Seed data files | BUILD_AGENT_B | M | All 11 files in `data/seed/*.json` | T01 | All JSON files parseable; dimensions sum to weight 1.0 |
| T08 | Seed script | BUILD_AGENT_A | S | `scripts/seed.ts` | T06, T07 | `npm run db:seed` loads all seed data; maturity_bands has 4 rows |
| T09 | Auth helpers + RBAC matrix | BUILD_AGENT_A | M | `lib/auth/index.ts`, `lib/auth/permissions.ts`, `lib/auth/tenant.ts`, `lib/auth/with-auth.ts` | T02 | `can()` function passes all 168+ matrix assertions |
| T10 | API response utilities | BUILD_AGENT_A | XS | `lib/utils/api-response.ts`, `lib/utils/audit.ts`, `lib/utils/request-id.ts` | T01 | `apiSuccess()` and `apiError()` return correct shaped responses |
| T11 | AI generation wrapper + models | BUILD_AGENT_C | M | `lib/ai/index.ts`, `lib/ai/models.ts`, `lib/ai/prompts/` (10 empty MD files) | T01 | `generateStructuredOutput()` callable; throws `AgentGenerationError` on failure |
| T12 | Dashboard scaffold | BUILD_AGENT_A | XS | `app/dashboard/page.tsx`, `app/dashboard/loading.tsx` | T02, T04 | Authenticated user sees empty dashboard with "Create engagement" CTA |
| T13 | Redis client + pub/sub | BUILD_AGENT_A | XS | `lib/redis/index.ts` | T01 | `getRedis().publish()` and `subscribe()` callable |
| T14 | Phase 0 typecheck + lint | REVIEWER | XS | — | T01–T13 | `npm run typecheck` passes; `npm run lint` passes; zero errors |

---

## Phase 1: MVP 1 Modules (Sprints 1–4)

| # | Task | Owner | Complexity | Key Files | Depends on | Done when |
|---|------|-------|-----------|----------|-----------|-----------|
| T15 | Admin-Governance module | BUILD_AGENT_B | M | `modules/admin-governance/domain/`, `service/permission-service.ts`, `service/audit-log-service.ts`, `service/tenant-isolation-service.ts` | T09, T10 | Permission service unit tests pass (30 cases) |
| T16 | Admin UI | BUILD_AGENT_B | S | `modules/admin-governance/ui/admin-console.tsx`, `modules/admin-governance/ui/audit-log-view.tsx`, `app/admin/` pages | T15, T03 | Admin pages render; role change works for PLATFORM_ADMIN |
| T17 | Knowledge Repository module | BUILD_AGENT_B | M | `modules/knowledge-repository/service/content-service.ts`, `service/benchmark-service.ts` | T08 | `getActiveAssessmentTemplate()` returns seeded template with 9 dimensions |
| T18 | Engagement domain + repository | BUILD_AGENT_B | M | `modules/engagement/domain/`, `modules/engagement/repository/engagement-repository.ts` | T06, T09 | CRUD operations on clients and engagements with tenant isolation |
| T19 | Engagement service | BUILD_AGENT_B | M | `modules/engagement/service/engagement-service.ts` | T15, T18 | `createEngagement()` writes audit log; service tests pass |
| T20 | Engagement API routes | BUILD_AGENT_B | M | `app/api/clients/route.ts`, `app/api/engagements/route.ts`, `app/api/engagements/[id]/route.ts`, `app/api/engagements/[id]/stakeholders/route.ts` | T19 | POST /api/engagements returns 201 with engagement; GET scoped to tenant |
| T21 | Engagement UI | BUILD_AGENT_B | L | `modules/engagement/ui/engagement-list.tsx`, `engagement-wizard.tsx`, `stakeholder-map.tsx`, `engagement-detail.tsx`, `app/engagements/` pages | T20, T03 | Wizard creates engagement end-to-end; stakeholder table shows completion |
| T22 | Assessment template service | BUILD_AGENT_B | S | `modules/assessment/service/template-service.ts` | T17 | `getTemplateWithQuestions()` returns questions filtered by persona |
| T23 | Assessment run service | BUILD_AGENT_B | M | `modules/assessment/service/assessment-run-service.ts`, `service/response-service.ts`, `repository/assessment-repository.ts` | T18, T22 | Launch run, save responses, calculate completion rate |
| T24 | Assessment API routes | BUILD_AGENT_B | M | `app/api/assessment-templates/route.ts`, `app/api/engagements/[id]/assessment-runs/route.ts`, `app/api/assessment-runs/[id]/questions/route.ts`, `app/api/assessment-runs/[id]/responses/route.ts` | T23 | POST /api/engagements/[id]/assessment-runs returns run; GET questions paginated |
| T25 | Survey runner UI | BUILD_AGENT_B | L | `modules/assessment/ui/survey-runner.tsx`, `assessment-progress.tsx`, `evidence-uploader.tsx`, `app/engagements/[id]/assessments/` pages | T24, T03 | Stakeholder can answer 5 questions + save draft; progress bar updates |
| T26 | Evidence upload + blob storage | BUILD_AGENT_A | S | `lib/storage/blob.ts`, `app/api/upload/evidence/route.ts` | T11 | File upload stores in Vercel Blob; `blobId` returned and storable |
| T27 | Maturity scoring service | BUILD_AGENT_B | L | `modules/maturity-index/service/scoring-service.ts`, `repository/maturity-repository.ts`, `domain/types.ts` | T23 | Scoring service unit tests pass (30+ cases); deterministic verified |
| T28 | Maturity calculation API + workflow | BUILD_AGENT_C | M | `app/api/engagements/[id]/calculate-maturity/route.ts`, `app/api/engagements/[id]/maturity-score/route.ts`, `workflows/generate-maturity-report.ts` | T27, T13, T11 | POST triggers Inngest workflow; score saved to DB after workflow completes |
| T29 | Maturity interpretation agent | BUILD_AGENT_C | M | `lib/agents/maturity-interpretation/instructions.md`, `schema.ts`, `run.ts`, `tests.ts` | T11 | Agent produces schema-valid output; happy path eval passes |
| T30 | Maturity score UI | BUILD_AGENT_B | M | `modules/maturity-index/ui/maturity-score-card.tsx`, `dimension-score-grid.tsx`, `components/charts/radar-chart.tsx`, `app/engagements/[id]/maturity/page.tsx` | T28, T03 | Score card renders with correct band badge + radar chart |
| T31 | SSE workflow progress | BUILD_AGENT_A | S | `app/api/engagements/[id]/workflow-events/route.ts` | T13 | EventSource connects; workflow events stream to client |
| T32 | Framework quadrant service | BUILD_AGENT_B | M | `modules/framework-library/service/quadrant-service.ts`, `framework-service.ts`, `domain/types.ts`, `repository/framework-repository.ts` | T17, T27 | Quadrant service unit tests pass (6 boundary cases) |
| T33 | Framework API routes | BUILD_AGENT_B | S | `app/api/frameworks/route.ts`, `app/api/engagements/[id]/framework-results/route.ts` | T32 | All 8 frameworks evaluated from maturity score; results saved |
| T34 | Framework UI | BUILD_AGENT_B | M | `modules/framework-library/ui/framework-canvas.tsx`, `quadrant-result-card.tsx`, `app/engagements/[id]/frameworks/page.tsx` | T33, T03 | 8 2×2 canvases render with correct quadrant highlight |
| T35 | Inngest setup | BUILD_AGENT_A | S | `app/api/inngest/route.ts`, `lib/workflow/inngest.ts`, `lib/workflow/events.ts` | T01 | Inngest function registers; test event fires |
| T36 | Expert audit module | BUILD_AGENT_B | L | `modules/expert-audit/service/review-task-service.ts`, `approval-service.ts`, `repository/review-repository.ts`, API routes | T15, T11 | Create review task; approve triggers Inngest approval event |
| T37 | Expert audit UI | BUILD_AGENT_B | L | `modules/expert-audit/ui/review-inbox.tsx`, `artifact-review-panel.tsx`, `comment-thread.tsx`, `app/reviews/` pages | T36, T03 | Reviewer sees pending tasks; can approve/reject; approval fires event |
| T38 | Workshop synthesis agent | BUILD_AGENT_C | M | `lib/agents/workshop-synthesis/` (5 files) | T11 | Agent produces schema-valid workshop summary with themes + pain points |
| T39 | Workshop input API + reporting module | BUILD_AGENT_B | M | `app/api/engagements/[id]/workshop-inputs/route.ts`, `modules/reporting/service/report-service.ts`, `export-service.ts` | T36 | POST workshop input; report generation assembles approved artifacts only |
| T40 | Report agent | BUILD_AGENT_C | M | `lib/agents/report/` (5 files), `lib/ai/prompts/report-narrative.md` | T11, T29 | Report agent assembles narrative from approved artifacts; schema-valid |
| T41 | Report UI | BUILD_AGENT_B | M | `modules/reporting/ui/executive-dashboard.tsx`, `report-builder.tsx`, `report-preview.tsx`, `app/engagements/[id]/reports/page.tsx` | T40, T03 | Report preview renders; HTML export downloads |
| T42 | Generate maturity workflow — complete | BUILD_AGENT_C | M | `workflows/generate-maturity-report.ts` (full implementation from Section G.2) | T28, T29, T35, T36 | End-to-end: workflow triggers → agent runs → review task created → approval event → workflow complete |
| T43 | Clerk webhook handler | BUILD_AGENT_A | S | `app/api/webhooks/clerk/route.ts` | T02, T06 | User.created event syncs to `users` table |
| T44 | MVP 1 E2E tests | REVIEWER | L | `tests/e2e/journey-1-*.spec.ts` through `journey-5-*.spec.ts` | T25, T30, T37, T41 | All 5 E2E journeys pass in CI |
| T45 | Admin pages + audit log view | BUILD_AGENT_B | S | `app/admin/content/page.tsx`, `app/admin/users/page.tsx`, `app/admin/audit-logs/page.tsx` | T16, T17 | Admin pages render correct data; audit log table filters work |

---

## Phase 2: MVP 2 — Opportunity Discovery (Sprint 5–6)

| # | Task | Owner | Complexity | Key Files | Depends on | Done when |
|---|------|-------|-----------|----------|-----------|-----------|
| T46 | Use case domain + repository | BUILD_AGENT_B | S | `modules/use-case-discovery/domain/`, `repository/use-case-repository.ts` | T06 | Use case CRUD with tenant isolation |
| T47 | Value chain service | BUILD_AGENT_B | S | `modules/use-case-discovery/service/value-chain-service.ts` | T17, T46 | Returns correct value chain map for SaaS + enterprise |
| T48 | Use case discovery agent | BUILD_AGENT_C | M | `lib/agents/use-case-discovery/` (5 files), `lib/ai/prompts/use-case-discovery.md` | T11 | Agent produces 5–15 use cases; all reference evidence from input |
| T49 | Use case discovery service | BUILD_AGENT_B | L | `modules/use-case-discovery/service/use-case-discovery-service.ts` | T47, T48, T27 | Requires maturity score; saves use cases to DB; service tests pass |
| T50 | Use case + workflow APIs | BUILD_AGENT_B | M | `app/api/engagements/[id]/generate-use-cases/route.ts`, `app/api/engagements/[id]/use-cases/route.ts`, `app/api/use-cases/[id]/score/route.ts` | T49, T35 | Triggers workflow; returns use case list scoped to tenant |
| T51 | Generate use case portfolio workflow | BUILD_AGENT_C | M | `workflows/generate-use-case-portfolio.ts` | T38, T48, T50 | Full workflow: synthesis → discovery → hotspots → review gate |
| T52 | Hotspots agent | BUILD_AGENT_C | S | `lib/agents/hotspots-whitespaces/` (5 files), `lib/ai/prompts/hotspots-whitespaces.md` | T11 | Agent produces heatmap + hotspots + whitespaces; schema-valid |
| T53 | Hotspot service | BUILD_AGENT_B | S | `modules/hotspots-whitespaces/service/hotspot-service.ts` | T52, T49 | Requires validated use cases; service tests pass |
| T54 | Use case + hotspot UI | BUILD_AGENT_B | L | All use-case-discovery and hotspots-whitespaces UI components, `app/engagements/[id]/use-cases/page.tsx`, `app/engagements/[id]/hotspots/page.tsx` | T50, T53, T03 | Use case list renders; heatmap scatter chart plots correctly |
| T55 | Prioritization service + agent | BUILD_AGENT_B | L | `modules/prioritization/service/prioritization-service.ts`, `lib/agents/prioritization/` (5 files) | T46, T49 | Score any use case; priority band assigned correctly; tests pass |
| T56 | Priority matrix UI | BUILD_AGENT_B | M | `modules/prioritization/ui/priority-matrix.tsx`, `use-case-portfolio.tsx` | T55, T03 | Portfolio kanban view renders 4 columns; scatter chart shows use cases |
| T57 | MVP 2 E2E tests | REVIEWER | M | `tests/e2e/journey-6-*.spec.ts` | T54, T56 | Journey 6 E2E passes in CI |

---

## Phase 3: MVP 3 — Decision Enablement (Sprint 7–8)

| # | Task | Owner | Complexity | Key Files | Depends on | Done when |
|---|------|-------|-----------|----------|-----------|-----------|
| T58 | Calculator templates service | BUILD_AGENT_B | M | `modules/calculator/service/calculator-template-service.ts` | T17 | `runCalculator()` correct; no-eval security test passes |
| T59 | Business case agent | BUILD_AGENT_C | M | `lib/agents/business-case/` (5 files), `lib/ai/prompts/business-case.md` | T11 | Agent uses only provided calculator numbers; tests pass |
| T60 | Business case service + API | BUILD_AGENT_B | M | `modules/calculator/service/business-case-service.ts`, `repository/calculator-repository.ts`, `app/api/use-cases/[id]/business-case/route.ts`, `workflows/generate-business-case.ts` | T58, T59, T35, T36 | Full workflow: calculate → agent → review gate → approved → accessible |
| T61 | Calculator UI | BUILD_AGENT_B | M | `modules/calculator/ui/calculator-form.tsx`, `business-case-summary.tsx`, `app/engagements/[id]/calculators/page.tsx` | T60, T03 | Form validates inputs; live preview of outputs; submits workflow |
| T62 | Risk of inaction agent | BUILD_AGENT_C | M | `lib/agents/risk-of-inaction/` (5 files), `lib/ai/prompts/risk-of-inaction.md` | T11 | Agent produces risk categories + VAR range; assumptions listed |
| T63 | Risk service + API + workflow | BUILD_AGENT_B | M | `modules/risk-of-inaction/service/risk-assessment-service.ts`, `repository/risk-repository.ts`, `app/api/engagements/[id]/risk-analysis/route.ts`, `workflows/generate-risk-view.ts` | T62, T35, T36 | Full risk workflow end-to-end |
| T64 | Risk UI | BUILD_AGENT_B | S | `modules/risk-of-inaction/ui/risk-of-inaction-view.tsx`, `value-at-risk-card.tsx`, `app/engagements/[id]/risk/page.tsx` | T63, T03 | Risk view renders; VAR card shows on engagement hub |
| T65 | Blueprint agent | BUILD_AGENT_C | M | `lib/agents/blueprint/` (5 files), `lib/ai/prompts/blueprint-generation.md` | T11 | Quick Win cases in 0-90 days; Foundation in 3-6 months; schema-valid |
| T66 | Blueprint service + API + workflow | BUILD_AGENT_B | L | `modules/blueprint/service/blueprint-service.ts`, `roadmap-service.ts`, `budget-estimation-service.ts`, `repository/blueprint-repository.ts`, APIs, `workflows/generate-blueprint.ts` | T55, T60, T65, T35, T36 | Blueprint generated; roadmap items in DB; review gate enforced |
| T67 | Blueprint UI | BUILD_AGENT_B | L | `modules/blueprint/ui/blueprint-editor.tsx`, `roadmap-timeline.tsx`, `budget-roadmap.tsx`, `app/engagements/[id]/blueprint/page.tsx` | T66, T03 | 4-horizon timeline renders; budget bar chart shows; CAPTAIN badges visible |
| T68 | Export workflow | BUILD_AGENT_A | S | `workflows/export-report.ts` | T39, T35 | Approved report exports to HTML; `exportUrl` written to DB; download works |
| T69 | MVP 3 E2E tests | REVIEWER | M | `tests/e2e/journey-7-*.spec.ts` | T61, T64, T67 | Journey 7 E2E passes in CI |

---

## Phase 4: MVP 4 — Transformation Simulator (Sprint 9)

| # | Task | Owner | Complexity | Key Files | Depends on | Done when |
|---|------|-------|-----------|----------|-----------|-----------|
| T70 | Simulation domain + repository | BUILD_AGENT_B | S | `modules/simulator/domain/`, `repository/simulation-repository.ts` | T06 | Simulation CRUD with tenant isolation |
| T71 | Simulation service — deterministic | BUILD_AGENT_B | L | `modules/simulator/service/simulation-service.ts` (calculateUplift), unit tests | T27, T70 | Uplift accumulates correctly; clamps at 100; tests pass |
| T72 | Simulation agent | BUILD_AGENT_C | M | `lib/agents/simulation/` (5 files), `lib/ai/prompts/simulation.md` | T11 | Agent produces narrative; does NOT alter pre-calculated scores |
| T73 | Simulation service — full + workflow | BUILD_AGENT_B | M | `simulation-service.ts` (createScenario), `org-impact-service.ts`, `app/api/engagements/[id]/simulation-scenarios/`, `workflows/run-simulation.ts` | T71, T72, T35 | Full scenario creation end-to-end; narrative attached |
| T74 | Simulator preview API | BUILD_AGENT_B | XS | `app/api/engagements/[id]/simulation-scenarios/preview/route.ts` | T71 | Returns uplift in < 200ms (no AI call) |
| T75 | Simulator UI | BUILD_AGENT_B | XL | All simulator UI components, `app/engagements/[id]/simulator/page.tsx` | T73, T74, T03 | Live preview updates on selection; before/after radar chart shows; save scenario works |

---

## Final Integration and Hardening (Sprint 10)

| # | Task | Owner | Complexity | Key Files | Depends on | Done when |
|---|------|-------|-----------|----------|-----------|-----------|
| T76 | Security hardening | REVIEWER | M | `next.config.ts` headers, rate limiting, CORS, env var audit | All | `npm run lint` + security headers present in responses |
| T77 | Full E2E regression | REVIEWER | M | All 7 journey spec files | All | All 7 E2E journeys pass in CI on staging |
| T78 | Agent evals baseline | BUILD_AGENT_C | M | `evals/cases.jsonl` (20+ cases), `evals/run-evals.ts` | All | CI evals pass on main branch; golden files committed |
| T79 | Performance audit | REVIEWER | S | Neon Query Insights, Vercel Analytics | All | No query > 500ms; all API routes < 2s P95 |
| T80 | Accessibility audit | REVIEWER | S | All UI pages | T41, T54, T67, T75 | WCAG AA: no critical violations |
| T81 | Production deployment | REVIEWER | M | Vercel production config, Neon production migration, seed | T77, T78 | Production URL live; seed data loaded; first PLATFORM_ADMIN invited |

---

## Build Sequence Visual Summary

```
T01 (init)
├── T02 (auth)         ──┐
├── T03 (design)       ──┤─→ T04 (layout) ──→ T12 (dashboard)
├── T05 (schema) ──→ T06 (migrate) ──→ T07+T08 (seed)
├── T09 (RBAC)         ──┤
└── T10 (API utils)    ──┤

T09+T10 ──→ T15 (admin-governance) ──→ T17 (knowledge repo)
  └──────────────────────────────────→ T18 (engagement repo) ──→ T19 (service) ──→ T20 (API) ──→ T21 (UI)
                                        T22 (template svc) ──→ T23 (run svc) ──→ T24 (API) ──→ T25 (survey UI)

T27 (scoring) ──→ T28 (maturity API) ──→ T29 (interp agent) ──→ T30 (score UI)
  └───────────────────────────────────→ T32 (framework svc) ──→ T33 (API) ──→ T34 (UI)

T36 (expert audit) + T35 (Inngest) ──→ T37 (audit UI)
T38 (workshop agent) + T40 (report agent) ──→ T39+T41 (reporting)
T42 (maturity workflow complete) → MVP 1 ✓

T49 (discovery svc) ──→ T50 (APIs) ──→ T51 (workflow) ──→ T54 (UI)
T55 (prioritization) ──→ T56 (UI) → MVP 2 ✓

T58+T59 ──→ T60 ──→ T61 (calculator UI)
T62+T63 ──→ T64 (risk UI)
T65+T66 ──→ T67 (blueprint UI)
T68 (export workflow) → MVP 3 ✓

T71+T72 ──→ T73 ──→ T74 ──→ T75 (simulator) → MVP 4 ✓

T76+T77+T78+T79+T80 ──→ T81 (production) ✓
```
