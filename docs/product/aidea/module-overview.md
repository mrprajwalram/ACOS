# AIDEA Module Overview

**All 15 AIDEA modules with purpose, ACOS framework mapping, and MVP phase**

---

## Purpose

This document is the canonical module index for AIDEA. It defines what each module does, which ACOS framework provides its intellectual basis, which MVP phase it is built in, and where to find the full build specification.

All 15 modules share a common structural contract: domain types, validation schemas, service functions, repository methods, API routes, UI components, tests, and seed data where applicable.

---

## Module Dependency Map

```
Phase 0: Foundation
├── Auth, tenant model, design system, database, seed loader

Phase 1: MVP 1 (Assessment-to-Report)
├── Module 15: Admin, Security & Governance
├── Module 14: Knowledge, Content & Benchmark Repository
├── Module 1:  Client & Engagement Workspace
├── Module 3:  Self-Assessment & Survey Engine
├── Module 2:  Product 4.0 Maturity Index Engine
├── Module 4:  2x2 Framework & Decision Model Library
├── Module 12: Expert Audit & Advisory Workspace
└── Module 13: Executive Dashboard & Reporting Studio

Phase 2: MVP 2 (Opportunity Discovery)
├── Module 5:  Industry Value Chain & Use Case Discovery
├── Module 6:  Opportunity Hotspots & Whitespaces Engine
└── Module 7:  Use Case Prioritization Engine

Phase 3: MVP 3 (Business Case & Blueprint)
├── Module 8:  Cost-Benefit & Business Case Calculator
├── Module 9:  Risk of Not Transforming Engine
└── Module 11: Blueprint Generator

Phase 4: MVP 4 (Simulator)
└── Module 10: Transformation Simulator
```

---

## Module 1 — Client & Engagement Workspace

**ACOS Framework:** SIF™ (Stakeholder Intelligence Framework)  
**MVP Phase:** 1  
**Code area:** `modules/engagement/`

### Purpose
Manages the full lifecycle of client accounts, engagements, and stakeholders. Every other module is anchored to an engagement.

### Core Capabilities
- Create and manage client accounts (industry, segment, revenue band, geography)
- Create engagements with objectives, scope, and timelines
- Add stakeholders with persona assignments and influence levels
- Track engagement phase and status
- Link assessments, reports, use cases, and blueprints to the engagement

### Done Criteria
- Engagement created from UI in under 10 minutes
- Stakeholders added with persona assignments
- Engagement detail page shows all linked artifacts

---

## Module 2 — Product 4.0 Maturity Index Engine

**ACOS Framework:** EARF™ (Enterprise AI Readiness Framework)  
**MVP Phase:** 1  
**Code area:** `modules/maturity-index/`

### Purpose
Calculates the Product 4.0 maturity score from assessment responses, assigns a maturity band, and generates dimension-level scoring.

### Core Capabilities
- 9-dimension weighted scoring model (see [product-40-maturity-model.md](product-40-maturity-model.md))
- Score normalization (0–100)
- Product 1.0 / 2.0 / 3.0 / 4.0 band assignment
- Confidence score calculation
- Benchmark comparison
- Persona divergence detection

### Done Criteria
- Given assessment responses, returns deterministic maturity score
- Score reproducible for same model version and inputs
- Score card renders overall and dimension scores

---

## Module 3 — Self-Assessment & Survey Engine

**ACOS Framework:** EARF™ (Enterprise AI Readiness Framework)  
**MVP Phase:** 1  
**Code area:** `modules/assessment/`

### Purpose
Collects structured maturity inputs from multiple stakeholders through persona-specific surveys.

### Core Capabilities
- Assessment template management with versioning
- Question bank with dimension and persona mapping
- Persona-specific question filtering (CTO sees different questions than CFO)
- Response types: Likert, single-select, multi-select, numeric, free text, evidence upload
- Assessment launch and invitation management
- Completion tracking by persona
- Evidence attachment and linking
- Response feed to Maturity Index Engine

