# AIDEA Platform Architecture

**Product:** AIDEA — AI-Driven, Expert-Audited Consulting Platform for Managing AI-Native Transformation  
**Primary markets:** Enterprise software, SaaS, platform companies, professional services firms, PE portfolio companies, GCCs  
**Document type:** Agentic build architecture and implementation instruction set  
**Audience:** Claude Code / Codex / agentic engineering system, solution architects, product managers, engineering leads  
**Status:** Draft v1.0

---

## 1. Purpose of this document

This document defines how an agentic coding system should build the AIDEA platform as a modular, enterprise-grade consulting platform.

The goal is not to create a simple assessment app. AIDEA must become a platform that allows Happiest Minds consultants and client leadership teams to manage AI-native transformation from diagnosis to blueprinting.

The platform must support:

1. Client and engagement management
2. Product 4.0 maturity assessment
3. Self-assessment and evaluation surveys
4. 2x2 consulting frameworks and weighted scoring
5. Industry value-chain-led use case discovery
6. Opportunity hotspots and white-space discovery
7. Use case prioritization
8. Cost-benefit and ROI calculators
9. Risk of not transforming analysis
10. Transformation simulator
11. Blueprint and roadmap generation
12. Expert audit and advisory workflow
13. Executive dashboards and report exports
14. Knowledge, content and benchmark repository
15. Admin, security and governance

The architecture must allow independent build squads or coding agents to work on modules without breaking each other.

---

## 2. Product definition

AIDEA is an AI-driven, expert-audited consulting platform for managing AI-native Product 4.0 transformation.

It helps enterprise software, SaaS and professional services companies:

- Assess AI adoption maturity
- Benchmark against a Product 4.0 maturity model
- Identify pain points, hotspots and white spaces
- Discover industry-specific transformation use cases
- Prioritize use cases using 2x2 and weighted scoring models
- Quantify cost, benefit, ROI, risk and value-at-risk
- Simulate the impact of transformation choices
- Generate a 12–36 month transformation blueprint
- Connect recommendations to execution enablers such as Rel(AI) Build, ELLIPSE 2.0, ELAIRA, SecAIGenie, CAPTAIN, Unify Apps, MontyCloud DAY2 and DPA / Modus Ven AI

---

## 3. Recommended technology architecture

### 3.1 Preferred implementation stack

Use a modern TypeScript-first web application architecture.

Recommended stack:

- Frontend and backend: Next.js App Router
- Language: TypeScript
- UI system: Tailwind CSS + shadcn/ui
- AI interface rendering: AI Elements for AI-generated text and workflow narratives
- Database: Postgres, preferably Neon or Supabase Postgres
- ORM: Drizzle or Prisma; choose one and keep it consistent
- Object storage: Vercel Blob or S3-compatible storage for uploaded documents and generated reports
- Cache / queues: Upstash Redis where needed
- AI orchestration: Vercel AI SDK or equivalent provider-agnostic abstraction
- Durable workflows: Vercel Workflow DevKit or equivalent durable workflow engine for long-running report generation, simulator runs and expert-audit flows
- Auth: Clerk, Auth.js, Descope or enterprise SSO-ready abstraction
- Deployment: Vercel / containerized deployment / enterprise cloud deployment

### 3.2 Non-negotiable architecture principles

1. **Modular monolith first, microservices later**  
   Start with a modular monolith to move fast. Each business module must have clear domain boundaries, service files, repositories, schemas and API contracts. Extract services later only if needed.

2. **Every module must be API-addressable**  
   Even if the first UI is web-only, every business function should be exposed through service functions and route handlers that can later support APIs, agents or integrations.

3. **Human-in-the-loop by design**  
   AIDEA is expert-audited. AI-generated outputs must never be treated as final until reviewed, edited or approved by authorized consultants.

4. **Evidence-linked outputs**  
   Every maturity score, recommendation, use case, risk narrative and blueprint item should retain links to the underlying inputs, scoring rules, workshop notes, documents or assumptions.

5. **Configuration over hardcoding**  
   Questions, scoring weights, 2x2 axes, maturity bands, use case templates, calculator assumptions and report templates must be managed as configurable content.

6. **Client data isolation**  
   Multi-client data must be isolated by organization and engagement. Never allow cross-client visibility unless explicitly configured for benchmark aggregation.

7. **Version everything important**  
   Assessment templates, scoring models, frameworks, benchmark packs, calculator templates, generated reports and consultant-approved outputs must be versioned.

8. **Build with observability**  
   Long-running AI/report workflows must expose progress events, trace IDs, run status and failure reasons.

---

## 4. High-level architecture layers

