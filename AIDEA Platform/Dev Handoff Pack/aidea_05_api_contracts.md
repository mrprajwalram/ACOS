# AIDEA API Contracts

## 1. API principles

- Use REST for MVP.
- All endpoints are tenant-aware.
- All mutation endpoints must write audit logs.
- All AI generation endpoints must create `AiArtifact` records.
- Client-facing outputs should only use approved artifacts.
- Use predictable JSON envelopes.

## 2. Standard response envelope

### Success

```json
{
  "ok": true,
  "data": {},
  "meta": {
    "request_id": "string"
  }
}
```

### Error

```json
{
  "ok": false,
  "error": {
    "code": "string",
    "message": "string",
    "details": {}
  },
  "meta": {
    "request_id": "string"
  }
}
```

## 3. Auth and tenant context

Every authenticated request should resolve:

```json
{
  "user_id": "string",
  "tenant_id": "string",
  "role": "string",
  "permissions": ["string"]
}
```

## 4. Engagement APIs

### POST /api/clients

Creates client.

Request:
```json
{
  "name": "string",
  "industry": "string",
  "segment": "string",
  "company_size": "string",
  "region": "string"
}
```

Response:
```json
{
  "client_id": "string"
}
```

### POST /api/engagements

Creates engagement.

Request:
```json
{
  "client_id": "string",
  "name": "string",
  "engagement_type": "assessment|advisory|blueprint",
  "scope": "string",
  "objectives": ["string"]
}
```

### GET /api/engagements/:id

Returns engagement overview with status, stakeholders, assessment completion and latest artifacts.

## 5. Stakeholder APIs

### POST /api/engagements/:id/stakeholders

Request:
```json
{
  "stakeholders": [
    {
      "name": "string",
      "email": "string",
      "persona": "CEO|CTO|CIO|CPO|COO|CFO|CISO|VP_ENGINEERING|HEAD_SUPPORT|OTHER",
      "function": "string"
    }
  ]
}
```

## 6. Assessment APIs

### GET /api/assessment-templates

Returns available templates.

### POST /api/engagements/:id/assessment-runs

Launch assessment.

Request:
```json
{
  "assessment_template_id": "string",
  "stakeholder_ids": ["string"]
}
```

### GET /api/assessment-runs/:id/questions

Returns questions scoped to logged-in stakeholder persona.

### POST /api/assessment-runs/:id/responses

Saves draft or final response.

Request:
```json
{
  "responses": [
    {
      "question_id": "string",
      "raw_response": {},
      "comment": "string",
      "evidence_refs": ["string"]
    }
  ],
  "submit": false
}
```

## 7. Scoring APIs

### POST /api/engagements/:id/calculate-maturity

Calculates maturity score.

Response:
```json
{
  "maturity_score_id": "string",
  "overall_score": 62,
  "maturity_band": "Product 3.0",
  "dimension_scores": {}
}
```

### GET /api/engagements/:id/maturity-score

Returns latest maturity result.

## 8. Framework APIs

### GET /api/frameworks

Returns 2x2 framework library.

### POST /api/engagements/:id/framework-results

Creates framework result.

Request:
```json
{
  "framework_id": "string",
  "x_score": 72,
  "y_score": 54
}
```

## 9. Runtime agent APIs

### POST /api/agents/orchestrate

Routes next agent step.

Request:
```json
{
  "engagement_id": "string",
  "current_phase": "string",
  "user_action": "string",
  "artifact_ids": ["string"]
}
```

Response:
```json
{
  "next_agent": "string",
  "run_id": "string",
  "status": "started|requires_input|blocked"
}
```

### POST /api/agents/:agent_id/run

Runs a specific agent.

Request:
```json
{
  "engagement_id": "string",
  "input": {},
  "options": {
    "save_artifact": true,
    "require_review": true
  }
}
```

Response:
```json
{
  "artifact_id": "string",
  "output": {},
  "confidence_score": 0.82,
  "evidence_refs": ["string"],
  "status": "generated|needs_more_evidence"
}
```

## 10. Workshop and discovery APIs

### POST /api/engagements/:id/workshop-inputs

Request:
```json
{
  "title": "string",
  "input_type": "notes|transcript|observation|document",
  "content": "string",
  "uploaded_file_id": "string|null"
}
```

### POST /api/engagements/:id/generate-use-cases

Runs Use Case Discovery Agent.

### GET /api/engagements/:id/use-cases

Returns use case inventory.

### POST /api/use-cases/:id/score

Scores one use case.

## 11. Business case APIs

### POST /api/use-cases/:id/business-case

Request:
```json
{
  "assumptions": {},
  "currency": "USD|INR",
  "calculator_template_id": "string"
}
```

## 12. Risk APIs

### POST /api/engagements/:id/risk-analysis

Runs Risk of Inaction Agent.

## 13. Simulation APIs

### POST /api/engagements/:id/simulation-scenarios

Request:
```json
{
  "name": "string",
  "selected_initiatives": ["string"],
  "assumptions": {}
}
```

## 14. Blueprint APIs

### POST /api/engagements/:id/blueprints

Generates blueprint.

Request:
```json
{
  "selected_use_case_ids": ["string"],
  "selected_scenario_id": "string",
  "time_horizon": "12|24|36"
}
```

## 15. Review APIs

### GET /api/engagements/:id/review-queue

Returns artifacts awaiting review.

### POST /api/artifacts/:id/reviews

Request:
```json
{
  "status": "approved|rejected|needs_revision",
  "comments": "string",
  "required_edits": ["string"]
}
```

## 16. Report APIs

### POST /api/engagements/:id/reports

Request:
```json
{
  "report_type": "maturity|opportunity|blueprint|executive",
  "artifact_ids": ["string"],
  "format": "html|pdf_ready"
}
```

### GET /api/reports/:id

Returns report metadata and rendered sections.

## 17. Admin APIs

- `GET /api/admin/users`
- `POST /api/admin/users`
- `PATCH /api/admin/users/:id`
- `GET /api/admin/templates`
- `POST /api/admin/templates`
- `GET /api/admin/audit-logs`

## 18. Required error codes

- `UNAUTHENTICATED`
- `FORBIDDEN`
- `TENANT_ACCESS_DENIED`
- `NOT_FOUND`
- `VALIDATION_FAILED`
- `MISSING_EVIDENCE`
- `AGENT_GENERATION_FAILED`
- `APPROVAL_REQUIRED`
- `ARTIFACT_NOT_APPROVED`
- `CONFLICT`
- `INTERNAL_ERROR`
