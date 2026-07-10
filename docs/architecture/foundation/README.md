# Architecture Foundation

**ACOS Core Architecture Documents**

---

## Purpose

This directory contains the foundational architecture and engineering documents that define ACOS as a platform. These documents specify the system architecture, core engineering principles, and the design of every major subsystem that the ACOS platform is built upon.

## Scope

The foundation documents establish the architectural contracts that all ACOS components must honour. They are the authoritative reference for system design decisions, subsystem interfaces, and engineering standards across the entire ACOS codebase.

## Contents

### System & Engineering Foundation

| Document | File | Description |
|----------|------|-------------|
| System Architecture | [03-system-architecture.md](03-system-architecture.md) | High-level system design, component topology, and architectural decisions for the ACOS platform |
| Engineering Principles | [04-engineering-principles.md](04-engineering-principles.md) | Core engineering philosophy, design principles, coding standards, and quality requirements |

### Core Subsystems

| Document | File | Description |
|----------|------|-------------|
| Agent Framework | [agent-framework.md](agent-framework.md) | Architecture of the ACOS agent execution model, agent lifecycle, and agent coordination |
| Workflow Engine | [workflow-engine.md](workflow-engine.md) | Design of the workflow orchestration engine, workflow definitions, and execution runtime |
| Orchestration Engine | [orchestration-engine.md](orchestration-engine.md) | Multi-agent orchestration architecture, task routing, and coordination patterns |
| Reasoning Framework | [reasoning-framework.md](reasoning-framework.md) | Reasoning architecture, chain-of-thought design, and decision-making models |
| Knowledge Base & RAG | [knowledge-base-rag.md](knowledge-base-rag.md) | Knowledge graph design, RAG pipeline architecture, and retrieval strategies |
| Organizational Memory | [organizational-memory.md](organizational-memory.md) | Long-term memory architecture, context persistence, and institutional knowledge systems |
| Prompt Engineering | [prompt-engineering.md](prompt-engineering.md) | Prompt design principles, template architecture, and prompt lifecycle management |
| Event System | [event-system.md](event-system.md) | Event-driven architecture, event schemas, and event processing pipeline |
| Security | [security.md](security.md) | Security architecture, threat model, authentication, authorization, and data protection |

## Navigation

- **Parent:** [Architecture](../README.md)
- **Frameworks:** [architecture/frameworks/](../frameworks/README.md)

## Related Documents

- [Product Vision](../../product/00-product-vision.md)
- [Product Philosophy](../../product/01-product-philosophy.md)
- [ACOS Framework Series](../frameworks/README.md)
