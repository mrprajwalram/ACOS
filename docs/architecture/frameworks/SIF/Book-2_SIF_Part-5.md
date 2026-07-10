---
book: 2
owner: ACOS Architecture Team
part: 5
status: Draft
title: Stakeholder Intelligence Framework (SIF™)
version: 1.0-draft
---

# Book II --- Stakeholder Intelligence Framework (SIF™)

# Part V --- Stakeholder Intelligence Graph

## Purpose

The Stakeholder Intelligence Graph (SIG) is the persistent
organizational model that captures people, coalitions, goals, influence,
trust, incentives and relationships. Unlike an org chart, the graph
explains how decisions are actually made.

------------------------------------------------------------------------

# Design Philosophy

People make decisions through relationships.

Relationships create influence.

Influence determines transformation success.

Therefore, ACOS models relationships---not just stakeholders.

------------------------------------------------------------------------

# Graph Layers

## Layer 1 --- People

Executives, managers, contributors, partners.

## Layer 2 --- Coalitions

Formal and informal groups: - Executive Committee - Digital Office -
Innovation Champions - Compliance Coalition - Operations Leaders

## Layer 3 --- Objectives

Business goals, KPIs, departmental targets.

## Layer 4 --- Influence

Who persuades whom and under which contexts.

## Layer 5 --- Trust

Strength and quality of working relationships.

## Layer 6 --- Beliefs

Links into the Enterprise Belief Graph from EARF™.

------------------------------------------------------------------------

# Node Types

-   Stakeholder
-   Team
-   Department
-   Coalition
-   Goal
-   Initiative
-   Decision
-   Risk
-   Recommendation

Every node is versioned and evidence-backed.

------------------------------------------------------------------------

# Edge Types

Relationships include:

-   REPORTS_TO
-   INFLUENCES
-   TRUSTS
-   COLLABORATES_WITH
-   APPROVES
-   BLOCKS
-   SPONSORS
-   DEPENDS_ON
-   OWNS
-   SUPPORTS

Each edge stores: - weight - confidence - evidence - last validated

------------------------------------------------------------------------

# Intelligence Queries

The graph should answer questions such as:

-   Who is the strongest executive sponsor?
-   Which coalition has the highest influence?
-   Which stakeholder blocks multiple initiatives?
-   Which departments are misaligned?
-   Which relationships require intervention?
-   What is the shortest influence path to executive approval?

------------------------------------------------------------------------

# Coalition Intelligence

Coalitions are first-class entities.

For each coalition capture: - members - objectives - influence score -
alignment score - readiness - current initiatives - internal conflicts

Transformation plans target coalitions, not only individuals.

------------------------------------------------------------------------

# Cross-Framework Integration

The SIG connects to:

-   EARF™ Belief Graph
-   Opportunity Graph
-   Value Chain Graph
-   Portfolio Graph
-   Risk Graph

Every framework enriches the same organizational knowledge model.

------------------------------------------------------------------------

# Explainability

Every recommendation supports drill-down:

Recommendation ↓ Affected Stakeholders ↓ Coalitions ↓ Beliefs ↓ Evidence
↓ Source Documents

------------------------------------------------------------------------

# Acceptance Criteria

-   Every stakeholder has graph relationships.
-   Coalitions are automatically inferred where possible.
-   All relationships are evidence-backed.
-   Queries execute over graph data rather than static tables.
-   Downstream frameworks consume the SIG directly.

------------------------------------------------------------------------

# Transition to Part VI

Part VI defines the Stakeholder Alignment Engine, which measures
organizational alignment, predicts resistance, and recommends engagement
strategies using the Stakeholder Intelligence Graph.
