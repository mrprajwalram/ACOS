# AIDEA Build Philosophy

**Non-negotiable principles governing every AIDEA product and engineering decision**

---

## Purpose

This document defines the build philosophy for AIDEA. These are not aspirational values — they are hard constraints. When two implementation options are technically valid, this philosophy determines which one to choose.

---

## Core Identity

**AIDEA is a consulting platform, not a chatbot.**

Every design decision must reinforce this identity. AIDEA behaves like an experienced consulting engagement, not an AI assistant. The difference:

| Consulting Platform | Chatbot |
|--------------------|---------|
| Structured workflows | Free-form conversation |
| Evidence-linked outputs | Unverified AI responses |
| Expert audit before client delivery | AI output delivered directly |
| Repeatable methodology | Context-dependent |
| Persona-specific stakeholder engagement | Single-user interaction |
| Versioned, auditable artifacts | Ephemeral outputs |

---

## The 8 Non-Negotiable Architecture Principles

### 1. Modular Monolith First, Microservices Later

Start with a modular monolith. Each business module must have clear domain boundaries, service files, repositories, schemas, and API contracts. Extract services later only if needed.

**Why:** Speed of delivery for MVP is paramount. Premature microservices create coordination overhead that kills hackathon and early-stage velocity.

---

### 2. Every Module Must Be API-Addressable

Even if the first UI is web-only, every business function must be exposed through service functions and route handlers that can later support APIs, agents, or integrations.

**Why:** AIDEA will eventually integrate with CRM, ERP, project management, and Happiest Minds execution platforms. API-addressable modules make this possible without rewrites.

---

### 3. Human-in-the-Loop by Design

AIDEA is expert-audited. AI-generated outputs must never be treated as final until reviewed, edited, or approved by an authorized consultant.

**Implementation rule:** Every AI-generated strategic artifact must route to the Expert Audit workspace. The platform must enforce this — it must be technically impossible to publish an unapproved AI output to a client.

---

### 4. Evidence-Linked Outputs

Every maturity score, recommendation, use case, risk narrative, and blueprint item must retain links to the underlying inputs — scoring rules, assessment responses, workshop notes, documents, or explicitly labeled assumptions.

**Why:** Clients and boards will ask "Why did you recommend this?" The platform must answer that question automatically.

---

### 5. Configuration Over Hardcoding

Assessment questions, scoring weights, 2x2 axes, maturity bands, use case templates, calculator assumptions, and report templates must be managed as configurable content stored in the Knowledge Repository.

**Why:** Consulting IP evolves. Hardcoded values create debt that requires code changes for every methodology update.

---

### 6. Client Data Isolation

Multi-client data must be isolated by organization and engagement. It must be technically impossible for one client's data to appear in another client's context.

**Implementation rule:** Every query must filter by `tenant_id` and engagement access. No exceptions.

---

### 7. Version Everything Important

Assessment templates, scoring models, frameworks, benchmark packs, calculator templates, generated reports, and consultant-approved outputs must be versioned.

**Why:** A client returning 6 months later must see the same score under the same model version, not a different result because a template changed.

---

### 8. Build with Observability

Long-running AI and report generation workflows must expose progress events, trace IDs, run status, and failure reasons in real time.

**Implementation rule:** Every workflow emits `WorkflowEvent` types. The UI streams progress. No silent background jobs.

---

## AI Usage Rules

### AI May Assist With

- Summarizing workshop notes and transcript snippets
- Enriching use case descriptions with AI patterns and value drivers
- Drafting executive narratives and maturity interpretations
- Explaining maturity gaps in plain language
- Generating report sections from approved data
- Recommending roadmap sequencing based on dependencies
- Drafting risk narratives from risk model outputs

### AI Must NOT Be the Sole Source of Truth For

- Final maturity scores (scoring must be deterministic from assessment responses)
- Final business case assumptions (must be consultant-approved)
- Final use case recommendations (must be consultant-validated)
- Final budget estimates (must carry explicit assumptions)
- Approved executive reports (must pass expert audit)

### Structured Output Requirement

All AI-generated outputs that feed product logic must be **structured JSON validated by schema**. Do not parse unstructured prose for business logic. If the AI cannot produce schema-valid output, the workflow must fail gracefully and return `needs_more_evidence`.

### AI Safety Rules

1. Never invent client facts — if data is unavailable, say so explicitly
2. Separate known facts from assumptions in every output
3. Mark all estimates as estimates with confidence scores
4. Always cite internal evidence IDs where available
5. Route material recommendations to expert review
6. Never expose another client's data in outputs

---

## What AIDEA Must Never Become

| Anti-Pattern | Why It's Forbidden |
|-------------|-------------------|
| A dashboard that shows generic AI insights | Generic insights without client evidence have no consulting value |
| A tool that outputs recommendations without evidence | Clients will rightfully reject them |
| A system that bypasses consultant review | Violates the expert-audited contract |
| A hardcoded scoring model | Prevents methodology evolution |
| A single-tenant system | Multi-tenancy is required from day one |
| A system that loses data between sessions | Engagement state must persist reliably |
| A tool where clients can't trace why something was recommended | Traceability is a core product promise |

---

## MVP Build Priority

Do not overbuild before the foundation is reliable.

**Build in this order:**

```
Phase 0: Foundation
  → Scaffold, auth, database, tenant model, design system, seed data

Phase 1: Assessment-to-Report (MVP 1)
  → Proves the consulting loop: survey → score → expert review → report
  → This is the minimum viable consulting platform

Phase 2: Opportunity Discovery (MVP 2)
  → Proves use case intelligence: value chain → use cases → hotspots → prioritization

Phase 3: Business Case & Blueprint (MVP 3)
  → Proves investment justification: calculator → risk → blueprint

Phase 4: Simulator (MVP 4)
  → Proves transformation simulation: before/after maturity → scenario comparison
```

Do not build Phase 4 before Phase 1 is reliable. The simulator has no value without a credible maturity score.

---

## The North Star Test

Before shipping any feature, ask:

1. Does it make the consulting engagement more repeatable?
2. Does it preserve evidence and traceability?
3. Does it require expert validation before client delivery?
4. Is the output versioned?
5. Is client data isolated?
6. Is configuration possible without a code change?
7. Does it expose observability for long-running work?

If any answer is "No", redesign before shipping.

---

## Related Documents

- [Product Definition](product-definition.md)
- [Full Architecture Specification](../../engineering/platform/architecture.md)
- [Technical Build Guide](../../engineering/platform/07-technical-build-guide.md)
- [Agent Specification](../../engineering/platform/03-agent-spec.md)
- [ACOS Engineering Principles](../../architecture/foundation/04-engineering-principles.md)
