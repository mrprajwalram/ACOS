# AIDEA Platform — Documentation

**AI-Driven, Expert-Audited Consulting Platform for AI-Native Product 4.0 Transformation**  
*Powered by the ACOS (AI Consulting Operating System) Framework*

---

## What is AIDEA?

AIDEA is Happiest Minds' consulting platform for managing AI-native **Product 4.0 transformation**. It helps enterprise software, SaaS, platform companies, and professional services firms:

- **Assess** AI adoption maturity against the Product 4.0 model
- **Discover** transformation opportunities across their industry value chain
- **Prioritize** use cases using 2x2 frameworks and weighted scoring
- **Quantify** cost, benefit, ROI, and risk of not transforming
- **Simulate** the impact of transformation choices before committing
- **Generate** a 12–36 month AI transformation blueprint
- **Connect** recommendations to execution through Happiest Minds capabilities (Rel(AI) Build, ELLIPSE 2.0, ELAIRA, SecAIGenie, CAPTAIN, Unify Apps, MontyCloud DAY2, DPA / Modus Ven AI)

AIDEA is a **consulting platform first** — not a chatbot, not a dashboard. It is the front door for Product 4.0 transformation engagements, operated by Happiest Minds consultants and their enterprise clients.

---

## What is ACOS?

ACOS (AI Consulting Operating System) is the **intellectual and architectural framework** that powers AIDEA. It provides the ten proprietary consulting frameworks, the agent architecture, the orchestration model, and the engineering principles that AIDEA implements as a product.

> **AIDEA is the product. ACOS is the engine.**

All implementation decisions follow AIDEA's vision. ACOS framework documentation provides the intellectual depth behind each capability.

---

## Key Reference Documents

| Document | Purpose |
|----------|---------|
| [AIDEA-ACOS-BRIDGE.md](AIDEA-ACOS-BRIDGE.md) | Every AIDEA module mapped to its ACOS framework — includes Product 4.0 maturity model, agent catalogue, value chains |
| [SYNC-ANALYSIS.md](SYNC-ANALYSIS.md) | Gap analysis: what aligns, what differs, what needs remediation |
| [engineering/platform/](engineering/platform/README.md) | Full AIDEA Developer Handoff Pack (BRD, PRD, Agent Spec, Data Model, API Contracts, Sprint Plan, Build Guide) |
| [product/aidea/](product/aidea/README.md) | AIDEA product definition, Product 4.0 maturity model, user journeys, build philosophy, module overview |

---

## AIDEA Target Markets

| Segment | Examples |
|---------|---------|
| Enterprise Software / SaaS | ISVs, SaaS platforms, product companies |
| Professional Services | Consulting firms, IT services |
| PE Portfolio Companies | Portfolio optimization and AI readiness |
| GCCs | Global Capability Centres driving AI-native transformation |

**Primary users:** Happiest Minds consultants, engagement managers, industry SMEs, solution architects — plus client-side CTO, CPO, COO, CFO, VP Engineering, and transformation office.

---

## AIDEA Platform Modules

| # | Module | Purpose | ACOS Framework |
|---|--------|---------|---------------|
| 1 | Client & Engagement Workspace | Manage clients, engagements, stakeholders | SIF™ |
| 2 | Product 4.0 Maturity Index Engine | 9-dimension weighted scoring, 4-band classification | EARF™ |
| 3 | Self-Assessment & Survey Engine | Multi-stakeholder persona-specific surveys | EARF™ |
| 4 | 2x2 Framework & Decision Model Library | 8 configurable strategic slotting frameworks | EARF™ / SODF™ |
| 5 | Industry Value Chain & Use Case Discovery | Value-chain-led AI opportunity generation | SODF™ |
| 6 | Opportunity Hotspots & Whitespaces Engine | Pain heatmaps and future opportunity mapping | SODF™ |
| 7 | Use Case Prioritization Engine | Multi-criteria weighted scoring and portfolio ranking | APOF™ |
| 8 | Cost-Benefit & Business Case Calculator | 9 calculator templates, ROI, payback | FIBF™ / EVIF™ |
| 9 | Risk of Not Transforming Engine | Value-at-risk, opportunity cost, inaction risk | ERGF™ |
| 10 | Transformation Simulator | Before/after maturity projection, scenario comparison | ESF™ |
| 11 | Blueprint Generator | 12–36 month roadmap, budget, governance, KPIs | ATBG™ |
| 12 | Expert Audit & Advisory Workspace | Consultant review, approval, and audit trail | Cross-cutting |
| 13 | Executive Dashboard & Reporting Studio | Board-ready dashboards and report exports | ERBIF™ |
| 14 | Knowledge, Content & Benchmark Repository | Reusable consulting IP, question banks, templates | Knowledge Base |
| 15 | Admin, Security & Governance | RBAC, tenant isolation, audit logs | Security |

