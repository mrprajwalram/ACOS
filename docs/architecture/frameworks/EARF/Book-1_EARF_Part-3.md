---
book: 1
owner: ACOS Architecture Team
part: 3
status: Draft
title: Enterprise AI Readiness Framework (EARF™)
version: 1.0-draft
---

# Book I --- Enterprise AI Readiness Framework (EARF™)

# Part III --- Discovery Methodology

## Purpose

This chapter defines how ACOS discovers organizational truth.
Traditional consulting starts with questionnaires. EARF™ starts with
evidence and only asks questions when the expected value of new
information is high.

------------------------------------------------------------------------

# The Discovery Philosophy

EARF™ follows four principles:

1.  **Infer before asking.**
2.  **Challenge before accepting.**
3.  **Connect before scoring.**
4.  **Continuously refine understanding.**

The objective is to reduce uncertainty while minimizing user effort.

------------------------------------------------------------------------

# Discovery Pipeline

``` text
Enterprise Documents
        │
        ▼
Document Intelligence
        │
        ▼
Entity Extraction
        │
        ▼
Relationship Extraction
        │
        ▼
Evidence Graph
        │
        ▼
Organizational Memory
        │
        ▼
Knowledge Gap Analysis
        │
        ▼
Adaptive Interview
        │
        ▼
Validated Organizational Model
```

------------------------------------------------------------------------

# Phase 1 --- Passive Discovery

Without asking the user a single question, ACOS attempts to understand:

-   Company strategy
-   Products and services
-   Departments
-   Leadership structure
-   Existing AI initiatives
-   Technology landscape
-   Data platforms
-   Business capabilities
-   Risks
-   KPIs

The user should immediately see what the system has already understood.

------------------------------------------------------------------------

# Phase 2 --- Evidence Graph Construction

Every extracted fact becomes an evidence node.

Example:

``` text
Annual Report
      │
      ├── Strategic Goal
      ├── Business Unit
      ├── Initiative
      └── KPI
```

Nodes are connected rather than stored independently.

This enables downstream causal reasoning.

------------------------------------------------------------------------

# Phase 3 --- Knowledge Gap Analysis

For every readiness dimension, ACOS asks:

-   What do we know?
-   How certain are we?
-   Which evidence supports it?
-   What is missing?
-   Will additional information materially change the recommendation?

Only unresolved gaps proceed to the interview engine.

------------------------------------------------------------------------

# Expected Information Gain

Questions are prioritized using Expected Information Gain (EIG).

Conceptually:

    Priority =
    Business Impact
    ×
    Current Uncertainty
    ×
    Downstream Dependency

High-impact, low-confidence areas are explored first.

Example:

Instead of asking 50 generic questions, ACOS may ask:

> "Your strategy document mentions customer service transformation, but
> I couldn't identify measurable success metrics. How will leadership
> evaluate success?"

One answer may unlock several readiness dimensions.

------------------------------------------------------------------------

# Phase 4 --- Adaptive Validation

New answers are never accepted blindly.

The platform:

1.  Compares them with existing evidence.
2.  Detects contradictions.
3.  Updates confidence.
4.  Revises affected readiness dimensions.
5.  Stores provenance.

This keeps Organizational Memory internally consistent.

------------------------------------------------------------------------

# Discovery Principles

-   Never ask what can be inferred.
-   Never infer what must be validated.
-   Never overwrite validated evidence without explanation.
-   Every question should reduce uncertainty.

------------------------------------------------------------------------

# Discovery Outputs

The Discovery Engine produces:

-   Organizational profile
-   Evidence graph
-   Capability graph
-   Knowledge gaps
-   Confidence map
-   Interview plan
-   Initial readiness hypotheses

These outputs become the inputs for the Adaptive Interview Engine in
Part IV.

------------------------------------------------------------------------

# Design Insight

EARF™ does not begin with an assessment.

It begins with understanding.

Assessment is simply the consequence of a sufficiently accurate
understanding of the organization.
