# Section P — Open Architectural Decisions: Recommendations

**These 10 decisions gate the entire implementation. All are resolved here.**  
Every resolution is grounded in AIDEA's build philosophy and non-negotiable constraints.

---

## P.1 Auth Provider

**Decision:** Use **Clerk** with Organization support.

**Rationale:**
- Clerk's Organizations model maps directly to AIDEA's multi-tenant requirement: one org = one tenant, out of the box.
- Custom roles (`org:consultant`, `org:reviewer`, etc.) sync to DB via webhook, enabling the full 7-role RBAC matrix without building a custom auth system.
- Clerk handles MFA, SSO, magic links, and session management without custom code — critical for an enterprise consulting platform.
- Auth.js would require custom session management, tenant isolation logic, and role sync code — all AIDEA-specific undifferentiated work.
- Enterprise SSO is available in Clerk's enterprise tier without architectural changes.

**Trade-offs accepted:**
- Dependency on Clerk's pricing and SLA. Mitigated: Clerk's `external_identity_id` + our `users` table means the app can theoretically switch providers by swapping the webhook handler and middleware.
- Clerk's free tier limits organizations to 3. Development uses a single org; staging uses a second org.

**Implementation:** Section C fully defines the Clerk integration.

---

## P.2 ORM

**Decision:** Use **Drizzle ORM**.

**Rationale:**
- Drizzle is type-safe at the query level — `$type<T>()` on JSON columns, typed relations, and the query builder all produce TypeScript types that catch tenant isolation bugs at compile time.
- Drizzle's `neon-http` driver is optimized for serverless (Vercel Edge / serverless functions) — no persistent connection overhead.
- Drizzle migrations are plain SQL files, easy to inspect, version control, and roll back.
- Prisma's Rust binary is problematic on Vercel Edge; its schema format is less flexible for AIDEA's many JSON columns.
- Drizzle's explicit `where` clauses make it harder to accidentally omit `tenant_id` filters — a security constraint, not just convenience.

**Trade-offs accepted:**
- Drizzle has fewer community recipes than Prisma. Mitigated: AIDEA's module-level repositories abstract away ORM internals, so ORM can be swapped at the repository layer if needed.
- Drizzle Studio is less mature than Prisma Studio. Mitigated: Neon's built-in SQL editor fills this gap.

**Implementation:** Section B provides all Drizzle table definitions.

---

## P.3 Deployment Target

**Decision:** **Vercel-first**.

**Rationale:**
- The entire stack (Next.js, Neon, Vercel Blob, Inngest) is designed for Vercel deployment. Running elsewhere creates unnecessary complexity during MVP.
- Vercel's Edge Network handles static assets, API route caching, and global distribution without configuration.
- Preview deployments per PR are critical for consultant demo workflows.
- Container-first deployment is valid for Phase 2+ when enterprise customers require on-premise or private cloud hosting. The modular monolith and environment-variable-driven config make migration straightforward.

**Trade-offs accepted:**
- Vercel's 10-second serverless timeout on Hobby plan. Mitigated: long-running operations (AI generation, report export) run as Inngest workflows, not in direct API routes.
- Vendor lock-in on Vercel Blob and some API patterns. Mitigated: `lib/storage/` abstraction wraps Blob calls behind an interface swappable for S3.

**Implementation:** Section N covers the full Vercel project configuration.

---

## P.4 AI Provider Strategy

**Decision:** **Vercel AI SDK with direct provider routing** (Anthropic for interpretation/narrative, OpenAI GPT-4o for structured extraction).

**Rationale:**
- The Vercel AI SDK's `generateObject()` with Zod schemas is the most reliable path to structured, validated JSON output from LLMs.
- Model routing by agent type (Claude for nuanced language, GPT-4o for schema compliance) plays to each model's strengths.
- A single Vercel AI Gateway would add latency and cost; direct provider calls are simpler at MVP scale.
- All AI calls are wrapped in `generateStructuredOutput()` (Section D.8), so switching providers means changing `MODEL_CONFIG` only.