---

## MVP Build Sequence

| MVP | Scope | Target |
|-----|-------|--------|
| **MVP 1** | Assessment → Maturity Score → Expert Review → Executive Report | Prove the core consulting loop |
| **MVP 2** | Use Case Discovery → Hotspots → Prioritization | Prove opportunity intelligence |
| **MVP 3** | Business Case → Risk Analysis → Blueprint | Prove investment justification |
| **MVP 4** | Transformation Simulator → Scenario Comparison | Prove simulation capability |

---

## Product 4.0 Maturity Model

AIDEA assesses organizations against a 9-dimension Product 4.0 maturity model:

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

**Maturity Bands:** Product 1.0 (0–25) → Product 2.0 (26–50) → Product 3.0 (51–75) → Product 4.0 (76–100)

Full specification: [product/aidea/product-40-maturity-model.md](product/aidea/product-40-maturity-model.md)

---

## ACOS Consulting Framework Series

The ten ACOS frameworks are the intellectual backbone that AIDEA operationalizes:

| # | Framework | Full Name | AIDEA Modules |
|---|-----------|-----------|---------------|
| I | [EARF™](architecture/frameworks/EARF/README.md) | Enterprise AI Readiness Framework | 2, 3, 4 |
| II | [SIF™](architecture/frameworks/SIF/README.md) | Stakeholder Intelligence Framework | 1 |
| III | [SODF™](architecture/frameworks/SODF/README.md) | Strategic Opportunity Discovery Framework | 5, 6 |
| IV | [EVIF™](architecture/frameworks/EVIF/README.md) | Enterprise Value Intelligence Framework | 8 |
| V | [APOF™](architecture/frameworks/APOF/README.md) | AI Portfolio Optimization Framework | 7 |
| VI | [FIBF™](architecture/frameworks/FIBF/README.md) | Financial Intelligence & Business Case Framework | 8 |
| VII | [ERGF™](architecture/frameworks/ERGF/README.md) | Enterprise Risk & Governance Framework | 9 |
| VIII | [ESF™](architecture/frameworks/ESF/README.md) | Enterprise Simulation Framework | 10 |
| IX | [ERBIF™](architecture/frameworks/ERBIF/README.md) | Executive Reporting & Board Intelligence Framework | 13 |
| X | [ATBG™](architecture/frameworks/ATBG/README.md) | AI Transformation Blueprint Generator | 11 |

---

## Documentation Structure

```
docs/
├── README.md                   ← You are here (AIDEA product homepage)
├── AIDEA-ACOS-BRIDGE.md        ← Module-to-framework mapping (canonical)
├── SYNC-ANALYSIS.md            ← Gap analysis between AIDEA and ACOS docs
│
├── product/
│   ├── aidea/                  ← AIDEA canonical product documentation
│   │   ├── product-definition.md
│   │   ├── product-40-maturity-model.md
│   │   ├── user-journeys.md
│   │   ├── build-philosophy.md
│   │   └── module-overview.md
│   ├── 00-product-vision.md    ← ACOS strategic vision (underlying principles)
│   ├── 01-product-philosophy.md
│   └── 02-user-journey.md
│
├── architecture/
│   ├── foundation/             ← Core subsystem architecture
│   ├── frameworks/             ← 10 ACOS consulting frameworks (82 docs)
│   ├── meta-architecture/      ← ADRs and design decisions
│   └── reference-architecture/ ← Deployment patterns
│
├── engineering/
│   ├── platform/               ← AIDEA Dev Handoff Pack (BRD, PRD, Agent Spec, etc.)
│   ├── apis/                   ← API contracts (see platform/05-api-contracts.md)
│   ├── database/               ← Data model (see platform/04-data-model.md)
│   ├── services/               ← Service design
│   ├── events/                 ← Event schemas
│   ├── deployment/             ← Infrastructure and CI/CD
│   ├── monitoring/             ← Observability
│   └── security/               ← Security implementation
│
├── ai/
│   └── agents/                 ← 13 AIDEA runtime agent specifications
├── runtime/                    ← Runtime architecture
├── graphs/                     ← Architecture and knowledge graphs
├── research/                   ← Research and competitive analysis
├── knowledge/                  ← Consulting IP, playbooks, domain expertise
├── demos/                      ← Demonstrations and worked examples
├── assets/diagrams/            ← Architecture diagrams
├── prompts/                    ← Production prompt library
├── templates/                  ← Document and deliverable templates
└── archive/                    ← Deprecated documents
```

