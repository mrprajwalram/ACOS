# AIDEA Technical Build Guide

## 1. Recommended stack

### Frontend
- Next.js App Router
- TypeScript
- Tailwind
- shadcn/ui
- AI Elements for AI-generated text rendering
- Recharts or similar for dashboards

### Backend
- Next.js Route Handlers and Server Actions
- Postgres with Drizzle ORM
- Blob/object storage for uploaded documents and report exports
- Redis/cache where needed for rate limiting, ephemeral state and job/session tracking

### AI layer
- Structured AI outputs using schema validation.
- Tool-based agents for deterministic operations.
- Agentic orchestration should use durable workflows when a run spans multiple steps, approvals or long-running operations.
- AI-generated client-facing content must pass expert review.

## 2. Important implementation notes

- Use lazy initialization for database, Redis and service clients to avoid build-time environment variable crashes.
- Do not commit secrets.
- Never expose server secrets through `NEXT_PUBLIC_` variables.
- Use structured logging in every API route and generation workflow.
- Use AI Elements / markdown-safe renderer for AI-generated browser text.
- Use schema-validated outputs for agent results.
- Use approval gates for strategic recommendations and final artifacts.
- Use versioned artifacts for all AI-generated outputs.

## 3. Suggested repository structure

```text
aidea/
  app/
    dashboard/
    engagements/
    assessments/
    reports/
    admin/
    api/
      clients/
      engagements/
      assessment-runs/
      agents/
      reports/
      reviews/
  components/
    ui/
    dashboard/
    engagement/
    assessment/
    reports/
    agents/
  lib/
    auth/
    db/
    scoring/
    frameworks/
    agents/
    calculators/
    reports/
    audit/
    logging/
  workflows/
    assessment-report-workflow.ts
    opportunity-discovery-workflow.ts
    blueprint-workflow.ts
  db/
    schema.ts
    migrations/
    seed.ts
  docs/
    architecture.md
    agent-spec.md
  tests/
    unit/
    integration/
    e2e/
  evals/
    cases.jsonl
    run_local.ts
```

## 4. Module ownership

| Module | Code area |
|---|---|
| Client workspace | `app/engagements`, `lib/engagements` |
| Assessment engine | `app/assessments`, `lib/assessments` |
| Scoring engine | `lib/scoring` |
| Framework engine | `lib/frameworks` |
| Runtime agents | `lib/agents` |
| Durable workflows | `workflows` |
| Review workflow | `app/reviews`, `lib/reviews` |
| Report generation | `app/reports`, `lib/reports` |
| Admin | `app/admin`, `lib/admin` |
| Audit | `lib/audit` |

## 5. Agent implementation pattern

Each runtime agent should have:

```text
lib/agents/<agent-name>/
  instructions.md
  schema.ts
  tools.ts
  run.ts
  tests.ts
```

Minimum implementation:

- `schema.ts`: zod input and output schemas
- `instructions.md`: stable system instructions
- `tools.ts`: deterministic tools available to the agent
- `run.ts`: agent runner function
- `tests.ts`: schema and behavior tests

## 6. Example agent runner shape

```ts
export async function runMaturityInterpretationAgent(input: MaturityInterpretationInput) {
  const validatedInput = MaturityInterpretationInputSchema.parse(input)

  const result = await generateStructuredOutput({
    agentId: "maturity_interpretation_agent",
    input: validatedInput,
    outputSchema: MaturityInterpretationOutputSchema,
    instructions: maturityInterpretationInstructions,
  })

  await saveAiArtifact({
    engagementId: input.engagementId,
    agentId: "maturity_interpretation_agent",
    artifactType: "maturity_interpretation",
    output: result.output,
    confidenceScore: result.output.confidence_score,
    evidenceRefs: result.output.evidence_refs,
  })

  return result.output
}
```

## 7. Workflow pattern

Use durable workflows for:

- Long-running assessment-to-report generation
- Multi-agent orchestration
- Expert approval waits
- Report generation with multiple sections
- Scenario simulation
- Blueprint generation

Workflow should orchestrate. Step functions should do database calls, AI calls, file I/O and event streaming.

## 8. Human approval pattern

Every approval workflow should support:

- artifact to review
- reviewer
- status
- comments
- required edits
- approved sections
- rejected sections
- audit log

Client report generation must check approval status.

## 9. Security model

### Roles

- `platform_admin`
- `consultant`
- `reviewer`
- `engagement_manager`
- `client_admin`
- `client_stakeholder`
- `viewer`

### Rules

- Tenant isolation is mandatory.
- Client stakeholders can only access their own assessment and shared reports.
- Consultants can access assigned engagements.
- Reviewers can review assigned artifacts.
- Admins can manage templates and users.
- Audit logs must capture all mutations.

## 10. Testing strategy

### Unit tests

- scoring calculations
- framework quadrant mapping
- calculator formulas
- schema validation
- permission checks

### Integration tests

- create engagement → launch assessment
- submit response → calculate score
- generate artifact → review → report

### Agent evals

Each agent must have eval cases for:

- happy path
- missing evidence
- weak/ambiguous inputs
- guardrail violation
- required approval
- output schema compliance

### E2E tests

- consultant creates engagement
- stakeholders submit assessments
- maturity report generated
- consultant approves report
- report exported

## 11. Seed data

Required seed data:

- Sample client: SaaS platform company
- Sample engagement: Product 4.0 maturity assessment
- Personas: CEO, CTO, CPO, COO, CFO, CISO, VP Engineering, Head of Support
- Assessment template with dimensions and questions
- Sample responses
- Two 2x2 frameworks
- Sample maturity score
- Sample AI artifact
- Sample approved report

## 12. Build quality checklist

Before merging:

- Typecheck passes.
- Unit tests pass.
- No secrets committed.
- RBAC checked.
- Tenant filters applied.
- Audit logs created for mutations.
- AI outputs schema-validated.
- AI output displayed with markdown-safe component.
- All client-facing artifacts require approval.
- Seed demo still runs.
