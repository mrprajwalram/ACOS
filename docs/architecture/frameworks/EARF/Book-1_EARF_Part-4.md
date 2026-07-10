---
book: 1
owner: ACOS Architecture Team
part: 4
status: Draft
title: Enterprise AI Readiness Framework (EARF™)
version: 1.0-draft
---

# Book I --- Enterprise AI Readiness Framework (EARF™)

# Part IV --- Adaptive Interview Engine

## Purpose

The Adaptive Interview Engine is the conversational intelligence layer
of EARF™.

Its objective is not to ask many questions.

Its objective is to ask the **minimum number of questions required to
maximize organizational understanding**.

------------------------------------------------------------------------

# Design Principles

1.  Infer before asking.
2.  Every question must reduce uncertainty.
3.  Prefer high business impact over high volume.
4.  Maintain conversational flow.
5.  Reuse answers across multiple readiness dimensions.

------------------------------------------------------------------------

# Interview Lifecycle

``` text
Current Organizational Memory
          │
          ▼
Knowledge Gap Analysis
          │
          ▼
Expected Information Gain (EIG)
          │
          ▼
Question Planner
          │
          ▼
User Response
          │
          ▼
Evidence Validation
          │
          ▼
Confidence Update
          │
          ▼
Organizational Memory Update
          │
          ▼
Recalculate Remaining Gaps
```

------------------------------------------------------------------------

# Interview State Machine

States:

-   Preparing
-   Asking
-   WaitingForResponse
-   Validating
-   UpdatingMemory
-   Replanning
-   Completed

The engine may loop between Asking → Validating → Replanning until
confidence thresholds are met.

------------------------------------------------------------------------

# Knowledge Gap Model

Each gap is represented as:

-   Gap ID
-   Related readiness dimension
-   Current confidence
-   Evidence available
-   Missing evidence
-   Business impact
-   Downstream dependency
-   Suggested question
-   Priority

------------------------------------------------------------------------

# Expected Information Gain (EIG)

Questions are ranked using:

    Priority =
    Information Gain
    × Business Impact
    × Dependency Weight
    × Confidence Deficit

Examples:

High Priority: - Executive AI strategy - Data ownership - Governance
authority

Low Priority: - Minor tooling preferences - Team naming conventions

------------------------------------------------------------------------

# Question Types

## Clarification

Resolve ambiguity.

> "Who owns enterprise data governance?"

## Validation

Confirm inferred knowledge.

> "Based on your annual report, customer retention is a strategic
> priority. Is that correct?"

## Expansion

Add missing context.

> "How is AI success measured today?"

## Challenge

Test assumptions.

> "Several stakeholders described governance as mature, but no formal AI
> policy was found. Can you clarify?"

------------------------------------------------------------------------

# Multi-Dimension Questions

One answer should improve several dimensions.

Example:

> "How are AI investments approved?"

Can improve:

-   Leadership
-   Governance
-   Strategy
-   Change Management
-   Value Realization

------------------------------------------------------------------------

# Contradiction Detection

When new responses conflict with existing evidence:

1.  Preserve both sources.
2.  Reduce confidence.
3.  Highlight inconsistency.
4.  Request clarification.
5.  Avoid overwriting validated evidence.

------------------------------------------------------------------------

# Stopping Criteria

The interview ends when:

-   All critical dimensions exceed confidence threshold.
-   Remaining uncertainty has low business impact.
-   User chooses to continue later.

Avoid asking unnecessary questions.

------------------------------------------------------------------------

# UX Principles

The interview should feel like a senior consultant.

Instead of:

"Question 8 of 47"

The platform says:

> "I understand your technology landscape well. I have two remaining
> questions about governance before I can confidently recommend your
> transformation roadmap."

------------------------------------------------------------------------

# Outputs

The engine produces:

-   Updated Organizational Memory
-   Validated evidence
-   Revised confidence scores
-   Remaining knowledge gaps
-   Interview transcript
-   Follow-up recommendations

------------------------------------------------------------------------

# Transition to Part V

Part V defines how collected evidence is transformed into readiness
scores, dependency penalties, confidence adjustments, and the
Transformation Readiness Index (TRI).