```text
┌──────────────────────────────────────────────────────────────┐
│ Experience Layer                                             │
│ Self-Assessment Portal | Consultant Workspace | Workshop UI  │
│ Executive Dashboard | Simulator UI | Reporting Studio        │
└──────────────────────────────────────────────────────────────┘
                              │
┌──────────────────────────────────────────────────────────────┐
│ Application Services Layer                                   │
│ Engagement Service | Assessment Service | Scoring Service    │
│ Framework Service | Use Case Service | Calculator Service    │
│ Risk Service | Simulator Service | Blueprint Service         │
│ Expert Audit Service | Report Service                        │
└──────────────────────────────────────────────────────────────┘
                              │
┌──────────────────────────────────────────────────────────────┐
│ Intelligence and Workflow Layer                              │
│ AI Generation | Structured Output | Durable Workflows        │
│ Agent Tools | Human Approval Gates | Evidence Mapping        │
└──────────────────────────────────────────────────────────────┘
                              │
┌──────────────────────────────────────────────────────────────┐
│ Knowledge and Configuration Layer                            │
│ Question Bank | Framework Library | Value Chain Maps         │
│ Use Case Library | Benchmarks | Calculator Templates         │
│ Report Templates | Roadmap Templates                         │
└──────────────────────────────────────────────────────────────┘
                              │
┌──────────────────────────────────────────────────────────────┐
│ Data and Integration Layer                                   │
│ Postgres | Object Storage | Redis | Jira | GitHub            │
│ ServiceNow | CRM | ERP | Cloud Data | Document Repositories  │
└──────────────────────────────────────────────────────────────┘
                              │
┌──────────────────────────────────────────────────────────────┐
│ Governance Layer                                             │
│ RBAC | Tenant Isolation | Audit Logs | Approval Workflow     │
│ Security | Data Retention | Consent | Export Controls        │
└──────────────────────────────────────────────────────────────┘
```

---

## 5. Repository structure

Use this structure for the initial modular monolith.

```text
aidea-platform/
  app/
    (marketing)/
    (auth)/
    dashboard/
    engagements/
    assessments/
    frameworks/
    use-cases/
    calculators/
    simulator/
    blueprints/
    reports/
    admin/
    api/
      engagements/
      assessments/
      scoring/
      frameworks/
      use-cases/
      calculators/
      risk/
      simulator/
      blueprints/
      reports/
      workflows/
  components/
    ui/
    layout/
    charts/
    assessment/
    frameworks/
    use-cases/
    simulator/
    reports/
    ai-elements/
  lib/
    auth/
    db/
    ai/
    workflow/
    security/
    validators/
    utils/
  modules/
    engagement/
      domain/
      service/
      repository/
      api/
      ui/
      tests/
    maturity-index/
    assessment/
    framework-library/
    value-chain/
    use-case-discovery/
    hotspots-whitespaces/
    prioritization/
    calculator/
    risk-of-inaction/
    simulator/
    blueprint/
    expert-audit/
    reporting/
    knowledge-repository/
    admin-governance/
  workflows/
    generate-maturity-report.ts
    generate-use-case-portfolio.ts
    generate-business-case.ts
    generate-blueprint.ts
    run-simulation.ts
  prisma/ or drizzle/
    schema files
    migrations/
  data/
    seed/
      product40-dimensions.json
      question-bank.json
      framework-library.json
      value-chain-maps.json
      use-case-library.json
      benchmark-pack.json
      calculator-templates.json
      report-templates.json
  docs/
    architecture.md
    brd.md
    prd/
    adr/
  tests/
    unit/
    integration/
    e2e/
  scripts/
    seed.ts
    generate-demo-data.ts
    validate-config.ts
  .env.example
  package.json
  README.md
```

---

## 6. Agentic build operating model

The coding system should work with multiple specialist agents. Each agent should own a clear module and must not modify unrelated modules without explicit need.

### 6.1 Recommended agent roles

| Agent | Ownership | Primary outputs |
|---|---|---|
| Product Architect Agent | Overall structure, domain boundaries, data model | Architecture, module contracts, ADRs |
| Database Agent | Schema, migrations, seed data | Tables, relations, indexes, seed files |
| UI Shell Agent | App layout, navigation, design system | Shell, reusable UI, page scaffolds |
| Engagement Agent | Client and engagement workspace | Client setup, engagement flows |
| Assessment Agent | Surveys and evaluation forms | Survey builder, response capture |
| Scoring Agent | Product 4.0 scoring and maturity bands | Scoring APIs, dimension scores |
| Framework Agent | 2x2 and decision model library | Framework config, quadrant rendering |
| Use Case Agent | Value chain and use case discovery | Use case library, generation flows |
| Prioritization Agent | Use case scoring and portfolio ranking | Weighted ranking, matrices |
| Calculator Agent | ROI and business case calculators | Calculator templates and outputs |
| Risk Agent | Risk of not transforming | Opportunity cost and value-at-risk |
| Simulator Agent | Roadmap item simulation | Before/after views and maturity uplift |
| Blueprint Agent | Roadmap and blueprint generator | Program roadmap, budget estimate |
| Expert Audit Agent | Consultant review and approval | Review workflow, audit trail |
| Report Agent | Executive dashboard and exports | PDF/HTML/PPT-ready reports |
| Security Agent | RBAC, tenant isolation, audit logs | Security middleware and policies |
| QA Agent | Test coverage and verification | Unit, integration and E2E tests |

### 6.2 Agent collaboration rules

1. Each agent must read this `architecture.md` before implementation.
2. Each agent must create or update module-level `README.md` files when building a module.
3. Each agent must keep all domain logic inside `modules/<module-name>/service` and not inside React components.
4. Each agent must use shared types from the module domain folder or shared `lib/validators`.
5. Each agent must add tests for every service-level function.
6. Each agent must preserve backward-compatible APIs unless updating the module contract explicitly.
7. Each agent must update seed data if it adds new configurable models.
8. Each agent must provide a completion note with files changed, tests run and open issues.

---

## 7. Core domain entities

The following entities form the core data model.

### 7.1 Tenant and user entities

```text
Organization
- id
- name
- type: CLIENT | HAPPIEST_MINDS | PARTNER
- industry
- segment
- createdAt
- updatedAt

User
- id
- organizationId
- name
- email
- role
- status
- createdAt
- updatedAt

Role
- id
- name
- permissions[]
```

