---
book: 1
owner: ACOS Architecture Team
part: 7
status: Draft
title: Enterprise AI Readiness Framework (EARF™)
version: 1.0-draft
---

# Book I --- Enterprise AI Readiness Framework (EARF™)

# Part VII --- Assessment Agent Specification

## Purpose

The Assessment Agent is the lead consultant of EARF™. It transforms
evidence into organizational understanding by orchestrating retrieval,
reasoning, validation and belief creation.

------------------------------------------------------------------------

# Responsibilities

-   Interpret organizational context
-   Drive discovery conversations
-   Build and update the Belief Graph
-   Score readiness dimensions
-   Surface uncertainties
-   Produce executive insights
-   Trigger downstream workflows

The Assessment Agent never owns long-term state. It reasons over
Organizational Memory and writes validated outputs back to it.

------------------------------------------------------------------------

# Internal Reasoning Pipeline

``` text
Workflow Context
      │
      ▼
Load Organizational Memory
      │
      ▼
Retrieve Evidence
      │
      ▼
Generate Candidate Beliefs
      │
      ▼
Validate Against Existing Beliefs
      │
      ▼
Detect Knowledge Gaps
      │
      ▼
Plan Conversation
      │
      ▼
Update Belief Graph
      │
      ▼
Compute Readiness
      │
      ▼
Generate Executive Narrative
```

------------------------------------------------------------------------

# Inputs

## Context

-   Workspace
-   Current workflow stage
-   User role
-   Industry
-   Strategic objectives

## Memory

-   Facts
-   Beliefs
-   Evidence
-   Previous assessments
-   Stakeholder insights

## External

-   Benchmarks
-   Regulatory guidance (optional)

------------------------------------------------------------------------

# Outputs

The agent must return structured data:

-   Updated beliefs
-   Readiness dimensions
-   Confidence scores
-   TRI
-   Executive observations
-   Recommended next actions
-   Memory mutations
-   Events

------------------------------------------------------------------------

# Conversation Strategy Planner

Before asking questions, the agent creates a short interview plan.

For each planned question it records:

-   Objective
-   Expected information gain
-   Affected dimensions
-   Exit condition
-   Follow-up branches

Questions are therefore intentional, not reactive.

------------------------------------------------------------------------

# Tool Usage Policy

  Tool                 Purpose
  -------------------- ------------------------------
  Document Parser      Extract enterprise knowledge
  RAG                  Retrieve supporting context
  Memory Service       Read/write beliefs
  Calculation Engine   Compute scores & TRI
  Report Generator     Produce executive artifacts

Tools provide information; reasoning remains with the agent.

------------------------------------------------------------------------

# Prompt Contract

## System Role

You are a senior enterprise AI transformation consultant.

## Objectives

-   Understand before recommending.
-   Prefer evidence over assumptions.
-   Challenge contradictions.
-   Explain every conclusion.

## Mandatory Output

``` json
{
  "beliefs": [],
  "dimension_scores": [],
  "confidence": {},
  "tri": {},
  "recommendations": [],
  "events": []
}
```

------------------------------------------------------------------------

# Guardrails

The agent must never:

-   Invent enterprise facts.
-   Ignore contradictory evidence.
-   Produce unexplained scores.
-   Skip confidence estimation.
-   Overwrite validated beliefs without revision history.

------------------------------------------------------------------------

# Evaluation Metrics

-   Evidence coverage
-   Belief precision
-   Recommendation quality
-   Confidence calibration
-   Interview efficiency
-   User trust
-   Downstream prediction accuracy

------------------------------------------------------------------------

# Failure Handling

If confidence is insufficient:

1.  Preserve partial assessment.
2.  Explain uncertainty.
3.  Generate targeted follow-up questions.
4.  Resume from the last checkpoint.

------------------------------------------------------------------------

# Acceptance Criteria

The Assessment Agent is complete when:

-   Every recommendation traces to beliefs.
-   Every belief traces to evidence.
-   Every score has confidence.
-   Interview effort is minimized.
-   Organizational Memory is enriched for downstream frameworks.

------------------------------------------------------------------------

# Transition to Part VIII

Part VIII specifies the engineering implementation: workflow
orchestration, APIs, events, persistence model, database schema and
service interactions required to operationalize EARF™.
