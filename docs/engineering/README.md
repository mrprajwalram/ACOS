# Engineering

**ACOS Engineering Implementation Documentation**

---

## Purpose

This directory contains the implementation-level engineering documentation for ACOS. While the Architecture section defines what to build and why, the Engineering section defines how to build it — covering service design, API contracts, event schemas, database models, deployment procedures, monitoring strategy, and security implementation.

## Scope

Engineering documentation targets the development teams building and maintaining ACOS components. It provides the actionable implementation guidance required to translate architectural intent into production-grade software.

## Contents

| Section | Description |
|---------|-------------|
| [platform/](platform/README.md) | **AIDEA Platform Dev Handoff Pack** — BRD, PRD, Agent Spec, Data Model, API Contracts, Sprint Plan, Build Guide |
| [services/](services/README.md) | Service design, domain boundaries, inter-service communication, and service contracts |
| [apis/](apis/README.md) | API design standards, endpoint specifications, authentication, and versioning conventions — see also [platform/05-api-contracts.md](platform/05-api-contracts.md) |
| [events/](events/README.md) | Event schema definitions, event bus configuration, and event-driven integration patterns |
| [database/](database/README.md) | Data models, schema design, migration strategy, and query performance guidelines — see also [platform/04-data-model.md](platform/04-data-model.md) |
| [deployment/](deployment/README.md) | Deployment pipelines, infrastructure-as-code, environment configuration, and release procedures |
| [monitoring/](monitoring/README.md) | Observability architecture, metrics, logging, distributed tracing, and alerting |
| [security/](security/README.md) | Security implementation, vulnerability management, secrets handling, and compliance controls |

## AIDEA Technology Stack

AIDEA is built on the following stack (see [platform/07-technical-build-guide.md](platform/07-technical-build-guide.md) for full specification):

| Layer | Technology |
|-------|-----------|
| Framework | Next.js App Router |
| Language | TypeScript |
| UI System | Tailwind CSS + shadcn/ui |
| Database | Postgres (Neon / Supabase) with Drizzle ORM |
| Cache / Queue | Upstash Redis |
| Object Storage | Vercel Blob / S3-compatible |
| AI Orchestration | Vercel AI SDK |
| Durable Workflows | Vercel Workflow DevKit |
| Auth | Clerk / Auth.js / enterprise SSO |
| Deployment | Vercel / containerized |

## Navigation

- **Parent:** [Documentation Root](../README.md)
- **Architecture:** [architecture/](../architecture/README.md)
- **Product:** [product/](../product/README.md)
- **Sync Analysis:** [ACOS ↔ AIDEA Sync Analysis](../SYNC-ANALYSIS.md)
- **Bridge Mapping:** [AIDEA-ACOS Bridge](../AIDEA-ACOS-BRIDGE.md)

## Related Documents

- [System Architecture](../architecture/foundation/03-system-architecture.md)
- [Engineering Principles](../architecture/foundation/04-engineering-principles.md)
- [Security Architecture](../architecture/foundation/security.md)
- [Event System](../architecture/foundation/event-system.md)