### 7.2 Engagement entities

```text
ClientAccount
- id
- organizationId
- name
- industry
- companyType
- revenueBand
- employeeBand
- geography
- createdAt
- updatedAt

Engagement
- id
- clientAccountId
- title
- objective
- scope
- status
- startDate
- endDate
- leadConsultantId
- createdAt
- updatedAt

Stakeholder
- id
- engagementId
- name
- email
- persona
- function
- influenceLevel
- assessmentStatus
```

### 7.3 Assessment entities

```text
AssessmentTemplate
- id
- name
- version
- targetSegment
- status
- createdBy
- createdAt

AssessmentDimension
- id
- templateId
- name
- description
- weight
- order

AssessmentQuestion
- id
- templateId
- dimensionId
- persona
- questionText
- responseType
- weight
- scoringRule
- evidenceRequired
- order

AssessmentRun
- id
- engagementId
- templateId
- status
- startedAt
- completedAt

AssessmentResponse
- id
- assessmentRunId
- questionId
- stakeholderId
- responseValue
- comment
- evidenceFileIds[]
- score
```

### 7.4 Maturity index entities

```text
MaturityModel
- id
- name
- version
- description
- status

MaturityBand
- id
- modelId
- name
- minScore
- maxScore
- description
- recommendedNarrative

MaturityScore
- id
- engagementId
- assessmentRunId
- overallScore
- maturityBandId
- dimensionScoresJson
- confidenceLevel
- generatedAt
```

### 7.5 2x2 framework entities

```text
Framework
- id
- name
- description
- xAxisName
- yAxisName
- xAxisSourceMetric
- yAxisSourceMetric
- version
- status

FrameworkQuadrant
- id
- frameworkId
- quadrantName
- xRange
- yRange
- interpretation
- recommendedActions[]

FrameworkResult
- id
- engagementId
- frameworkId
- xScore
- yScore
- quadrantId
- narrative
- generatedAt
```

### 7.6 Use case entities

```text
ValueChainMap
- id
- industry
- companyType
- version
- stagesJson

UseCaseTemplate
- id
- title
- description
- industry
- valueChainStage
- function
- transformationType
- recommendedEnablers[]
- valueHypothesis
- complexityHypothesis

UseCase
- id
- engagementId
- sourceTemplateId
- title
- description
- valueChainStage
- function
- painPoint
- expectedOutcome
- recommendedEnablers[]
- status

UseCaseScore
- id
- useCaseId
- businessValue
- revenueImpact
- costReduction
- marginImprovement
- customerImpact
- strategicImportance
- dataReadiness
- techReadiness
- executionComplexity
- risk
- timeToValue
- weightedScore
- priorityBand
```

### 7.7 Calculator entities

```text
CalculatorTemplate
- id
- name
- type
- inputsSchemaJson
- formulaJson
- assumptionsJson
- outputSchemaJson
- version

BusinessCase
- id
- engagementId
- useCaseId nullable
- calculatorTemplateId
- inputsJson
- outputsJson
- assumptionsJson
- roiRange
- paybackPeriod
- confidenceLevel
- generatedAt
```

### 7.8 Risk entities

```text
RiskModel
- id
- name
- version
- riskFactorsJson

RiskAssessment
- id
- engagementId
- riskModelId
- valueAtRisk
- opportunityCost
- riskScore
- riskNarrative
- partialTransformationRisk
- generatedAt
```

### 7.9 Blueprint and simulator entities

```text
RoadmapItem
- id
- engagementId
- title
- description
- horizon: ZERO_TO_90 | THREE_TO_SIX | SIX_TO_TWELVE | TWELVE_TO_THIRTY_SIX
- relatedUseCaseIds[]
- estimatedBudgetLow
- estimatedBudgetHigh
- expectedBenefitsJson
- maturityImpactJson
- dependencies[]
- recommendedEnablers[]

SimulationScenario
- id
- engagementId
- name
- selectedRoadmapItemIds[]
- beforeStateJson
- afterStateJson
- maturityBefore
- maturityAfter
- outcomeProjectionJson
- costBenefitSummaryJson
- riskReductionJson

Blueprint
- id
- engagementId
- title
- executiveSummary
- roadmapJson
- budgetJson
- governanceJson
- kpisJson
- recommendedEnablersJson
- status
- version
```

### 7.10 Expert audit and reporting entities

```text
ReviewTask
- id
- engagementId
- artifactType
- artifactId
- assignedTo
- status
- comments[]
- decision: APPROVED | NEEDS_CHANGES | REJECTED
- createdAt
- completedAt

ReportArtifact
- id
- engagementId
- type
- title
- htmlContent
- pdfUrl
- pptUrl
- status
- version
- generatedAt
```

---

## 8. Module contracts and build instructions

Each module must expose:

1. Domain types
2. Validation schemas
3. Repository methods
4. Service methods
5. Route handlers or server actions
6. UI components where relevant
7. Tests
8. Seed data where relevant

---

## 9. Module 1 — Client and Engagement Workspace

### Purpose
Manage clients, engagements, stakeholders, scope and engagement state.

### Build instructions

Create:

```text
modules/engagement/
  domain/types.ts
  domain/schema.ts
  repository/engagement-repository.ts
  service/engagement-service.ts
  api/routes.ts
  ui/engagement-list.tsx
  ui/engagement-detail.tsx
  ui/stakeholder-map.tsx
  tests/engagement-service.test.ts
```

