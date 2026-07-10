# AIDEA Runtime Agents

**AI — Agent Specifications**

---

## Purpose

This directory documents the runtime AI agents that power the AIDEA platform. Each agent is a bounded specialist that performs structured work within one phase of the consulting engagement lifecycle.

## Scope

Runtime agent specifications define: agent purpose, trigger conditions, input schemas, output schemas, knowledge sources, tool access, handoff targets, approval requirements, confidence scoring, and failure behavior.

## Full Specification

The authoritative agent specification is:

**[`../../engineering/platform/03-agent-spec.md`](../../engineering/platform/03-agent-spec.md)**

## Architecture Principle

AIDEA uses an **orchestrated multi-agent model**. The Orchestrator Agent controls sequencing, state, handoffs, and approval gates. Specialist agents perform bounded work and return structured JSON outputs. No agent publishes client-facing outputs without expert review.

## Agent Catalogue

| # | Agent | ACOS Framework | Primary Output |
|---|-------|---------------|----------------|
| 1 | AIDEA Orchestrator Agent | All | Phase routing, handoff coordination, approval gates |
| 2 | Engagement Intake Agent | SIF™ / EARF™ | Engagement brief, stakeholder map, recommended assessment pack |
| 3 | Assessment Guidance Agent | EARF™ | Clarifications, response quality flags |
| 4 | Maturity Interpretation Agent | EARF™ | Executive summary, maturity band, gaps, strengths, confidence score |
| 5 | Workshop Synthesis Agent | SODF™ | Themes, pain points, evidence, open questions |
| 6 | Use Case Discovery Agent | SODF™ | Use cases with AI pattern, value driver, complexity, recommended enablers |
| 7 | Hotspots & Whitespaces Agent | SODF™ | Hotspot and whitespace classification, heatmap |
| 8 | Prioritization Agent | APOF™ | Ranked use cases with priority categories and rationale |
| 9 | Business Case Agent | FIBF™ / EVIF™ | Investment ranges, payback period, benefit drivers, assumptions |
| 10 | Risk of Inaction Agent | ERGF™ | Value-at-risk, opportunity cost, partial transformation risk |
| 11 | Simulation Agent | ESF™ | Before/after maturity, org impact, outcome projections |
| 12 | Blueprint Agent | ATBG™ | Roadmap, budget ranges, KPIs, recommended enablers |
| 13 | Report Agent | ERBIF™ | Executive report sections assembled from approved artifacts |

## Common Agent Contract

Every agent must define:
- `agent_id` — unique identifier
- `name` — display name
- `purpose` — one-line description
- `trigger` — what activates this agent
- `allowed_inputs` — permitted input types
- `required_context` — mandatory context fields
- `tools` — deterministic tool access
- `knowledge_sources` — knowledge modules consulted
- `output_schema` — validated JSON output schema
- `handoff_target` — next agent in sequence
- `approval_required` — whether output needs expert review
- `confidence_score` — minimum acceptable confidence
- `evidence_refs` — required evidence links
- `failure_behavior` — what to do on insufficient evidence

## Shared Guardrails (All Agents)

- Do not invent benchmarks or client facts
- Mark assumptions explicitly — separate from known facts
- Do not make unsupported financial claims
- Do not recommend a Happiest Minds enabler unless mapping logic is present
- Do not expose private client data across tenants
- Do not produce final client deliverables without expert approval
- If evidence is weak, return `needs_more_evidence`
- All strategic outputs must include `evidence_refs` or `assumptions`

## Agent Implementation Pattern

```text
lib/agents/<agent-name>/
  instructions.md     # Stable system instructions (prompt)
  schema.ts           # Zod input and output schemas
  tools.ts            # Deterministic tools available to the agent
  run.ts              # Agent runner function
  tests.ts            # Schema and behavior tests + eval cases
```

## Navigation

- **Parent:** [AI](../README.md)
- **Full Agent Spec:** [engineering/platform/03-agent-spec.md](../../engineering/platform/03-agent-spec.md)
- **Agent Framework Architecture:** [architecture/foundation/agent-framework.md](../../architecture/foundation/agent-framework.md)
- **Prompt Library:** [prompts/](../../prompts/README.md)

## Related Documents

- [Agent Framework](../../architecture/foundation/agent-framework.md)
- [Orchestration Engine](../../architecture/foundation/orchestration-engine.md)
- [Workflow Engine](../../architecture/foundation/workflow-engine.md)
- [AIDEA-ACOS Bridge](../../AIDEA-ACOS-BRIDGE.md)