### Done Criteria
- Stakeholder completes assessment without needing Happiest Minds assistance
- Consultant sees completion status by persona in real time
- Responses map to scoring engine inputs

---

## Module 4 — 2x2 Framework & Decision Model Library

**ACOS Frameworks:** EARF™ / SODF™  
**MVP Phase:** 1  
**Code area:** `modules/framework-library/`

### Purpose
Provides configurable 2x2 consulting frameworks for strategic slotting of the client's situation.

### Core Capabilities
- Configurable framework axes mapped to assessment scores
- Quadrant classification from axis scores
- Quadrant interpretation and recommended actions
- Quadrant visualization component

### Seeded Frameworks (8)
1. AI Vulnerability vs AI Readiness
2. Technical Debt vs Growth Ambition
3. Automation Potential vs Cost Leakage
4. Workflow Repeatability vs Human Dependency
5. Product Differentiation vs Commoditization Risk
6. Current Pain vs Future Value
7. Business Vulnerability vs Transformation Ambition
8. Benefit Potential vs Investment Required

### Done Criteria
- Frameworks configurable from seed data without code changes
- Quadrant result calculated from axis scores
- Recommendation narrative generated from quadrant placement

---

## Module 5 — Industry Value Chain & Use Case Discovery Engine

**ACOS Framework:** SODF™ (Strategic Opportunity Discovery Framework)  
**MVP Phase:** 2  
**Code area:** `modules/use-case-discovery/`

### Purpose
Generates transformation use cases by mapping the client's industry value chain against maturity gaps, pain points, and business objectives.

### Core Capabilities
- Industry value chain maps (Enterprise Software/SaaS, Professional Services — expandable)
- Use case template library with 50+ templates per vertical
- Pain point → use case mapping
- Maturity gap → use case mapping
- AI-assisted use case enrichment (AI pattern, value driver, data requirements)
- Recommended Happiest Minds enabler mapping per use case

### Seeded Value Chains
- **Enterprise Software / SaaS:** Product strategy → Product mgmt → Engineering → QA → DevOps → Onboarding → Implementation → Support → Customer Success → Renewals → Partner Ecosystem
- **Professional Services:** Lead gen → Proposal → Solutioning → Delivery planning → Knowledge mgmt → Project execution → Quality review → Resource planning → Managed services → Client reporting → Account expansion

### Done Criteria
- Given value chain and pain points, use cases generated with evidence links
- Each use case includes AI pattern, value driver, recommended enablers
- Consultant can validate, edit, and curate the portfolio

---

## Module 6 — Opportunity Hotspots & Whitespaces Engine

**ACOS Framework:** SODF™ (Strategic Opportunity Discovery Framework)  
**MVP Phase:** 2  
**Code area:** `modules/hotspots-whitespaces/`

### Purpose
Classifies value chain areas into current pain hotspots and future value whitespaces.

### Core Capabilities
- Hotspot identification (areas of highest pain and value leakage)
- Whitespace identification (growth, platformization, or monetization opportunities)
- Heatmap visualization by value chain area
- Advisory narrative generation

### Done Criteria
- Workshop inputs and maturity gaps produce heatmap
- Whitespaces mapped to growth/platformization/monetization themes

---

## Module 7 — Use Case Prioritization Engine

**ACOS Framework:** APOF™ (AI Portfolio Optimization Framework)  
**MVP Phase:** 2  
**Code area:** `modules/prioritization/`

### Purpose
Ranks transformation use cases by business value, feasibility, and strategic fit to produce a prioritized portfolio.

### Core Capabilities
- Configurable multi-criteria scoring (business value, revenue impact, cost reduction, margin improvement, customer impact, strategic importance, data readiness, tech readiness, execution complexity, risk, time to value)
- Weighted score calculation
- Priority band classification: Quick Win / Strategic Bet / Foundation / Defer
- Value vs. complexity visualization matrix
- Dependency mapping between use cases