### Required features

- Create client account
- Create engagement
- Add stakeholders
- Assign personas
- Set engagement objective and scope
- Track engagement status
- Link assessments, reports, use cases and blueprints to engagement

### Done criteria

- Engagement can be created from UI
- Stakeholders can be added
- Engagement detail page shows linked assessments, use cases, reports and blueprints
- Service tests pass

---

## 10. Module 2 — Product 4.0 Maturity Index Engine

### Purpose
Calculate Product 4.0 maturity score and maturity band.

### Build instructions

Create:

```text
modules/maturity-index/
  domain/types.ts
  domain/schema.ts
  service/scoring-service.ts
  service/band-service.ts
  repository/maturity-repository.ts
  ui/maturity-score-card.tsx
  ui/dimension-score-grid.tsx
  tests/scoring-service.test.ts
```

### Required features

- Define dimensions and subdimensions
- Apply configurable weights
- Normalize scores to 0–100
- Generate dimension-level scores
- Assign Product 1.0 / 2.0 / 3.0 / 4.0 band
- Store scoring run with versioned maturity model

### Suggested maturity bands

| Band | Score range | Meaning |
|---|---:|---|
| Product 1.0 | 0–25 | Traditional, manual-heavy, fragmented |
| Product 2.0 | 26–50 | Digitally enabled but not AI-native |
| Product 3.0 | 51–75 | Cloud/SaaS/agile mature with selective AI adoption |
| Product 4.0 | 76–100 | AI-native, agentic, platformized and intelligently operated |

### Done criteria

- Given assessment responses, service returns deterministic maturity score
- Scores are reproducible for the same model version
- Score card renders overall and dimension scores

---

## 11. Module 3 — Self-Assessment and Survey Engine

### Purpose
Collect structured maturity and evaluation inputs from multiple stakeholders.

### Build instructions

Create:

```text
modules/assessment/
  domain/types.ts
  domain/schema.ts
  service/template-service.ts
  service/assessment-run-service.ts
  service/response-service.ts
  ui/survey-builder.tsx
  ui/survey-runner.tsx
  ui/assessment-progress.tsx
  tests/assessment-service.test.ts
```

### Required features

- Survey template creation
- Question bank reuse
- Persona-specific question filtering
- Response capture
- Evidence attachment support
- Survey completion tracking
- Scoring feed to maturity engine

### Done criteria

- A user can complete an assessment
- Consultant can see completion status by stakeholder
- Responses map to scoring engine inputs

---

## 12. Module 4 — 2x2 Framework and Decision Model Library

### Purpose
Provide configurable consulting frameworks for strategic slotting.

### Build instructions

Create:

```text
modules/framework-library/
  domain/types.ts
  domain/schema.ts
  service/framework-service.ts
  service/quadrant-service.ts
  ui/framework-canvas.tsx
  ui/quadrant-result-card.tsx
  tests/framework-service.test.ts
```

### Required frameworks for seed data

1. AI Vulnerability vs AI Readiness
2. Technical Debt vs Growth Ambition
3. Automation Potential vs Cost Leakage
4. Workflow Repeatability vs Human Dependency
5. Product Differentiation vs Commoditization Risk
6. Current Pain vs Future Value
7. Business Vulnerability vs Transformation Ambition
8. Benefit Potential vs Investment Required

### Done criteria

- Frameworks are configurable from seed data
- Result can be calculated from x and y scores
- Quadrant visual renders correctly
- Recommendation narrative is generated from quadrant

---

## 13. Module 5 — Industry Value Chain and Use Case Discovery Engine

### Purpose
Generate relevant transformation use cases using value chain maps, surveys, workshops and maturity gaps.

### Build instructions

Create:

```text
modules/use-case-discovery/
  domain/types.ts
  domain/schema.ts
  service/value-chain-service.ts
  service/use-case-template-service.ts
  service/use-case-discovery-service.ts
  ui/value-chain-map.tsx
  ui/use-case-list.tsx
  tests/use-case-discovery-service.test.ts
```

### Required features

- Value chain maps by industry and company type
- Use case library
- Pain point to use case mapping
- Maturity gap to use case mapping
- AI-assisted use case enrichment
- Recommended enablers mapping

### Required initial value chains

Enterprise Software / SaaS:

- Product strategy
- Product management
- Engineering
- QA and release
- DevOps / CloudOps
- Customer onboarding
- Implementation
- Support
- Customer success
- Renewals and expansion
- Partner ecosystem

Professional Services:

- Lead generation
- Proposal creation
- Solutioning
- Delivery planning
- Knowledge management
- Project execution
- Quality review
- Resource planning
- Managed services
- Client reporting
- Account expansion

### Done criteria

- Given a value chain and pain points, use cases are generated
- Use cases are mapped to functions and value-chain stages
- Use cases include recommended enablers

---

## 14. Module 6 — Opportunity Hotspots and Whitespaces Engine

### Purpose
Identify current pain hotspots and future value creation white spaces.

### Build instructions

Create:

```text
modules/hotspots-whitespaces/
  domain/types.ts
  domain/schema.ts
  service/hotspot-service.ts
  service/whitespace-service.ts
  ui/hotspot-heatmap.tsx
  ui/whitespace-map.tsx
  tests/hotspot-service.test.ts
```

### Required features

- Hotspot classification
- White-space classification
- Pain vs future value mapping
- Function-wise heatmaps
- Advisory narrative generation

