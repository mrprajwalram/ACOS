---
book: 1
owner: ACOS Architecture Team
part: 5
status: Draft
title: Enterprise AI Readiness Framework (EARF™)
version: 1.0-draft
---

# Book I --- Enterprise AI Readiness Framework (EARF™)

# Part V --- Readiness Scoring & Confidence Engine

## Purpose

This chapter defines how ACOS converts organizational evidence into an
explainable readiness assessment. EARF™ does **not** calculate a simple
maturity score. It produces a transparent diagnosis that explains *why*
an organization is at its current level and what actions will most
improve its readiness.

------------------------------------------------------------------------

# Design Principles

-   Evidence before scoring
-   Confidence accompanies every score
-   Bottlenecks matter more than averages
-   Contradictions reduce certainty
-   Every score must be explainable

------------------------------------------------------------------------

# Scoring Pipeline

``` text
Organizational Memory
        │
        ▼
Evidence Retrieval
        │
        ▼
Evidence Validation
        │
        ▼
Dimension Scoring
        │
        ▼
Dependency Analysis
        │
        ▼
Confidence Adjustment
        │
        ▼
Transformation Readiness Index (TRI)
        │
        ▼
Executive Insights
```

------------------------------------------------------------------------

# Evidence Hierarchy

Evidence is weighted by reliability.

  Level   Source                         Example
  ------- ------------------------------ ------------------------------
  A       Verified enterprise evidence   Policies, architecture docs
  B       Executive validation           CEO/CTO interview
  C       Department interviews          Functional leaders
  D       Operational observations       Team discussions
  E       Assumptions                    Inferred with low confidence

Higher-quality evidence contributes more strongly to readiness
calculations.

------------------------------------------------------------------------

# Dimension Scoring

Each readiness dimension stores:

-   Raw score (0--5)
-   Confidence (0--100%)
-   Evidence count
-   Contradictions
-   Trend
-   Recommended actions

No dimension score is accepted without supporting evidence.

------------------------------------------------------------------------

# Dependency Penalty

Dimensions influence one another.

Example:

``` text
Weak Governance
        ↓
Reduced Data Trust
        ↓
Lower AI Adoption
        ↓
Reduced Business Value
```

Rather than averaging scores, EARF applies dependency penalties to
reflect systemic constraints.

------------------------------------------------------------------------

# Transformation Readiness Index (TRI)

TRI summarizes enterprise readiness while preserving diagnostic detail.

Conceptually:

``` text
TRI =
Capability Strength
− Dependency Penalties
× Confidence Adjustment
```

TRI is **not** intended to replace dimension scores; it provides an
executive-level indicator.

------------------------------------------------------------------------

# Confidence Engine

Confidence increases when:

-   Multiple evidence sources agree.
-   Evidence is recent.
-   Evidence comes from authoritative sources.
-   Users validate inferred knowledge.

Confidence decreases when:

-   Evidence conflicts.
-   Information is outdated.
-   Critical gaps remain.
-   Assumptions dominate.

------------------------------------------------------------------------

# Executive Insights

Every assessment produces:

-   Top strengths
-   Critical bottlenecks
-   Highest-risk capability gaps
-   Recommended next investments
-   Estimated impact of addressing each gap

Instead of saying:

> Data Readiness = 2.6

ACOS explains:

> Data readiness is constrained primarily by weak governance and
> fragmented ownership. Improving governance is expected to increase
> overall transformation readiness more than investing in additional
> data infrastructure.

------------------------------------------------------------------------

# Visualization Suite

Generate:

-   Radar chart
-   Capability heatmap
-   Dependency graph
-   Confidence heatmap
-   TRI scorecard
-   Bottleneck ranking
-   Readiness trend timeline

------------------------------------------------------------------------

# Memory Updates

Persist:

-   Dimension scores
-   Confidence scores
-   TRI
-   Evidence links
-   Dependency analysis
-   Executive observations

------------------------------------------------------------------------

# Acceptance Criteria

-   Every score links to evidence.
-   Every recommendation explains its rationale.
-   TRI is reproducible.
-   Confidence is visible.
-   Bottlenecks are surfaced before averages.
-   Results are stored in Organizational Memory.

------------------------------------------------------------------------

# Transition to Part VI

Part VI defines how readiness results become persistent Organizational
Memory that every downstream framework---Stakeholder Intelligence,
Opportunity Discovery, Value Intelligence, Portfolio Optimization, and
Governance---builds upon.
