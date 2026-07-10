# ACOS ↔ AIDEA Platform Sync Analysis

**Date:** July 2026  
**Analyst:** Documentation Architect  
**Status:** Active — requires remediation actions

---

## Executive Summary

AIDEA (AI-Driven, Expert-Audited Consulting Platform) is the **concrete product implementation** of the ACOS methodology. ACOS is the intellectual operating system and framework IP; AIDEA is the software platform that operationalizes it.

The two bodies of work are **conceptually aligned** at the mission level but have **significant structural gaps** that will cause confusion for developers, architects, and consultants if not bridged:

1. The AIDEA Dev Handoff Pack lives entirely outside the `docs/` repository — it is invisible to anyone working from ACOS documentation.
2. AIDEA introduces platform-specific constructs (Product 4.0 maturity model, value chain maps, 2x2 frameworks, agent specs) that are not captured in any ACOS doc.
3. Several ACOS framework domains (SIF™, ERGF™, Organizational Memory, Reasoning Framework) have no clear counterpart in AIDEA's implementation scope.
4. All ACOS engineering docs are empty shells — the actual technology stack, data model, and API contracts exist only in the AIDEA pack.

---

## 1. What Each Document Set Represents

| Dimension | ACOS docs/ | AIDEA Dev Handoff Pack |
|-----------|-----------|------------------------|
| Nature | Framework IP + architectural principles | Product implementation specifications |
| Audience | Architects, framework authors, consulting leaders | Engineering squads, agentic build systems |
| Specificity | Conceptual to architectural | Implementation-ready |
| Technology | Agnostic | Next.js / TypeScript / Postgres / Drizzle / Vercel |
| Completeness | Engineering sections are empty | BRD, PRD, Agent Spec, Data Model, APIs, Sprint Plan, Build Guide — all complete |
| Location | `docs/` | `AIDEA Platform/Dev Handoff Pack/` — **outside docs** |

---

## 2. Framework Mapping: ACOS ↔ AIDEA

### 2.1 Consulting Frameworks

| ACOS Framework | AIDEA Module Equivalent | Alignment Status | Gap Description |
|----------------|------------------------|------------------|-----------------|
| **EARF™** Enterprise AI Readiness | Module 2: Product 4.0 Maturity Index Engine + Module 3: Self-Assessment Engine | ⚠️ Partial | EARF has 10 parts covering full enterprise AI readiness. AIDEA implements a specific "Product 4.0" maturity model with 9 weighted dimensions. The Product 4.0 model is AIDEA-specific IP not documented in any ACOS doc. |
| **SIF™** Stakeholder Intelligence | Stakeholder entity in Engagement Workspace | 🔴 Critical gap | SIF has 8 parts on stakeholder mapping, influence dynamics, resistance management, and executive sponsorship. AIDEA only has `Stakeholder` as a data entity with name/email/persona/influenceLevel fields. Deep SIF methodology is unimplemented. |
| **SODF™** Strategic Opportunity Discovery | Module 5: Use Case Discovery Engine + Module 6: Hotspots & Whitespaces | ✅ Well aligned | Both cover opportunity identification, value chain mapping, pain point analysis, and opportunity qualification. AIDEA adds industry-specific value chain maps (SaaS, Professional Services). |
| **EVIF™** Enterprise Value Intelligence | Module 8: Business Case Calculator (partial) | ⚠️ Partial | EVIF covers full value modeling, scenario analysis, and value realization tracking. AIDEA's calculator covers ROI, payback, and benefit estimation but is narrower in scope. |
| **APOF™** Portfolio Optimization | Module 7: Use Case Prioritization Engine | ⚠️ Partial | APOF covers portfolio construction, dependency mapping, and portfolio governance. AIDEA covers weighted scoring and priority bands (quick win / strategic bet / foundation / defer). Portfolio governance and dependency mapping are absent. |
| **FIBF™** Financial Intelligence & Business Case | Module 8: Cost-Benefit Calculator + Business Case | ✅ Aligned | Both cover investment justification, ROI modeling, payback analysis, and financial communication. AIDEA has 9 specific calculator templates (engineering productivity, test automation, cloud cost, etc.). |
| **ERGF™** Enterprise Risk & Governance | Module 9: Risk of Not Transforming | ⚠️ Partial | ERGF has 8 parts covering risk taxonomy, mitigation architecture, AI ethics, regulatory compliance, and governance operating models. AIDEA's module covers only opportunity cost, value-at-risk, and inaction risk — not regulatory compliance, AI ethics, or governance structures. |
| **ESF™** Enterprise Simulation | Module 10: Transformation Simulator | ✅ Aligned | Both cover scenario modeling, before/after maturity simulation, and outcome projection. AIDEA specifies deterministic rules first, narrative AI layer second. |
| **ERBIF™** Executive Reporting & Board Intelligence | Module 13: Executive Dashboard + Reporting Studio | ✅ Aligned | Both cover executive dashboards, KPI frameworks, and board-ready artifacts. |
| **ATBG™** AI Transformation Blueprint Generator | Module 11: Blueprint Generator | ✅ Aligned | Both synthesize all upstream outputs into a 12–36 month transformation roadmap with budget, governance, and KPIs. |