### Done criteria

- Workshop inputs and assessment gaps produce hotspot heatmap
- White spaces are mapped to growth, platformization or monetization themes

---

## 15. Module 7 — Use Case Prioritization Engine

### Purpose
Rank transformation use cases by value, feasibility, complexity and risk.

### Build instructions

Create:

```text
modules/prioritization/
  domain/types.ts
  domain/schema.ts
  service/prioritization-service.ts
  ui/priority-matrix.tsx
  ui/use-case-portfolio.tsx
  tests/prioritization-service.test.ts
```

### Required features

- Configurable scoring criteria
- Weighted score calculation
- Value vs complexity placement
- Quick win / strategic bet / foundation / deprioritize classification
- Dependency mapping

### Done criteria

- Use cases receive deterministic weighted score
- Portfolio view groups use cases by priority band
- Matrix visualization renders with filters

---

## 16. Module 8 — Cost-Benefit and Business Case Calculator

### Purpose
Quantify transformation economics.

### Build instructions

Create:

```text
modules/calculator/
  domain/types.ts
  domain/schema.ts
  service/calculator-template-service.ts
  service/business-case-service.ts
  ui/calculator-form.tsx
  ui/business-case-summary.tsx
  tests/calculator-service.test.ts
```

### Required calculator templates

1. Engineering productivity calculator
2. Release acceleration calculator
3. Test automation calculator
4. Support cost reduction calculator
5. Cloud cost optimization calculator
6. Workflow automation ROI calculator
7. Modernization business case calculator
8. Revenue expansion calculator
9. Margin improvement calculator

### Done criteria

- Calculator templates are defined as config
- User can enter assumptions
- System calculates cost, benefit, ROI range and payback
- Outputs can be attached to use cases and blueprints

---

## 17. Module 9 — Risk of Not Transforming Engine

### Purpose
Show opportunity cost, value-at-risk and partial transformation risk.

### Build instructions

Create:

```text
modules/risk-of-inaction/
  domain/types.ts
  domain/schema.ts
  service/risk-model-service.ts
  service/risk-assessment-service.ts
  ui/risk-of-inaction-view.tsx
  ui/value-at-risk-card.tsx
  tests/risk-assessment-service.test.ts
```

### Required features

- Risk factor model
- Value-at-risk estimate
- Opportunity cost estimate
- Partial transformation risk
- Margin erosion estimate
- Executive narrative

### Done criteria

- Given maturity score and business assumptions, risk model returns value-at-risk range
- UI shows risk of doing nothing and risk of partial transformation

---

## 18. Module 10 — Transformation Simulator

### Purpose
Allow users to select roadmap items and simulate future-state org, outcomes and Product 4.0 maturity movement.

### Build instructions

Create:

```text
modules/simulator/
  domain/types.ts
  domain/schema.ts
  service/simulation-service.ts
  service/org-impact-service.ts
  ui/simulator-workbench.tsx
  ui/roadmap-item-selector.tsx
  ui/before-after-maturity.tsx
  ui/org-impact-panel.tsx
  ui/outcome-projection-panel.tsx
  tests/simulation-service.test.ts
```

### Required features

- Select roadmap items
- Calculate maturity uplift
- Calculate cost-benefit movement
- Show before/after organization picture
- Show operating model changes
- Show risk reduction
- Compare scenarios

### Example behavior

Input:

- Current Product 4.0 maturity score: 52
- Selected roadmap items:
  - Rel(AI) Build for SDLC acceleration
  - ELAIRA for support knowledge intelligence
  - Unify Apps for onboarding workflow agentification

Output:

- New maturity score estimate: 68
- Engineering productivity improvement estimate
- Support cost reduction estimate
- Manual onboarding effort reduction estimate
- New operating model roles
- Risk reduction narrative

### Done criteria

- User can create scenario
- Selecting and deselecting roadmap items updates projected outcomes
- Scenario can be saved and included in blueprint

---

## 19. Module 11 — Blueprint Generator

### Purpose
Generate a 12–36 month transformation blueprint with roadmap, budget, governance and KPIs.

### Build instructions

Create:

```text
modules/blueprint/
  domain/types.ts
  domain/schema.ts
  service/blueprint-service.ts
  service/roadmap-service.ts
  service/budget-estimation-service.ts
  ui/blueprint-editor.tsx
  ui/roadmap-timeline.tsx
  ui/budget-roadmap.tsx
  tests/blueprint-service.test.ts
```

### Required features

- Generate 0–90 day, 3–6 month, 6–12 month and 12–36 month horizons
- Sequence use cases
- Estimate budget range
- Define governance model
- Define KPIs and OKRs
- Recommend execution enablers
- Allow consultant edits

### Done criteria

- Blueprint can be generated from prioritized use case portfolio
- Consultant can edit blueprint
- Blueprint can be submitted for expert approval

---

## 20. Module 12 — Expert Audit and Advisory Workspace

### Purpose
Enable consultant review, validation, edit and approval of AI-generated outputs.

### Build instructions

Create:

```text
modules/expert-audit/
  domain/types.ts
  domain/schema.ts
  service/review-task-service.ts
  service/approval-service.ts
  ui/review-inbox.tsx
  ui/artifact-review-panel.tsx
  ui/comment-thread.tsx
  tests/review-task-service.test.ts
```

### Required features

- Create review task for artifact
- Assign reviewer
- Capture comments
- Request changes
- Approve artifact
- Maintain audit trail
- Lock approved artifacts

