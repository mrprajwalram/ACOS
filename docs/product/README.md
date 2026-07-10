# Product

**AIDEA Product Documentation**

---

## What This Section Contains

This directory contains all product documentation for AIDEA — the AI-Driven, Expert-Audited Consulting Platform for Product 4.0 Transformation.

Documents are organized into two layers:

| Layer | Directory | Purpose |
|-------|-----------|---------|
| **AIDEA Canonical** | `aidea/` | The authoritative product specification — what AIDEA is, how it works, who it serves. **Start here for all product and implementation decisions.** |
| **ACOS Strategic Vision** | root files | The underlying ACOS operating system vision — principles, philosophy, and journey model that AIDEA operationalizes |

> **When the two layers appear to differ, AIDEA canonical documents take precedence for implementation decisions.** The ACOS vision documents describe the strategic ambition; the AIDEA documents define the actual product being built.

---

## AIDEA Canonical Documents (Start Here)

| Document | Description |
|----------|-------------|
| [aidea/product-definition.md](aidea/product-definition.md) | What AIDEA is, the problem it solves, target markets, target users, what it is not, north star |
| [aidea/product-40-maturity-model.md](aidea/product-40-maturity-model.md) | The 9-dimension Product 4.0 maturity model — canonical scoring specification |
| [aidea/user-journeys.md](aidea/user-journeys.md) | The 7 core AIDEA user journeys from engagement creation to blueprint delivery |
| [aidea/build-philosophy.md](aidea/build-philosophy.md) | The 8 non-negotiable build principles — what AIDEA must and must never be |
| [aidea/module-overview.md](aidea/module-overview.md) | All 15 AIDEA modules with purpose, ACOS framework mapping, and MVP phase |

---

## ACOS Strategic Vision Documents

These documents articulate the underlying operating system vision and consulting philosophy that AIDEA implements.

| Document | Description |
|----------|-------------|
| [00-product-vision.md](00-product-vision.md) | The ACOS strategic vision — democratize AI transformation consulting through an intelligent consulting operating system |
| [01-product-philosophy.md](01-product-philosophy.md) | The ACOS product philosophy — evidence before opinion, human-in-the-loop, explainability by default |
| [02-user-journey.md](02-user-journey.md) | The ACOS strategic user journey — the ideal consulting experience that AIDEA aims to deliver |

---

## How These Layers Relate

The ACOS vision documents describe **where the platform is heading strategically**. AIDEA implements **the current product that makes that vision real**.

For example:

| ACOS Vision | AIDEA Implementation |
|-------------|---------------------|
| "Conversation over Forms" | AIDEA uses structured surveys for assessment (most reliable for multi-stakeholder enterprise input) with AI assistance embedded throughout |
| "Memory over Context Windows" | AIDEA implements this through the Knowledge Repository and evidence linking — each artifact preserves its evidence chain |
| "Upload Documents → AI builds organizational memory" | AIDEA captures organizational knowledge through structured assessments, workshop synthesis, and evidence attachments — not raw document upload at MVP 1 |
| "10-stage consulting journey" | AIDEA implements 7 specific user journeys across 4 MVP waves |

---

## Reading Order

**For engineering teams:** Start with [aidea/product-definition.md](aidea/product-definition.md) → [aidea/user-journeys.md](aidea/user-journeys.md) → [../engineering/platform/](../engineering/platform/README.md)

**For consulting teams:** Start with [aidea/product-definition.md](aidea/product-definition.md) → [aidea/module-overview.md](aidea/module-overview.md) → [../architecture/frameworks/](../architecture/frameworks/README.md)

**For architecture teams:** Start with [aidea/build-philosophy.md](aidea/build-philosophy.md) → [../engineering/platform/architecture.md](../engineering/platform/architecture.md) → [../architecture/foundation/](../architecture/foundation/README.md)

---

## Navigation

- **Parent:** [Documentation Root](../README.md)
- **AIDEA Developer Pack:** [engineering/platform/](../engineering/platform/README.md)
- **ACOS Frameworks:** [architecture/frameworks/](../architecture/frameworks/README.md)
- **Bridge Mapping:** [AIDEA-ACOS Bridge](../AIDEA-ACOS-BRIDGE.md)
