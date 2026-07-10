# AIDEA MVP Sprint Plan

## Delivery strategy

Build AIDEA in four MVP waves. Do not attempt the full simulator and blueprint capability before the assessment, scoring and reporting foundation works.

## Team assumptions

Suggested squads:

1. Platform foundation squad
2. Assessment and scoring squad
3. Agent and AI workflow squad
4. Dashboard and reporting squad
5. QA and security squad

## MVP 1: Assessment-to-Report

Target: 8–10 weeks.

### Sprint 0: Foundation and setup

Deliverables:
- Repo scaffold
- Auth placeholder or chosen auth integration
- Database setup
- Tenant model
- Design system
- Seed data structure
- CI basics

Acceptance criteria:
- App runs locally.
- Database migration runs.
- Seed client and engagement visible.
- Protected dashboard route exists.

### Sprint 1: Client and engagement workspace

Deliverables:
- Client CRUD
- Engagement CRUD
- Stakeholder management
- Engagement phase/status model
- Audit logs for mutations

Acceptance criteria:
- Consultant can create client and engagement.
- Consultant can add stakeholders.
- Engagement status is visible.

### Sprint 2: Assessment templates and question bank

Deliverables:
- Assessment template schema
- Question bank
- Persona-specific question filtering
- Admin view for templates
- Seed Product 4.0 assessment template

Acceptance criteria:
- Template can be loaded.
- Stakeholder sees persona-relevant questions.
- Questions support at least Likert, text and evidence reference.

### Sprint 3: Assessment run and response capture

Deliverables:
- Launch assessment run
- Stakeholder response UI
- Draft save
- Submit responses
- Completion tracking

Acceptance criteria:
- Multiple stakeholders complete assessment.
- Completion dashboard updates correctly.
- Responses persist.

### Sprint 4: Maturity scoring engine

Deliverables:
- Dimension/sub-dimension model
- Weighted scoring
- Product 1.0/2.0/3.0/4.0 banding
- Persona divergence calculation
- Score result page

Acceptance criteria:
- System calculates overall and dimension scores.
- Score calculation is deterministic.
- Same inputs produce same score.

### Sprint 5: 2x2 framework engine

Deliverables:
- Framework configuration
- Quadrant logic
- 2x2 visual output
- Recommendation text generation or template interpretation

Acceptance criteria:
- At least two frameworks work:
  - AI Readiness vs AI Vulnerability
  - Benefit Potential vs Investment Required

### Sprint 6: Maturity interpretation agent

Deliverables:
- Maturity Interpretation Agent
- Evidence references
- Structured output schema
- Artifact creation
- Generation status and error handling

Acceptance criteria:
- Agent generates structured maturity interpretation.
- Output is saved as AiArtifact.
- Weak evidence returns `needs_more_evidence`.

### Sprint 7: Expert review workspace

Deliverables:
- Review queue
- Artifact viewer
- Edit/approve/reject workflow
- Review audit trail
- Version tracking

Acceptance criteria:
- Consultant can approve AI artifact.
- Rejected artifact cannot be used in final report.
- Review comments are stored.

### Sprint 8: Executive dashboard and report

Deliverables:
- Executive dashboard
- Maturity report page
- HTML export
- PDF-ready layout
- Report generation from approved artifacts

Acceptance criteria:
- Approved report can be generated.
- Report includes maturity score, dimension scores, 2x2 view and approved narrative.
- Report does not include unapproved artifacts.

## MVP 2: Opportunity discovery and prioritization

Target: 6–8 weeks.

### Scope

- Workshop input capture
- Workshop Synthesis Agent
- Industry value chain repository
- Use Case Discovery Agent
- Hotspots & Whitespaces Agent
- Prioritization Agent
- Opportunity portfolio dashboard

### Acceptance criteria

- Consultant can upload workshop notes.
- System creates structured themes and pain points.
- System generates use cases linked to evidence.
- Consultant can rank and edit use cases.

## MVP 3: Business case and blueprint

Target: 6–8 weeks.

### Scope

- Calculator templates
- Business Case Agent
- Risk of Inaction Agent
- Blueprint Agent
- Roadmap view
- Budget estimate view

### Acceptance criteria

- Prioritized use cases can become business cases.
- Risk view shows value-at-risk and assumptions.
- Blueprint creates 0–90 day, 3–6 month, 6–12 month and 12–36 month roadmap.

## MVP 4: Simulator and ecosystem mapping

Target: 6–8 weeks.

### Scope

- Simulator Agent
- Scenario creation
- Before/after maturity movement
- Operating model impact
- Portfolio Recommendation Agent
- Ecosystem mapping to HM platforms

### Acceptance criteria

- User can select roadmap items and create scenario.
- System shows expected maturity shift.
- Recommendations map to relevant HM platforms/enablers with rationale.

## Backlog for post-MVP

- Deep integrations with Jira, GitHub, ServiceNow, CRM, ERP and Cloud
- Benchmark data management
- Advanced portfolio analytics
- Multi-client portfolio reporting for PE/GCC contexts
- PowerPoint export
- Collaboration comments
- Proposal generation
- Commercial pricing module
- Transformation program tracking after blueprint