**Trade-offs accepted:**
- Two API keys to manage (Anthropic + OpenAI). Mitigated: both are single env vars with no other infrastructure implications.
- No built-in caching of AI outputs. Mitigated: `input_hash` on `ai_artifacts` table enables deduplication — if same inputs produce same hash, return existing artifact.

**Implementation:** `lib/ai/models.ts` defines the full model routing table.

---

## P.5 Report Export Strategy

**Decision:** **HTML-first; PDF via headless browser server action later**.

**Rationale:**
- HTML reports rendered server-side from approved artifact data are the fastest MVP path. They are fully functional for email attachment and browser print.
- Puppeteer/Playwright PDF generation can be added as a background Inngest workflow in Phase 2 without changing the report data model.
- PPT/PPTX generation is post-MVP backlog.

**Trade-offs accepted:**
- HTML reports require the recipient to have a browser and be connected. For MVP this is acceptable — all consultants have browsers.
- Styling consistency across browsers: mitigated by using Tailwind's `@print` utilities.

**Implementation:** `modules/reporting/service/export-service.ts` generates HTML as a string, stores in Vercel Blob, and returns the URL.

---

## P.6 Benchmark Data Strategy

**Decision:** **Manual seed pack first** (`data/seed/benchmark-pack.json`); anonymized aggregated benchmarks in Phase 2+.

**Rationale:**
- AIDEA has no real engagement data at MVP. Hardcoded benchmark ranges (e.g., "SaaS companies average 52 on AI adoption") are sufficient for the confidence score and comparison narrative.
- An automated benchmark aggregation pipeline requires privacy controls, statistical minimums, and consent management — all post-MVP concerns.
- Benchmark data is versioned alongside other seed data so it can be updated without code changes.

**Trade-offs accepted:**
- Benchmark ranges are estimates at MVP. Every benchmark comparison in AI-generated outputs is explicitly labeled as an industry estimate, not empirical data from AIDEA engagements.

**Implementation:** `data/seed/benchmark-pack.json` stores static ranges per industry/segment. `modules/knowledge-repository/service/benchmark-service.ts` reads and returns them.

---

## P.7 Multi-Tenancy Model

**Decision:** **Shared database with mandatory `tenant_id` scoping on every table**.

**Rationale:**
- Shared DB is correct for MVP and most clients. Neon's serverless Postgres scales horizontally.
- Database-per-tenant adds operational overhead (connection pooling, migration management, backup strategy) that provides no benefit until a specific large-enterprise client demands it.
- The `tenant_id` on every table, enforced by the repository pattern and `tenantScope()` helper (Section C.5), provides logical isolation equivalent to physical isolation for 99% of security requirements.
- AIDEA's RBAC model (consultants only see their assigned engagements) provides a second isolation layer above tenant isolation.

**Trade-offs accepted:**
- Noisy neighbor risk at very high scale. Mitigated: Neon branch-per-large-client option is available post-MVP by changing the `DATABASE_URL` env var per org.
- A miscoded query that omits `tenant_id` could expose cross-client data. Mitigated: `tenantScope()` helper is mandatory in all repositories; code review checklist item.

**Implementation:** Section C.5 defines the `tenantScope()` pattern and `assertTenantOwnership()`.

---

## P.8 Document Ingestion

**Decision:** **Vercel Blob attachment storage only (MVP)**. No RAG pipeline or semantic document analysis until Phase 2.

**Rationale:**
- Evidence files uploaded during assessments are stored as Vercel Blob objects. Their `blobId` is stored in `assessment_responses.evidence_refs_json` and `ai_artifacts.evidence_refs_json`.
- AI agents receive the textual content of the engagement (assessment responses, workshop notes, pain points) as structured input — not raw document bytes. This is sufficient for MVP quality.
- A full RAG pipeline (embedding, vector store, retrieval) requires significant infrastructure and adds latency. Post-MVP, this enables richer evidence linking and document-grounded narratives.

