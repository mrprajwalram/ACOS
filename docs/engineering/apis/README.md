# API Specifications

**Engineering — API Specifications**

---

## Purpose

Contains API design standards, endpoint specifications, request/response schemas, authentication flows, rate limiting policies, and API versioning conventions for all ACOS APIs.

## Scope

This directory is the canonical reference for all apis-related engineering decisions and implementation guidance within ACOS.

## Contents

The AIDEA platform API contracts are fully specified in:

**[`../platform/05-api-contracts.md`](../platform/05-api-contracts.md)**

### Standard Response Envelope

All AIDEA APIs return a consistent JSON envelope:

```ts
// Success
{ "ok": true, "data": {}, "meta": { "request_id": "string" } }

// Error
{ "ok": false, "error": { "code": "string", "message": "string", "details": {} }, "meta": { "request_id": "string" } }
```

### API Groups

| Route Group | Description |
|-------------|-------------|
| `/api/engagements` | Engagement CRUD, stakeholder management |
| `/api/assessments/templates` | Assessment template management |
| `/api/assessments/runs` | Assessment run creation and response capture |
| `/api/scoring/maturity` | Product 4.0 maturity score calculation |
| `/api/frameworks` | 2x2 framework management and evaluation |
| `/api/use-cases/discover` | Use case discovery and scoring |
| `/api/prioritization/portfolio` | Use case portfolio ranking |
| `/api/calculators/run` | Business case calculator execution |
| `/api/risk/run` | Risk of not transforming analysis |
| `/api/simulator/scenarios` | Simulation scenario management |
| `/api/blueprints/generate` | Blueprint generation |
| `/api/reports/generate` | Executive report generation |
| `/api/reviews` | Expert audit workflow |
| `/api/admin/users` | User management |
| `/api/admin/audit-logs` | Audit log access |

### API Design Principles

1. REST for MVP; tRPC or GraphQL can be layered later
2. All endpoints are tenant-aware — tenant resolved from auth context
3. All mutation endpoints write audit logs
4. All AI generation endpoints create `AiArtifact` records
5. Client-facing outputs must only use approved artifacts
6. All requests carry `requestId` and `traceId` in meta

## Navigation

- **Parent:** [Engineering](../README.md)
- **Architecture Foundation:** [architecture/foundation/](../../architecture/foundation/README.md)

## Related Documents

- [System Architecture](../../architecture/foundation/03-system-architecture.md)
- [Engineering Principles](../../architecture/foundation/04-engineering-principles.md)
