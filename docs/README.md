# ACOS Documentation

**AI Consulting Operating System — Enterprise Documentation**

---

## What is ACOS?

ACOS (AI Consulting Operating System) is an AI-native consulting delivery platform designed to systematize, accelerate, and scale enterprise AI transformation consulting. ACOS operationalizes a structured methodology — comprising ten proprietary consulting frameworks — into an intelligent, agent-driven system that produces enterprise-grade consulting outputs at unprecedented speed and consistency.

ACOS replaces the traditional consulting model's dependence on individual expertise and manual analysis with a systematic, intelligence-driven operating system that:

- Assesses enterprise AI readiness with scientific rigour
- Identifies and qualifies high-value AI transformation opportunities
- Constructs defensible business cases and financial models
- Manages AI program portfolios with portfolio intelligence
- Governs risk and compliance across AI initiatives
- Produces board-ready reporting and transformation blueprints

---

## Documentation Structure

```
docs/
├── product/                    Product vision, philosophy, and user journey
├── architecture/
│   ├── foundation/             System architecture, engineering principles, core subsystems
│   ├── meta-architecture/      Architectural patterns and design philosophy
│   ├── reference-architecture/ Canonical deployment and integration blueprints
│   └── frameworks/             Ten ACOS consulting frameworks (EARF™ – ATBG™)
├── engineering/
│   ├── services/               Service design and domain boundaries
│   ├── apis/                   API specifications and contracts
│   ├── events/                 Event schemas and integration patterns
│   ├── database/               Data models and schema design
│   ├── deployment/             CI/CD, infrastructure, and release procedures
│   ├── monitoring/             Observability, metrics, and alerting
│   └── security/               Security implementation and compliance
├── runtime/                    Runtime architecture and execution environment
├── graphs/                     Architecture and knowledge graphs
├── ai/                         AI model configurations and research
├── research/                   Research, competitive analysis, and innovation
├── knowledge/                  Knowledge base, playbooks, and domain expertise
├── demos/                      Demonstrations and worked examples
├── assets/                     Shared diagrams, images, and visual assets
├── prompts/                    Production prompt library for ACOS agents
├── templates/                  Document and deliverable templates
└── archive/                    Deprecated and superseded documents
```

---

## Architecture Overview

ACOS is built on a multi-agent orchestration architecture comprising:

| Component | Description |
|-----------|-------------|
| **Agent Framework** | Autonomous agent execution model with role-specialized consulting agents |
| **Workflow Engine** | Structured workflow orchestration driving multi-step framework execution |
| **Orchestration Engine** | Multi-agent coordination, task routing, and parallel execution management |
| **Reasoning Framework** | Chain-of-thought reasoning, decision modeling, and analytical intelligence |
| **Knowledge Base & RAG** | Enterprise knowledge graph with retrieval-augmented generation |
| **Organizational Memory** | Long-term context persistence and institutional knowledge retention |
| **Prompt Engineering** | Structured prompt architecture driving consistent agent behaviour |
| **Event System** | Event-driven integration backbone for real-time coordination |
| **Security** | Zero-trust security architecture with enterprise-grade data protection |

→ See [Architecture Foundation](architecture/foundation/README.md) for full specifications.

---

## Framework Overview

ACOS delivers consulting value through ten proprietary frameworks, each addressing a distinct domain of enterprise AI transformation:

| # | Framework | Full Name | Purpose |
|---|-----------|-----------|---------|
| I | [EARF™](architecture/frameworks/EARF/README.md) | Enterprise AI Readiness Framework | Assess and diagnose enterprise AI readiness |
| II | [SIF™](architecture/frameworks/SIF/README.md) | Stakeholder Intelligence Framework | Map and engage enterprise stakeholders |
| III | [SODF™](architecture/frameworks/SODF/README.md) | Strategic Opportunity Discovery Framework | Discover and qualify AI transformation opportunities |
| IV | [EVIF™](architecture/frameworks/EVIF/README.md) | Enterprise Value Intelligence Framework | Quantify and model AI program business value |
| V | [APOF™](architecture/frameworks/APOF/README.md) | AI Portfolio Optimization Framework | Optimize and govern the AI initiative portfolio |
| VI | [FIBF™](architecture/frameworks/FIBF/README.md) | Financial Intelligence & Business Case Framework | Construct rigorous financial cases for AI investments |
| VII | [ERGF™](architecture/frameworks/ERGF/README.md) | Enterprise Risk & Governance Framework | Manage risk and govern AI programs |
| VIII | [ESF™](architecture/frameworks/ESF/README.md) | Enterprise Simulation Framework | Validate strategies through scenario simulation |
| IX | [ERBIF™](architecture/frameworks/ERBIF/README.md) | Executive Reporting & Board Intelligence Framework | Produce board-ready AI program intelligence |
| X | [ATBG™](architecture/frameworks/ATBG/README.md) | AI Transformation Blueprint Generator | Synthesize all frameworks into an executable blueprint |

The frameworks operate in sequence, with outputs from earlier frameworks feeding inputs to later ones. EARF™ establishes the foundation; ATBG™ synthesizes all outputs into the final deliverable.

→ See [Framework Index](architecture/frameworks/README.md) for the complete framework documentation (82 documents).

---

## Quick Navigation

### For Product & Strategy Teams
- [Product Vision](product/00-product-vision.md)
- [Product Philosophy](product/01-product-philosophy.md)
- [User Journey](product/02-user-journey.md)

### For Architecture Teams
- [System Architecture](architecture/foundation/03-system-architecture.md)
- [Engineering Principles](architecture/foundation/04-engineering-principles.md)
- [Framework Series Index](architecture/frameworks/README.md)

### For Engineering Teams
- [Agent Framework](architecture/foundation/agent-framework.md)
- [Workflow Engine](architecture/foundation/workflow-engine.md)
- [Event System](architecture/foundation/event-system.md)
- [Security Architecture](architecture/foundation/security.md)
- [Engineering Implementation](engineering/README.md)

### For Consulting Teams
- [EARF™ — Readiness Assessment](architecture/frameworks/EARF/README.md)
- [SODF™ — Opportunity Discovery](architecture/frameworks/SODF/README.md)
- [ATBG™ — Blueprint Generation](architecture/frameworks/ATBG/README.md)
- [Prompt Library](prompts/README.md)
- [Deliverable Templates](templates/README.md)

---

## Repository Conventions

### Document Numbering

Core product and architecture documents use a numeric prefix (`00-`, `01-`, etc.) to indicate reading order. Framework books use the `Book-N_FRAMEWORK_Part-M.md` naming convention. All other documents use descriptive kebab-case names.

### README Files

Every directory contains a `README.md` that provides:
- **Purpose** — why this directory exists
- **Scope** — what belongs here
- **Contents** — index of files with descriptions
- **Navigation** — links to parent, siblings, and related directories
- **Related Documents** — cross-section links

### Versioning

All documents carry a `Version:` field in their header. Document versions are incremented when content is substantively revised. The repository version is tracked separately at the platform level.

### Contribution Guidelines

1. Place documents in the correct section according to this README's structure.
2. Every new directory requires a `README.md` before merging.
3. Update the parent directory's `README.md` contents table when adding a document.
4. Verify that all relative links resolve correctly before committing.
5. Never modify archived documents in `archive/`.

---

## Document Count

| Section | Documents |
|---------|-----------|
| Product | 3 |
| Architecture Foundation | 11 |
| Architecture Frameworks | 82 |
| Engineering (implementation) | 7 subdirectories |
| **Total current** | **96+** |

---

*ACOS Documentation — Version 0.1 — AI Consulting Operating System*
