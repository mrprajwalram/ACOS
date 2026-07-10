# AIDEA Platform PRD

## 1. Product name

AIDEA — AI-Driven, Expert-Audited Product 4.0 Transformation Intelligence Platform.

## 2. Product vision

AIDEA helps enterprise software, SaaS, platform and professional services companies assess AI-native maturity, discover transformation opportunities, prioritize use cases, quantify business value, understand risk of inaction, simulate future-state outcomes and generate execution-ready transformation blueprints.

## 3. Product principles

1. Consulting platform first, chatbot second.
2. Expert-audited outputs before client release.
3. Every strategic recommendation must be traceable.
4. Module boundaries must allow independent development.
5. Use structured outputs, not free-form AI prose, for core decisions.
6. MVP must be demoable with seed data.
7. Build reusable IP: question banks, frameworks, value chains, calculators and templates.

## 4. Core user journeys

### Journey 1: Create engagement

User selects client → creates engagement → chooses industry and scope → adds stakeholders → selects assessment pack → launches engagement.

### Journey 2: Complete assessment

Stakeholder receives invite → completes persona-specific survey → saves evidence/comments → submits responses → completion status updates.

### Journey 3: Generate maturity score

System calculates dimension scores → normalizes weighted result → assigns Product 4.0 maturity band → produces gaps and interpretation.

### Journey 4: Expert review

Consultant reviews AI-generated interpretation → checks evidence → edits narrative → approves or sends back for revision.

### Journey 5: Executive report

Approved maturity findings are rendered into dashboard and report → exported as HTML/PDF-ready artifact.

### Journey 6: Opportunity discovery

Consultant captures workshop inputs → system maps pain points to industry value chain → generates use cases → consultant validates.

### Journey 7: Prioritize and blueprint

Use cases are scored → business case and risk view are generated → selected roadmap items are sequenced into transformation blueprint.

## 5. MVP 1 functional requirements

### Client & engagement workspace

- Create client account.
- Create engagement under client.
- Assign industry, segment, engagement type and scope.
- Add stakeholders.
- Track engagement status.
- Store engagement assumptions and notes.

### Assessment engine

- Configure assessment templates.
- Create questions by dimension and persona.
- Support Likert, single select, multi-select, numeric, free text and evidence upload.
- Launch assessment to selected stakeholders.
- Track completion by persona.
- Save drafts.
- Submit final responses.

### Scoring engine

- Define dimensions, sub-dimensions and weights.
- Calculate response-level, dimension-level and overall scores.
- Assign Product 1.0 / 2.0 / 3.0 / 4.0 classification.
- Support benchmark comparison.
- Generate score explanation and gap summary.

### 2x2 framework engine

- Configure framework axes.
- Map scores to quadrants.
- Display quadrant visualization.
- Generate quadrant interpretation.

### Expert review workspace

- Show generated findings with evidence references.
- Allow consultant edits.
- Allow approve / reject / request revision.
- Capture reviewer comments.
- Maintain version history and audit trail.

### Executive dashboard

- Display maturity score.
- Show dimension scorecards.
- Show 2x2 views.
- Show assessment completion and stakeholder divergence.
- Show recommendations and next steps.

### Report generator

- Generate executive report from approved content.
- Export HTML.
- Prepare PDF-ready layout.
- Include evidence references and assumptions.
- Include expert approval details.

### Admin and security

- User roles.
- Tenant isolation.
- Role-based access control.
- Audit logs.
- Template administration.
- Data retention configuration.

## 6. Runtime agents

The platform will include runtime AI agents. See `03_AGENT_SPEC.md`.

## 7. Non-functional requirements

- Multi-tenant data isolation.
- Enterprise-grade auditability.
- Structured logging.
- Role-based access.
- API versioning.
- Responsive UI.
- Fast dashboard load for typical engagements.
- Ability to seed demo data.
- Ability to export artifacts without external runtime dependencies.

## 8. MVP acceptance criteria

- A consultant can create a client engagement.
- At least three personas can complete assessments.
- Product 4.0 maturity score is calculated.
- A 2x2 framework view is generated.
- AI-generated interpretation is produced with structured output.
- Consultant can approve/edit/reject the output.
- Executive report can be generated from approved content.
- Audit log captures create, update, generate, approve and export actions.
- Seed demo runs end-to-end without manual database edits.