### Done Criteria
- Deterministic weighted score for each use case
- Portfolio view groups use cases by priority band
- Matrix visualization with filters

---

## Module 8 — Cost-Benefit & Business Case Calculator

**ACOS Frameworks:** FIBF™ / EVIF™  
**MVP Phase:** 3  
**Code area:** `modules/calculator/`

### Purpose
Quantifies the financial impact of prioritized transformation use cases.

### Core Capabilities
- 9 configurable calculator templates (config-driven, not hardcoded)
- Assumption-driven inputs with explicit labeling
- Cost, benefit, ROI range, and payback period calculation
- Confidence-scored output
- Linkage of business case outputs to use cases and blueprint

### Seeded Calculator Templates
1. Engineering productivity calculator
2. Release acceleration calculator
3. Test automation calculator
4. Support cost reduction calculator
5. Cloud cost optimization calculator
6. Workflow automation ROI calculator
7. Modernization business case calculator
8. Revenue expansion calculator
9. Margin improvement calculator

### Done Criteria
- User enters assumptions; system calculates cost, benefit, ROI range, payback
- Outputs can be attached to use cases and blueprints
- All assumptions explicitly labeled

---

## Module 9 — Risk of Not Transforming Engine

**ACOS Framework:** ERGF™ (Enterprise Risk & Governance Framework)  
**MVP Phase:** 3  
**Code area:** `modules/risk-of-inaction/`

### Purpose
Quantifies the business cost and competitive risk of delaying or avoiding AI transformation.

### Core Capabilities
- Risk factor model (config-driven)
- Value-at-risk estimation
- Opportunity cost calculation
- Partial transformation risk (cost of doing some AI without structure)
- Margin erosion estimate
- Executive narrative generation

### Done Criteria
- Given maturity score and business assumptions, returns value-at-risk range
- UI shows risk of inaction and risk of partial transformation

---

## Module 10 — Transformation Simulator

**ACOS Framework:** ESF™ (Enterprise Simulation Framework)  
**MVP Phase:** 4  
**Code area:** `modules/simulator/`

### Purpose
Allows the consultant and client to select roadmap items and see the projected impact on Product 4.0 maturity, operating model, and business outcomes.

### Core Capabilities
- Scenario creation with named scenario comparison
- Roadmap item selection (includes/excludes items from blueprint)
- Deterministic maturity uplift calculation per selected item
- Before/after organization view (roles, processes, operating model changes)
- Cost-benefit movement projection
- Risk reduction estimate
- Scenario save → blueprint integration

### Implementation Approach
**Deterministic rules first, AI narrative second.** Core calculation is rule-based from roadmap item metadata. AI is used only for explanatory narrative after calculations are complete.

### Done Criteria
- Selecting/deselecting roadmap items updates projected maturity score in real time
- Before/after view shows org and operating model changes
- Scenario can be saved and included in blueprint

---

## Module 11 — Blueprint Generator

**ACOS Framework:** ATBG™ (AI Transformation Blueprint Generator)  
**MVP Phase:** 3  
**Code area:** `modules/blueprint/`

### Purpose
Synthesizes the prioritized use case portfolio, business cases, risk assessment, and simulation scenarios into a 12–36 month AI transformation blueprint.

### Core Capabilities
- 4-horizon roadmap: 0–90 days, 3–6 months, 6–12 months, 12–36 months
- Use case sequencing with dependency awareness
- Budget range aggregation
- Governance model definition
- KPI and OKR recommendation
- Recommended Happiest Minds enabler mapping
- Consultant-editable blueprint
- Expert audit routing

### Done Criteria
- Blueprint generated from prioritized portfolio in < 5 minutes
- Consultant can edit any section
- Blueprint submitted for expert approval before client delivery

---

## Module 12 — Expert Audit & Advisory Workspace

**ACOS Framework:** Cross-cutting (applies to all frameworks)  
**MVP Phase:** 1  
**Code area:** `modules/expert-audit/`