---

## Quick Navigation

### For Engineering Teams
- [AIDEA Developer Handoff Pack](engineering/platform/README.md)
- [BRD](engineering/platform/01-brd.md) · [PRD](engineering/platform/02-prd.md) · [Agent Spec](engineering/platform/03-agent-spec.md)
- [Data Model](engineering/platform/04-data-model.md) · [API Contracts](engineering/platform/05-api-contracts.md)
- [Sprint Plan](engineering/platform/06-mvp-sprint-plan.md) · [Build Guide](engineering/platform/07-technical-build-guide.md)
- [Full Platform Architecture](engineering/platform/architecture.md)

### For Consulting Teams
- [AIDEA Product Definition](product/aidea/product-definition.md)
- [Product 4.0 Maturity Model](product/aidea/product-40-maturity-model.md)
- [AIDEA User Journeys](product/aidea/user-journeys.md)
- [AIDEA Module Overview](product/aidea/module-overview.md)
- [ACOS Framework Series](architecture/frameworks/README.md)

### For Architecture Teams
- [AIDEA Platform Architecture](engineering/platform/architecture.md)
- [System Architecture](architecture/foundation/03-system-architecture.md)
- [Agent Framework](architecture/foundation/agent-framework.md)
- [AIDEA-ACOS Bridge](AIDEA-ACOS-BRIDGE.md)

### For Product Teams
- [AIDEA Product Definition](product/aidea/product-definition.md)
- [AIDEA Build Philosophy](product/aidea/build-philosophy.md)
- [MVP Sprint Plan](engineering/platform/06-mvp-sprint-plan.md)

---

## AIDEA Technology Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js App Router |
| Language | TypeScript |
| UI System | Tailwind CSS + shadcn/ui |
| AI Rendering | AI Elements |
| Database | Postgres (Neon / Supabase) + Drizzle ORM |
| Cache / Queue | Upstash Redis |
| Object Storage | Vercel Blob / S3-compatible |
| AI Orchestration | Vercel AI SDK |
| Durable Workflows | Vercel Workflow DevKit |
| Auth | Clerk / Auth.js / enterprise SSO |
| Deployment | Vercel / containerized |

---

## Repository Conventions

### Document Hierarchy

Documents in `product/aidea/` and `engineering/platform/` are **AIDEA-canonical** — they define the authoritative product behavior. Documents in `architecture/frameworks/` and `architecture/foundation/` are the **ACOS intellectual layer** — they provide depth and methodology behind each AIDEA capability. When the two diverge, **AIDEA-canonical documents take precedence** for implementation decisions.

### README Files

Every directory contains a `README.md` with Purpose, Scope, Contents, Navigation, and Related Documents.

### Versioning

Documents carry `Version:` in their header. The platform version is tracked at the product level.

### Contribution Guidelines

1. For implementation questions: start with `engineering/platform/` documents.
2. For methodology questions: start with `architecture/frameworks/` documents.
3. Every new directory requires a `README.md` before merging.
4. Never modify archived documents in `archive/`.

---

## Document Count

| Section | Documents |
|---------|-----------|
| AIDEA Product (canonical) | 6+ |
| AIDEA Dev Handoff Pack | 10 |
| Architecture Foundation | 11 |
| Architecture Frameworks | 82 |
| AI Agents | 1 |
| Bridge & Sync | 2 |
| Engineering (implementation) | 7+ |
| **Total** | **119+** |

---

*AIDEA Platform Documentation — Powered by ACOS — Happiest Minds*