### 2.2 Core Platform Subsystems

| ACOS Subsystem Doc | AIDEA Counterpart | Alignment Status | Gap |
|--------------------|-------------------|-----------------|-----|
| **Agent Framework** | Runtime Agent Spec (`aidea_03_agent_spec.md`) — 13 agents with full I/O contracts | ✅ Well aligned | AIDEA is MORE specific than ACOS doc. Agents: Orchestrator, Intake, Assessment Guidance, Maturity Interpretation, Workshop Synthesis, Use Case Discovery, Hotspots & Whitespaces, Prioritization, Business Case, Risk of Inaction, Simulation, Blueprint, Report agents. |
| **Workflow Engine** | Durable Workflows (`workflows/*.ts`) — 7 workflow definitions | ✅ Aligned | AIDEA specifies durable workflow pattern with `WorkflowEvent` type system and human approval gates. |
| **Orchestration Engine** | AIDEA Orchestrator Agent | ✅ Aligned | Orchestrator controls phase transitions, handoffs, and approval gates. |
| **Reasoning Framework** | No explicit counterpart | 🔴 Gap | AIDEA has guardrails (don't invent facts, mark assumptions, confidence scores) but no formal reasoning/chain-of-thought architecture. |
| **Knowledge Base & RAG** | Module 14: Knowledge Repository | ⚠️ Partial | AIDEA's knowledge repository covers content management (question banks, frameworks, templates). RAG pipeline, embedding strategy, and retrieval architecture are not specified. |
| **Organizational Memory** | No counterpart | 🔴 Gap | ACOS specifies long-term memory and cross-engagement institutional knowledge. AIDEA has no cross-engagement learning or memory architecture. |
| **Prompt Engineering** | `lib/ai/prompts/` directory + prompt file convention in `aidea_07` | ⚠️ Partial | AIDEA specifies where prompts are stored and that each prompt file must include goal, input/output schema, constraints, tone, and safety rules. But no formal prompt engineering methodology links back to ACOS Prompt Engineering doc. |
| **Event System** | `WorkflowEvent` type in `aidea_architecture.md` | ⚠️ Partial | AIDEA has a workflow event pattern for durable workflow progress. ACOS Event System describes a full event-driven architecture with event bus, schemas, and subscriptions — which AIDEA does not fully specify. |
| **Security** | Module 15: Admin, Security & Governance + `aidea_07` security model | ✅ Aligned | Both cover RBAC, tenant isolation, audit logging, secrets management. AIDEA adds 7 specific roles and detailed data isolation rules. |

---

## 3. What Exists in AIDEA That Is Missing from ACOS Docs

These are AIDEA-specific constructs that have no home in the current `docs/` structure:

### 3.1 Product 4.0 Maturity Model — CRITICAL MISSING IP

AIDEA defines a proprietary maturity model with 9 dimensions and weighted scoring. This is **core IP** that must be documented in ACOS docs.

| Dimension | Weight |
|-----------|--------|
| AI adoption maturity | 18% |
| Engineering productivity maturity | 14% |
| Intelligent operations maturity | 14% |
| Platformization readiness | 12% |
| Commercial model evolution | 12% |
| Business model resilience | 10% |
| Data and knowledge readiness | 8% |
| Security and governance maturity | 6% |
| Operating model maturity | 6% |

Maturity Bands: Product 1.0 (0–25) → Product 2.0 (26–50) → Product 3.0 (51–75) → Product 4.0 (76–100)

**Belongs in:** `docs/architecture/frameworks/EARF/` and `docs/product/aidea/`

### 3.2 Technology Stack — Missing from All Engineering Docs

AIDEA specifies the full implementation stack. None of this exists in ACOS `engineering/` docs:

| Layer | Technology |
|-------|-----------|
| Framework | Next.js App Router |
| Language | TypeScript |
| UI | Tailwind CSS + shadcn/ui |
| AI rendering | AI Elements |
| Database | Postgres (Neon or Supabase) |
| ORM | Drizzle ORM |
| Object storage | Vercel Blob / S3-compatible |
| Cache / Queue | Upstash Redis |
| AI orchestration | Vercel AI SDK |
| Durable workflows | Vercel Workflow DevKit |
| Auth | Clerk / Auth.js / enterprise SSO |
| Deployment | Vercel / containerized |

**Belongs in:** `docs/engineering/README.md` and `docs/engineering/deployment/`

### 3.3 Data Model — 15 Entity Groups Missing

AIDEA's `aidea_04_data_model.md` defines the complete data model: Tenant, User, Role, ClientAccount, Engagement, Stakeholder, AssessmentTemplate, AssessmentDimension, AssessmentQuestion, AssessmentRun, AssessmentResponse, MaturityModel, MaturityBand, MaturityScore, Framework, FrameworkQuadrant, FrameworkResult, ValueChainMap, UseCaseTemplate, UseCase, UseCaseScore, CalculatorTemplate, BusinessCase, RiskModel, RiskAssessment, RoadmapItem, SimulationScenario, Blueprint, ReviewTask, ReportArtifact.

**Belongs in:** `docs/engineering/database/`

### 3.4 API Contracts — Full REST API Spec Missing

AIDEA's `aidea_05_api_contracts.md` defines all API groups with request/response schemas.

**Belongs in:** `docs/engineering/apis/`

### 3.5 Agent Runtime Specifications — 13 Agents with Full I/O Contracts

AIDEA's `aidea_03_agent_spec.md` defines 13 runtime agents with explicit input schemas, output schemas, guardrails, handoff targets, and confidence scoring.

**Belongs in:** `docs/architecture/foundation/agent-framework.md` (or a new `docs/ai/agents/` section)

### 3.6 Sprint / Delivery Plan — Missing from ACOS Docs

AIDEA's `aidea_06_mvp_sprint_plan.md` defines 4 MVP waves (10 weeks each) with sprint-level deliverables and acceptance criteria.

**Belongs in:** A new `docs/engineering/delivery/` section

### 3.7 2x2 Framework Library — 8 Specific Frameworks Missing

AIDEA defines 8 consulting frameworks for strategic slotting:
1. AI Vulnerability vs AI Readiness
2. Technical Debt vs Growth Ambition
3. Automation Potential vs Cost Leakage
4. Workflow Repeatability vs Human Dependency
5. Product Differentiation vs Commoditization Risk
6. Current Pain vs Future Value
7. Business Vulnerability vs Transformation Ambition
8. Benefit Potential vs Investment Required

**Belongs in:** `docs/architecture/frameworks/EARF/` or a new `docs/knowledge/frameworks/` section

### 3.8 Industry Value Chain Maps — Missing

AIDEA specifies value chain maps for:
- Enterprise Software / SaaS (11 stages)
- Professional Services (11 stages)

**Belongs in:** `docs/knowledge/`

### 3.9 Recommended Enablers Mapping — Missing

AIDEA maps use cases to Happiest Minds products: Rel(AI) Build, ELLIPSE 2.0, ELAIRA, SecAIGenie, CAPTAIN, Unify Apps, MontyCloud DAY2, DPA / Modus Ven AI.

**Belongs in:** `docs/product/aidea/` or `docs/knowledge/`

### 3.10 Architecture Diagram and Prototypes — Not in assets/

The AIDEA Platform folder contains:
- `AIDEA Platform Architecture.png` — architecture diagram
- `AIDEA-Platform-Prototype.html` — interactive prototype
- `aidea_agent_architecture.html` — agent architecture diagram

**Belongs in:** `docs/assets/`

---

## 4. What Exists in ACOS Docs That Has No AIDEA Counterpart

These ACOS framework bodies have no corresponding AIDEA implementation scope:

| ACOS Area | AIDEA Status | Recommendation |
|-----------|-------------|----------------|
| **SIF™ deep methodology** (8 parts: influence mapping, resistance management, executive sponsorship) | Only basic stakeholder entity exists | Must be incorporated into AIDEA Engagement Workspace in MVP 2 |
| **ERGF™ governance architecture** (AI ethics, regulatory compliance, governance operating models) | Only risk-of-inaction is implemented | Must be incorporated into AIDEA admin/governance in a future phase |
| **Organizational Memory** (cross-engagement learning, institutional knowledge retention) | Not specified in AIDEA | Design required; likely relevant for benchmark aggregation and knowledge repository |
| **Reasoning Framework** (chain-of-thought architecture, decision models) | Only implicit in agent guardrails | Must be formalized in agent spec and prompt engineering |
| **Full RAG pipeline** (embedding strategy, retrieval design, vector store) | Knowledge repository exists but RAG not specified | Required for knowledge-driven agent enrichment |
| **Event-driven architecture** (event bus, event schema registry, pub/sub patterns) | Only workflow events exist | Required if AIDEA scales beyond single-process deployment |
| **Reference Architecture** (cloud deployment patterns, multi-tenant topology) | Not documented | Required for enterprise customer onboarding |

---

## 5. Open Architecture Decisions in AIDEA Not Reflected in ACOS Docs

AIDEA's `aidea_architecture.md` (Section 35) lists 10 open decisions that should be captured as Architecture Decision Records (ADRs) in ACOS docs:

1. Auth provider: Clerk vs Auth.js vs enterprise SSO abstraction
2. ORM: Drizzle vs Prisma
3. Deployment target: Vercel-first vs enterprise cloud/container-first
4. AI provider strategy: Vercel AI Gateway vs direct OpenAI/Anthropic/Azure OpenAI
5. Report export strategy: HTML-first, PDF later, PPT later
6. Benchmark data source strategy: manual vs anonymized aggregated benchmarks
7. Multi-tenancy model: shared database with tenant scoping vs isolated databases
8. Document ingestion: attachments-only vs full semantic analysis
9. Simulator sophistication: deterministic rules first vs probabilistic model later
10. CAPTAIN integration: separate product vs embedded knowledge layer

**These must be documented as ADRs in:** `docs/architecture/meta-architecture/`

---

## 6. Remediation Actions Required

### Priority 1 — Immediate (structural sync)

| Action | Owner | Target Location |
|--------|-------|----------------|
| Copy AIDEA Dev Handoff Pack into `docs/` | Docs Architect | `docs/engineering/platform/` |
| Document Product 4.0 Maturity Model | Consulting Lead | `docs/product/aidea/` |
| Copy architecture diagram to assets | Docs Architect | `docs/assets/` |
| Add technology stack to engineering docs | Engineering Lead | `docs/engineering/README.md` |

### Priority 2 — Near-term (gap closure)

| Action | Owner | Target Location |
|--------|-------|----------------|
| Populate `docs/engineering/database/` from AIDEA data model | Engineering Lead | `docs/engineering/database/` |
| Populate `docs/engineering/apis/` from AIDEA API contracts | Engineering Lead | `docs/engineering/apis/` |
| Write 10 ADRs from AIDEA open decisions | Architecture Lead | `docs/architecture/meta-architecture/` |
| Document agent runtime spec linkage | AI Lead | `docs/ai/agents/` |
| Add prompt templates for 5 agents | AI Lead | `docs/prompts/` |

### Priority 3 — Medium-term (framework depth)

| Action | Owner | Target Location |
|--------|-------|----------------|
| Map SIF™ methodology to AIDEA Stakeholder module roadmap | Consulting Lead | `docs/architecture/frameworks/SIF/` |
| Expand ERGF™ → AIDEA governance module design | Risk Lead | `docs/architecture/frameworks/ERGF/` |
| Design Organizational Memory for AIDEA | Architecture Lead | `docs/architecture/foundation/organizational-memory.md` |
| Specify RAG pipeline for Knowledge Repository | AI Lead | `docs/architecture/foundation/knowledge-base-rag.md` |
| Specify Reasoning Framework for agent chain-of-thought | AI Lead | `docs/architecture/foundation/reasoning-framework.md` |

---

## 7. Sync Score Summary

| Dimension | Score | Status |
|-----------|-------|--------|
| Mission alignment | 10/10 | ✅ Perfect — both are AI consulting operating systems |
| Framework-to-module mapping | 6/10 | ⚠️ SODF, ESF, ERBIF, ATBG, FIBF well mapped; SIF, ERGF, EVIF partial |
| Platform subsystem coverage | 5/10 | ⚠️ Agent, Workflow, Orchestration, Security aligned; Reasoning, Memory, RAG, Events gapped |
| Engineering documentation | 2/10 | 🔴 AIDEA has full specs; ACOS engineering docs are empty |
| Technology stack visibility | 0/10 | 🔴 Not in ACOS docs at all |
| IP documentation completeness | 4/10 | 🔴 Product 4.0 model, value chains, 2x2 library, enablers mapping all missing from ACOS docs |
| **Overall sync** | **5/10** | ⚠️ Conceptually aligned, structurally fragmented |

---

## 8. Relationship Statement

> ACOS provides the **why** (frameworks, principles, methodology) and the **what** (subsystem contracts, architectural intent).  
> AIDEA provides the **how** (implementation stack, data model, API contracts, agent runtime specs, delivery plan).

Both must be maintained in the same `docs/` repository and explicitly cross-referenced so that:
- Engineers implementing AIDEA can trace every module back to its ACOS framework.
- Consultants using ACOS frameworks can see exactly where each framework is implemented in AIDEA.
- Architects can see which ACOS framework areas have no current AIDEA implementation and plan accordingly.

---

*This analysis should be reviewed quarterly as both ACOS frameworks and AIDEA implementation scope evolve.*
