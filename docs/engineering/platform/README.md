# AIDEA Platform — Developer Handoff Pack

**Engineering — Platform Implementation**

---

## What is AIDEA?

AIDEA (AI-Driven, Expert-Audited Consulting Platform) is the **software product implementation** of the ACOS methodology. Where ACOS defines the consulting frameworks and architectural principles, AIDEA is the platform that operationalizes them as a working product for Happiest Minds consulting teams and their enterprise clients.

AIDEA is a modular, enterprise-grade consulting platform for managing AI-native Product 4.0 transformation — from maturity assessment through opportunity discovery, business case construction, risk analysis, simulation, and blueprint generation.

## Relationship to ACOS Frameworks

See [`docs/AIDEA-ACOS-BRIDGE.md`](../../AIDEA-ACOS-BRIDGE.md) for the full mapping between AIDEA modules and ACOS consulting frameworks.

## How to Use This Pack

Read documents in this order:

| Step | Document | Purpose |
|------|----------|---------|
| 1 | [Business Requirements](01-brd.md) | Understand the business intent and objectives |
| 2 | [Product Requirements](02-prd.md) | Understand MVP scope, user journeys, and acceptance criteria |
| 3 | [Agent Specification](03-agent-spec.md) | Implement runtime agents with explicit I/O contracts |
| 4 | [Data Model](04-data-model.md) | Design database schema from entity definitions |
| 5 | [API Contracts](05-api-contracts.md) | Implement REST API groups |
| 6 | [MVP Sprint Plan](06-mvp-sprint-plan.md) | Understand phased delivery and sprint acceptance criteria |
| 7 | [Technical Build Guide](07-technical-build-guide.md) | Implementation standards, stack, repo structure, security rules |
| — | [Architecture](architecture.md) | Full module architecture, build instructions, and agentic build model |

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js App Router |
| Language | TypeScript |
| UI System | Tailwind CSS + shadcn/ui |
| AI Text Rendering | AI Elements |
| Database | Postgres (Neon or Supabase) |
| ORM | Drizzle ORM |
| Object Storage | Vercel Blob / S3-compatible |
| Cache / Queue | Upstash Redis |
| AI Orchestration | Vercel AI SDK |
| Durable Workflows | Vercel Workflow DevKit |
| Auth | Clerk / Auth.js / enterprise SSO |
| Deployment | Vercel / containerized |

## Platform Modules

| # | Module | ACOS Framework |
|---|--------|---------------|
| 1 | Client & Engagement Workspace | SIF™ |
| 2 | Product 4.0 Maturity Index Engine | EARF™ |
| 3 | Self-Assessment & Survey Engine | EARF™ |
| 4 | 2x2 Framework & Decision Model Library | EARF™ / SODF™ |
| 5 | Industry Value Chain & Use Case Discovery | SODF™ |
| 6 | Opportunity Hotspots & Whitespaces Engine | SODF™ |
| 7 | Use Case Prioritization Engine | APOF™ |
| 8 | Cost-Benefit & Business Case Calculator | FIBF™ / EVIF™ |
| 9 | Risk of Not Transforming Engine | ERGF™ |
| 10 | Transformation Simulator | ESF™ |
| 11 | Blueprint Generator | ATBG™ |
| 12 | Expert Audit & Advisory Workspace | (Cross-cutting) |
| 13 | Executive Dashboard & Reporting Studio | ERBIF™ |
| 14 | Knowledge, Content & Benchmark Repository | Knowledge Base |
| 15 | Admin, Security & Governance | Security |

## Build Philosophy

AIDEA is a **consulting platform first**, not a generic chatbot. The MVP proves assessment, scoring, expert review, and executive reporting. Advanced modules (simulator, blueprint generator, portfolio recommendation) are layered after the scoring and reporting core is reliable.

## MVP Sequence

- **MVP 1:** Assessment → Maturity Score → Expert Review → Executive Report
- **MVP 2:** Use Case Discovery → Hotspots → Prioritization
- **MVP 3:** Business Case → Risk Analysis → Blueprint
- **MVP 4:** Transformation Simulator → Scenario Comparison

## Navigation

- **Parent:** [Engineering](../README.md)
- **Sync Analysis:** [ACOS ↔ AIDEA Sync Analysis](../../SYNC-ANALYSIS.md)
- **Framework Bridge:** [AIDEA-ACOS Bridge](../../AIDEA-ACOS-BRIDGE.md)
- **Architecture Diagram:** [assets/diagrams/aidea-platform-architecture.png](../../assets/diagrams/aidea-platform-architecture.png)

## Related Documents

- [System Architecture](../../architecture/foundation/03-system-architecture.md)
- [Agent Framework](../../architecture/foundation/agent-framework.md)
- [Workflow Engine](../../architecture/foundation/workflow-engine.md)
- [Security](../../architecture/foundation/security.md)
- [ACOS Framework Series](../../architecture/frameworks/README.md)