### Done criteria

- AI-generated report can be routed to reviewer
- Reviewer can approve or request changes
- Approval state is visible in reports and dashboards

---

## 21. Module 13 — Executive Dashboard and Reporting Studio

### Purpose
Present executive-grade insights and generate boardroom artifacts.

### Build instructions

Create:

```text
modules/reporting/
  domain/types.ts
  domain/schema.ts
  service/report-service.ts
  service/export-service.ts
  ui/executive-dashboard.tsx
  ui/report-builder.tsx
  ui/report-preview.tsx
  tests/report-service.test.ts
```

### Required outputs

- Executive scorecard
- Product 4.0 maturity report
- 2x2 framework visuals
- Transformation hotspot heatmap
- Prioritized use case portfolio
- Cost-benefit business case
- Risk of inaction view
- Simulation views
- 12–36 month transformation blueprint

### Done criteria

- Dashboard renders for engagement
- Report can be generated as HTML
- Export hooks are prepared for PDF and PPT later

---

## 22. Module 14 — Knowledge, Content and Benchmark Repository

### Purpose
Manage reusable consulting IP and configuration.

### Build instructions

Create:

```text
modules/knowledge-repository/
  domain/types.ts
  domain/schema.ts
  service/content-service.ts
  service/benchmark-service.ts
  ui/content-library.tsx
  ui/template-manager.tsx
  tests/content-service.test.ts
```

### Required content types

- Product 4.0 maturity dimensions
- Question bank
- Assessment templates
- 2x2 frameworks
- Value chain maps
- Use case templates
- Benchmark packs
- Calculator templates
- Report templates
- Roadmap templates
- Proof points and case examples

### Done criteria

- Admin can view seeded content
- Content is versioned
- Other modules can consume content by version

---

## 23. Module 15 — Admin, Security and Governance

### Purpose
Provide secure enterprise-grade administration.

### Build instructions

Create:

```text
modules/admin-governance/
  domain/types.ts
  domain/schema.ts
  service/permission-service.ts
  service/audit-log-service.ts
  service/tenant-isolation-service.ts
  ui/admin-console.tsx
  ui/audit-log-view.tsx
  tests/permission-service.test.ts
```

### Required features

- RBAC
- Tenant isolation
- Audit logs
- Role management
- Template administration permissions
- Data export controls
- Security event logging

### Done criteria

- Users only see permitted client engagements
- Critical actions write audit logs
- Admin can configure roles and permissions

---

## 24. AI and agentic behavior inside AIDEA

AIDEA should use AI as an assistive layer, not as an unchecked decision maker.

### 24.1 AI use cases

AI may be used for:

- Summarizing workshop notes
- Enriching use cases
- Drafting executive narratives
- Explaining maturity gaps
- Generating report sections
- Recommending roadmap sequencing
- Drafting risk narratives
- Creating simulation explanations
- Mapping documents to evidence

AI must not be used as the sole source of truth for:

- Final maturity scores
- Final business case assumptions
- Final recommendations
- Final budget estimates
- Approved executive reports

Those must be expert-audited.

### 24.2 Structured output requirement

All AI-generated outputs that feed product logic must be structured JSON validated by schema.

Examples:

- Use case enrichment output
- Risk narrative output
- Blueprint section output
- Report section output

Do not parse unstructured prose for business logic.

### 24.3 Prompt storage

Store all prompts in:

```text
lib/ai/prompts/
  use-case-enrichment.md
  maturity-narrative.md
  risk-narrative.md
  blueprint-generation.md
  report-section-generation.md
```

Each prompt file must include:

- Goal
- Input schema
- Output schema
- Constraints
- Tone guidance
- Evidence-linking rules
- Safety and hallucination restrictions

### 24.4 AI safety rules

1. Never invent client facts.
2. Separate known facts from assumptions.
3. Mark estimates as estimates.
4. Include confidence levels.
5. Always cite internal evidence IDs where available.
6. Route material recommendations to expert review.
7. Never expose another client's data in outputs.

---

## 25. Durable workflow requirements

Several AIDEA actions may be long-running and should run as durable workflows.

### 25.1 Workflows to implement

```text
workflows/generate-maturity-report.ts
workflows/generate-use-case-portfolio.ts
workflows/generate-business-case.ts
workflows/generate-risk-view.ts
workflows/generate-blueprint.ts
workflows/run-simulation.ts
workflows/export-report.ts
```

### 25.2 Workflow event pattern

Each workflow should emit progress events:

```ts
type WorkflowEvent =
  | { type: 'step_started'; step: string; message: string }
  | { type: 'step_completed'; step: string; message: string }
  | { type: 'narrative'; section: string; text: string }
  | { type: 'artifact_created'; artifactType: string; artifactId: string }
  | { type: 'approval_required'; artifactId: string; reviewTaskId: string }
  | { type: 'workflow_failed'; errorCode: string; message: string }
  | { type: 'workflow_completed'; resultId: string };
```

### 25.3 Human approval gates

Use approval gates for:

- Publishing maturity report
- Finalizing risk of inaction narrative
- Finalizing business case
- Publishing transformation blueprint
- Exporting executive report

---

## 26. API design conventions

Use REST-style route handlers initially. Keep services reusable so GraphQL or tRPC can be added later if needed.

### 26.1 Common response shape

```ts
type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    requestId?: string;
    traceId?: string;
  };
};
```

### 26.2 Required API groups