### Purpose
Provides the consultant workspace for reviewing, validating, editing, and approving all AI-generated outputs before they reach clients.

### Core Capabilities
- Review task queue with artifact routing
- Side-by-side view of AI output and underlying evidence
- Inline comment and annotation
- Approve / Request Changes / Reject workflow
- Audit trail with reviewer identity, timestamp, and decision
- Artifact locking after approval
- Version history for all approved artifacts

### Done Criteria
- Every AI-generated strategic artifact routes through this workspace
- Approved artifacts are locked and versioned
- Audit log captures all review actions

---

## Module 13 — Executive Dashboard & Reporting Studio

**ACOS Framework:** ERBIF™ (Executive Reporting & Board Intelligence Framework)  
**MVP Phase:** 1  
**Code area:** `modules/reporting/`

### Purpose
Presents executive-grade insights and generates board-ready artifacts from approved consulting outputs.

### Outputs
- Executive scorecard with maturity score and band
- Product 4.0 maturity report with dimension breakdown
- 2x2 framework visuals with quadrant narratives
- Transformation hotspot heatmap
- Prioritized use case portfolio
- Cost-benefit business case summary
- Risk of inaction view
- Transformation simulator output views
- 12–36 month transformation blueprint
- HTML export (PDF/PPT hooks prepared)

### Done Criteria
- Dashboard renders per engagement from approved content
- HTML report generated within 5 minutes
- Expert approval status visible in all reports

---

## Module 14 — Knowledge, Content & Benchmark Repository

**ACOS Subsystem:** Knowledge Base & RAG  
**MVP Phase:** 1  
**Code area:** `modules/knowledge-repository/`

### Purpose
Manages all reusable consulting IP and configuration that other modules depend on.

### Content Types (all versioned)
- Product 4.0 maturity dimensions and sub-dimensions
- Question bank (mapped to dimensions and personas)
- Assessment templates
- 2x2 framework definitions
- Industry value chain maps
- Use case templates
- Benchmark packs (by industry, segment, revenue band)
- Calculator templates
- Report templates
- Roadmap templates
- Proof points and case examples

### Done Criteria
- Admin can view and manage all seeded content
- All content is versioned and other modules consume by version
- New content added without code changes

---

## Module 15 — Admin, Security & Governance

**ACOS Subsystem:** Security Architecture  
**MVP Phase:** 1  
**Code area:** `modules/admin-governance/`

### Purpose
Provides enterprise-grade security, multi-tenancy, and administration capabilities.

### Core Capabilities
- 7 RBAC roles: platform_admin, consultant, reviewer, engagement_manager, client_admin, client_stakeholder, viewer
- Tenant isolation — users only see permitted client engagements
- Audit logging for 25+ event types (login, engagement mutations, AI generation, approvals, exports)
- Role management and permission configuration
- Template administration permissions
- Data export controls
- Security event logging

### Done Criteria
- Users only see data for permitted engagements
- All mutations write audit logs
- Admin can configure roles and permissions

---

## Module Build Contract

Every module must expose before being considered complete:

| Deliverable | Description |
|-------------|-------------|
| `domain/types.ts` | TypeScript types for all domain entities |
| `domain/schema.ts` | Zod validation schemas |
| `repository/*.ts` | Database access methods |
| `service/*.ts` | Business logic (no database calls in UI) |
| `api/routes.ts` | Route handlers |
| `ui/*.tsx` | UI components (where applicable) |
| `tests/*.test.ts` | Unit and integration tests |
| `seed/*.json` | Seed data (where config-driven) |

---

## Related Documents

- [Product Definition](product-definition.md)
- [User Journeys](user-journeys.md)
- [Full Architecture Specification](../../engineering/platform/architecture.md)
- [Sprint Plan](../../engineering/platform/06-mvp-sprint-plan.md)
- [AIDEA-ACOS Bridge](../../AIDEA-ACOS-BRIDGE.md)