**Trade-offs accepted:**
- Agents cannot "read" an uploaded PDF. The consultant or stakeholder must summarize relevant document content in the free-text comment field or workshop notes.
- Mitigated: The AIDEA product is designed as a survey-first, workshop-first platform. Documents are supporting evidence, not primary input.

**Implementation:** `lib/storage/blob.ts` wraps `@vercel/blob` with `uploadEvidence(file)` and `getEvidenceUrl(blobId)`.

---

## P.9 Simulator Sophistication

**Decision:** **Deterministic rules first; AI narrative layer second**. No probabilistic model in MVP.

**Rationale:**
- Deterministic rules = the maturity uplift contribution of each roadmap item is encoded in `roadmap_items.maturity_impact_json` (a map of `dimensionId → upliftPoints`). Simulation = sum the selected items' impacts.
- This produces reproducible, auditable results — consistent with the build philosophy of "deterministic scoring."
- AI is used only to generate the explanatory narrative after calculations complete. This keeps the core calculation expert-defensible.
- A probabilistic model (Monte Carlo, Bayesian) is appropriate when AIDEA has historical outcome data from completed engagements — post-MVP.

**Trade-offs accepted:**
- Uplift estimates in roadmap item metadata are consultant-entered estimates, not derived from historical data. Explicitly labeled as estimates in UI.

**Implementation:** `modules/simulator/service/simulation-service.ts` calculates the projection deterministically. `lib/agents/simulation/run.ts` generates the narrative using the pre-calculated results.

---

## P.10 CAPTAIN Integration

**Decision:** **Separate product — map use cases to CAPTAIN via `recommendedEnablers` only**.

**Rationale:**
- CAPTAIN (Conversational AI Platform) is a distinct Happiest Minds product. AIDEA does not call CAPTAIN APIs or embed CAPTAIN components in MVP.
- Use cases that warrant CAPTAIN are tagged with `"CAPTAIN"` in their `recommended_enablers_json` array. This appears in the Executive Dashboard, use case cards, and blueprint.
- A deeper integration (e.g., one-click "launch CAPTAIN project from use case") is a post-MVP product partnership feature.
- Building a CAPTAIN API integration now creates a dependency on CAPTAIN's API stability, which is out of AIDEA's control.

**Trade-offs accepted:**
- The CAPTAIN "connection" at MVP is informational only (a label + description). Clients cannot directly act on it from within AIDEA.
- Mitigated: Blueprint section explicitly lists recommended enablers per initiative. Sales team can pick up from there.

**Implementation:** `data/seed/use-case-library.json` entries include `"CAPTAIN"` in their `recommendedEnablers` where applicable. No code integration required.

---

## P.11 Confidence Score Formula (Documented Assumption)

*This is not one of the 10 open decisions from the architecture doc, but the source docs do not provide an exact formula. This section defines one concretely so the scoring service can implement it.*

```
confidenceScore = clamp(0.0, 1.0,
    (completionWeight  × completionRate)
  + (personaWeight     × personaCoverageRate)
  + (evidenceWeight    × evidenceRate)
  + (validationBonus   × consultantValidated)
  + (benchmarkBonus    × benchmarkAvailable)
)

Where:
  completionWeight   = 0.30   completionRate   = submittedResponses / totalQuestions (0–1)
  personaWeight      = 0.25   personaCoverageRate = personasWithResponses / totalPersonas (0–1)
  evidenceWeight     = 0.20   evidenceRate     = questionsWithEvidence / totalQuestions (0–1)
  validationBonus    = 0.15   consultantValidated = 1 if any dimension reviewed, else 0
  benchmarkBonus     = 0.10   benchmarkAvailable  = 1 if benchmark data exists for client segment, else 0

Threshold: confidenceScore < 0.6 → trigger warning to collect more evidence before publishing
```

This formula is stored in `modules/maturity-index/service/scoring-service.ts` and tested in `modules/maturity-index/tests/scoring-service.test.ts`.