```text
/api/engagements
/api/engagements/:id
/api/engagements/:id/stakeholders
/api/assessments/templates
/api/assessments/runs
/api/assessments/runs/:id/responses
/api/scoring/maturity
/api/frameworks
/api/frameworks/:id/evaluate
/api/use-cases/discover
/api/use-cases/:id/score
/api/prioritization/portfolio
/api/calculators/run
/api/risk/run
/api/simulator/scenarios
/api/blueprints/generate
/api/reports/generate
/api/reviews
/api/reviews/:id/approve
/api/admin/users
/api/admin/audit-logs
```

---

## 27. UI route map

```text
/dashboard
/engagements
/engagements/new
/engagements/[engagementId]
/engagements/[engagementId]/stakeholders
/engagements/[engagementId]/assessments
/engagements/[engagementId]/maturity
/engagements/[engagementId]/frameworks
/engagements/[engagementId]/use-cases
/engagements/[engagementId]/hotspots
/engagements/[engagementId]/calculators
/engagements/[engagementId]/risk
/engagements/[engagementId]/simulator
/engagements/[engagementId]/blueprint
/engagements/[engagementId]/reports
/reviews
/admin/content
/admin/benchmarks
/admin/users
```

---

## 28. Build phases

### Phase 0 — Foundation

Build:

- App scaffold
- Auth shell
- Database schema
- Design system
- Navigation shell
- Seed data system
- Admin basics

Done when:

- User can log in
- Engagement dashboard loads
- Seed data loads
- Database migrations run

### Phase 1 — Assessment-to-report MVP

Build:

- Client and Engagement Workspace
- Product 4.0 Maturity Index Engine
- Self-Assessment and Survey Engine
- 2x2 Framework Library
- Expert Audit Workspace
- Executive Dashboard and Reporting Studio
- Knowledge Repository

Done when:

- Client completes assessment
- Maturity score is calculated
- 2x2 views are generated
- Consultant reviews report
- Executive maturity report is published

### Phase 2 — Opportunity discovery and prioritization

Build:

- Industry Value Chain and Use Case Discovery Engine
- Opportunity Hotspots and Whitespaces Engine
- Use Case Prioritization Engine

Done when:

- Use case portfolio is generated
- Hotspot heatmap is generated
- Use cases are ranked

### Phase 3 — Business case and blueprint

Build:

- Cost-Benefit and Business Case Calculator
- Risk of Not Transforming Engine
- Blueprint Generator

Done when:

- Use cases produce business cases
- Risk of inaction is shown
- 12–36 month blueprint is generated

### Phase 4 — Simulator

Build:

- Transformation Simulator
- Scenario comparison
- Future-state organization view
- Maturity uplift projection

Done when:

- User can select roadmap items
- Platform shows simulated organization impact
- Platform shows before/after maturity movement
- Scenario can be saved into blueprint

---

## 29. Seed data requirements

Create seed files:

```text
data/seed/product40-dimensions.json
data/seed/maturity-bands.json
data/seed/question-bank.json
data/seed/framework-library.json
data/seed/value-chain-maps.json
data/seed/use-case-library.json
data/seed/calculator-templates.json
data/seed/risk-models.json
data/seed/report-templates.json
data/seed/roadmap-templates.json
```

Each seed object must include:

- id
- name
- description
- version
- status
- createdBy
- createdAt

---

## 30. Product 4.0 initial scoring model

### 30.1 Dimensions

| Dimension | Suggested weight |
|---|---:|
| AI adoption maturity | 18 |
| Engineering productivity maturity | 14 |
| Intelligent operations maturity | 14 |
| Platformization readiness | 12 |
| Commercial model evolution | 12 |
| Business model resilience | 10 |
| Data and knowledge readiness | 8 |
| Security and governance maturity | 6 |
| Operating model maturity | 6 |

Total: 100

### 30.2 Scoring formula

```text
Dimension Score = Weighted average of question scores in dimension
Overall Score = Sum(Dimension Score × Dimension Weight) / Sum(Weights)
Maturity Band = Band where minScore <= Overall Score <= maxScore
```

### 30.3 Confidence score

Add confidence score based on:

- Assessment completion percentage
- Number of stakeholder personas covered
- Evidence availability
- Consultant validation status
- Benchmark availability

---

## 31. Security and compliance instructions

### 31.1 Data isolation

Every business table must include tenant or organization scoping, directly or through engagement.

Never query engagement data without checking:

- user organization
- user role
- engagement access

### 31.2 Secrets

- Never commit secrets.
- Use `.env.example` for variable names only.
- Use `.env.local` for local secrets.
- Never expose server-only variables to the browser.
- Never prefix secrets with `NEXT_PUBLIC_`.

### 31.3 Audit logging

Log these events:

- Login
- Engagement create/update/delete
- Assessment template changes
- Assessment submission
- Maturity score generation
- AI generation run
- Consultant approval
- Report export
- Blueprint approval
- Permission changes

---

## 32. Testing strategy

### 32.1 Unit tests

Required for:

- Scoring engine
- Framework quadrant logic
- Use case prioritization
- Calculator formulas
- Risk model
- Simulation engine
- Blueprint sequencing
- Permission checks

### 32.2 Integration tests

Required for:

- Assessment to maturity score
- Assessment to 2x2 results
- Use case discovery to prioritization
- Use case to business case
- Blueprint generation
- Expert audit approval flow

### 32.3 End-to-end tests

Required flows:

1. Create engagement
2. Add stakeholders
3. Complete assessment
4. Generate maturity score
5. Generate 2x2 result
6. Generate report
7. Submit for expert review
8. Approve report
9. Generate use case portfolio
10. Generate blueprint

---

## 33. Acceptance criteria for agentic builders

Every agentic build task must end with:

1. Files changed
2. Features implemented
3. Tests added
4. Tests run
5. Known gaps
6. Next recommended task
7. No hidden assumptions

Do not mark a module complete unless:

- It has domain types
- It has validation schema
- It has service functions
- It has repository methods or clearly mocked repository boundary
- It has UI if required
- It has tests
- It has seed data if config-driven
- It has documented API or service contract

---

## 34. Example agent task prompts

### 34.1 Foundation Agent Prompt

```text
You are building the foundation of the AIDEA platform.
Read docs/architecture.md fully before coding.
Create a Next.js TypeScript app with modular structure, Tailwind, shadcn/ui, auth placeholder, database setup, navigation shell and seed data loader.
Do not implement business logic yet.
Create module folders under modules/.
Add .env.example.
Add README with local setup.
Run lint and build.
Return files changed, tests run and next steps.
```

### 34.2 Maturity Index Agent Prompt

```text
You are building the Product 4.0 Maturity Index Engine.
Read docs/architecture.md sections 10 and 30.
Implement modules/maturity-index with domain types, validation schemas, scoring service, maturity band service, repository boundary, unit tests and score card UI.
Use seed data from data/seed/product40-dimensions.json and data/seed/maturity-bands.json.
Do not hardcode dimensions in service logic.
Return deterministic score output for sample assessment data.
```

### 34.3 Assessment Agent Prompt

```text
You are building the Self-Assessment and Survey Engine.
Read docs/architecture.md section 11.
Implement template management, assessment run creation, persona-specific question rendering, response capture and assessment completion tracking.
Ensure responses can feed the maturity scoring service.
Add tests for template selection, response capture and completion calculation.
```

### 34.4 Framework Agent Prompt

```text
You are building the 2x2 Framework and Decision Model Library.
Read docs/architecture.md section 12.
Implement configurable frameworks, axis scoring, quadrant classification, recommendation output and quadrant visualization.
Seed the initial 8 frameworks.
Add tests for quadrant placement boundaries.
```

### 34.5 Use Case Agent Prompt

```text
You are building the Industry Value Chain and Use Case Discovery Engine.
Read docs/architecture.md section 13.
Implement value chain maps, use case template library, pain point mapping and use case discovery service.
Start with Enterprise Software/SaaS and Professional Services value chains.
Use mock AI enrichment behind a service boundary so it can later be connected to a real LLM.
```

### 34.6 Calculator Agent Prompt

```text
You are building the Cost-Benefit and Business Case Calculator.
Read docs/architecture.md section 16.
Implement configurable calculator templates, input schemas, formula execution and business case output.
Seed the nine calculator templates.
Add formula validation and tests.
```

### 34.7 Simulator Agent Prompt

```text
You are building the Transformation Simulator.
Read docs/architecture.md section 18.
Implement scenario creation, roadmap item selection, before/after maturity calculation, organizational impact panel and outcome projection panel.
Use deterministic simulation rules from roadmap item metadata first.
Do not use AI for the core calculation.
AI may be used only for explanatory narrative after deterministic calculations are complete.
```

### 34.8 Blueprint Agent Prompt

```text
You are building the Blueprint Generator.
Read docs/architecture.md section 19.
Implement roadmap sequencing, horizon planning, budget range aggregation, KPI recommendation and recommended enabler mapping.
Generate editable blueprint artifacts and route them to expert audit.
```

---

## 35. Open architectural decisions

These decisions should be finalized before full implementation:

1. Auth provider: Clerk vs Auth.js vs enterprise SSO abstraction
2. ORM: Drizzle vs Prisma
3. Deployment target: Vercel-first vs enterprise cloud/container-first
4. AI provider strategy: Vercel AI Gateway vs direct OpenAI/Anthropic/Azure OpenAI
5. Report export strategy: HTML-first, PDF later, PPT later
6. Benchmark data source strategy: manual benchmark packs first, anonymized aggregated benchmarks later
7. Multi-tenancy model: shared database with tenant scoping vs isolated databases for large clients
8. Document ingestion: store only attachments initially or build full semantic document analysis
9. Simulator sophistication: deterministic rules first, probabilistic model later
10. CAPTAIN integration: separate product handshake vs embedded knowledge layer

---

## 36. Recommended build sequence for agentic implementation

Build in this order:

1. Repository scaffold and design system
2. Database schema and seed loader
3. Auth and tenant isolation
4. Engagement workspace
5. Knowledge repository seed admin
6. Assessment templates and survey runner
7. Product 4.0 scoring engine
8. 2x2 framework engine
9. Executive maturity dashboard
10. Expert audit workflow
11. Report generation
12. Value chain and use case discovery
13. Use case prioritization
14. Hotspots and whitespaces
15. Calculator engine
16. Risk of not transforming
17. Blueprint generator
18. Simulator
19. Export workflows
20. Integrations

---

## 37. Final north star

AIDEA must become the front door for Product 4.0 transformation engagements.

The platform should help Happiest Minds move from:

```text
Point consulting + manual decks
```

to:

```text
Repeatable AI-native transformation advisory platform + expert-audited decision intelligence + execution-ready blueprinting
```

The best version of AIDEA is not a dashboard. It is a consulting operating system for AI-native transformation.
