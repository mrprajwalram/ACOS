---
book: 3
owner: ACOS Architecture Team
part: 7
status: Draft
title: Strategic Opportunity Discovery Framework (SODF™)
version: 1.0-draft
---

# Book III --- Strategic Opportunity Discovery Framework (SODF™)

# Part VII --- Engineering Implementation Blueprint

## Purpose

This chapter converts SODF™ into an implementation-ready architecture.
It defines runtime services, APIs, events, persistence, orchestration
and integration with the Enterprise Intelligence Graph.

------------------------------------------------------------------------

# Runtime Architecture

``` text
Client UI
    │
API Gateway
    │
Workflow Engine
    │
Reasoning Planner
    │
Opportunity Agent
    │
Tool Orchestrator
 ┌────┼─────────────┐
 │    │             │
RAG  Graph      Knowledge
Svc  Analytics  Mutation Engine
 │    │             │
 └────┴─────────────┘
        │
Enterprise Intelligence Graph
        │
Executive Decision Engine
        │
Portfolio Builder
```

------------------------------------------------------------------------

# Core Services

## Opportunity Agent

-   Detect business tensions
-   Generate hypotheses
-   Validate opportunities
-   Produce executive narratives

## Opportunity Reasoning Engine

-   Compare alternative strategies
-   Evaluate dependencies
-   Calculate confidence
-   Generate explainable rankings

## Knowledge Mutation Engine

-   Validate candidate opportunities
-   Version graph updates
-   Publish events
-   Maintain provenance

------------------------------------------------------------------------

# API Contracts

### POST /api/v1/sodf/discover

Starts opportunity discovery.

Returns: - discoveryId - opportunitiesFound - confidence

### POST /api/v1/sodf/validate

Validates an opportunity hypothesis.

### GET /api/v1/sodf/opportunities

Returns: - opportunity graph - themes - rankings - trade-offs -
portfolio suggestions

------------------------------------------------------------------------

# Domain Events

Published:

-   OpportunityDiscovered
-   BusinessTensionDetected
-   HypothesisGenerated
-   OpportunityValidated
-   OpportunityRejected
-   PortfolioUpdated
-   ExecutiveRecommendationGenerated

------------------------------------------------------------------------

# Persistence Model

Entities:

-   Opportunity
-   BusinessTension
-   Hypothesis
-   OpportunityCluster
-   StrategicTheme
-   DecisionRecord
-   PortfolioAssignment

All entities are versioned and linked to evidence.

------------------------------------------------------------------------

# Observability

Capture:

-   discovery latency
-   hypotheses created
-   validation success rate
-   opportunity confidence
-   portfolio coverage
-   reasoning cost
-   graph mutation rate

------------------------------------------------------------------------

# Security

-   Workspace isolation
-   Role-based access
-   Immutable audit trail
-   Sensitive opportunity masking
-   Full provenance tracking

------------------------------------------------------------------------

# Acceptance Criteria

-   Every opportunity traces to evidence.
-   Every hypothesis is versioned.
-   APIs are idempotent.
-   Graph mutations pass validation.
-   Portfolio consumers receive consistent outputs.

------------------------------------------------------------------------

# Transition to Part VIII

Part VIII concludes SODF™ with executive experience, simulations,
governance, testing and its integration with Enterprise Value
Intelligence Framework (EVIF™).
