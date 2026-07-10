# Database Design

**Engineering — Database Design**

---

## Purpose

Documents the data models, schema design rationale, migration procedures, indexing strategies, and query performance guidelines for all ACOS data stores.

## Scope

This directory is the canonical reference for all database-related engineering decisions and implementation guidance within ACOS.

## Contents

The AIDEA platform data model is fully specified in:

**[`../platform/04-data-model.md`](../platform/04-data-model.md)**

That document defines all entities, field types, relationships, modeling principles, and multi-tenancy rules. It is the authoritative data model specification.

### Entity Groups

| Group | Key Entities | Description |
|-------|-------------|-------------|
| Tenant & Users | Tenant, User, Role | Multi-tenancy, RBAC, identity |
| Engagement | ClientAccount, Engagement, Stakeholder | Client and engagement management |
| Assessment | AssessmentTemplate, AssessmentDimension, AssessmentQuestion, AssessmentRun, AssessmentResponse | Survey engine and response capture |
| Maturity | MaturityModel, MaturityBand, MaturityScore | Product 4.0 scoring and classification |
| Frameworks | Framework, FrameworkQuadrant, FrameworkResult | 2x2 consulting framework engine |
| Use Cases | ValueChainMap, UseCaseTemplate, UseCase, UseCaseScore | Discovery and prioritization |
| Business Case | CalculatorTemplate, BusinessCase | ROI and investment modeling |
| Risk | RiskModel, RiskAssessment | Risk of not transforming |
| Blueprint & Simulator | RoadmapItem, SimulationScenario, Blueprint | Roadmap and simulation |
| Audit & Reporting | ReviewTask, ReportArtifact, AuditLog, AiArtifact | Expert audit and report management |

### Modeling Principles (from AIDEA spec)

1. Multi-tenant from day one — every table scoped to tenant or engagement
2. Every AI-generated output is versioned as an `AiArtifact`
3. Every recommendation retains evidence references and assumptions
4. Expert approvals are auditable and immutable
5. Templates are versioned separately from engagement data

## Navigation

- **Parent:** [Engineering](../README.md)
- **Architecture Foundation:** [architecture/foundation/](../../architecture/foundation/README.md)

## Related Documents

- [System Architecture](../../architecture/foundation/03-system-architecture.md)
- [Engineering Principles](../../architecture/foundation/04-engineering-principles.md)
