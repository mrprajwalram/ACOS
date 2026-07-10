# 04 -- Engineering Principles

**AI Consulting Operating System (ACOS)**

Version: 0.1

------------------------------------------------------------------------

# Purpose

This document defines the engineering principles that every developer
and AI coding agent must follow when contributing to ACOS. These
principles ensure consistency, maintainability, explainability, and
long-term scalability.

------------------------------------------------------------------------

# Engineering Values

1.  Product-first engineering
2.  Simplicity before sophistication
3.  Shared memory over duplicated state
4.  Explainability over black-box behavior
5.  Small composable services over large monoliths
6.  Strong contracts over implicit behavior

------------------------------------------------------------------------

# Architecture Rules

-   Agents are stateless.
-   Organizational Memory is the only system of record.
-   Workflow Orchestrator controls execution.
-   All communication occurs through typed APIs and events.
-   Business logic lives in services, not UI components.

------------------------------------------------------------------------

# Code Quality

Every feature must be: - Readable - Testable - Modular - Observable -
Documented

Target: - High cohesion - Low coupling

------------------------------------------------------------------------

# Folder Ownership

Frontend: - UI - Visualization - User interactions

Backend: - APIs - Workflow - Memory - Authentication

AI: - Prompts - Agent reasoning - Tool orchestration

Shared: - Types - Contracts - Utilities

------------------------------------------------------------------------

# AI Coding Agent Guidelines

Every AI-generated implementation should:

1.  Explain assumptions.
2.  Follow existing contracts.
3.  Avoid duplicate abstractions.
4.  Add documentation.
5.  Include tests where applicable.
6.  Prefer extension over modification.

------------------------------------------------------------------------

# API Design Principles

-   Version APIs.
-   Validate all inputs.
-   Return structured errors.
-   Keep endpoints resource-oriented.
-   Stream long-running operations.

------------------------------------------------------------------------

# Memory Principles

Never bypass Organizational Memory.

Every write must include: - source - confidence - timestamp - author -
evidence (where applicable)

------------------------------------------------------------------------

# Event Principles

Events represent facts.

Examples: - AssessmentCompleted - MemoryUpdated - OpportunityRanked -
ReportGenerated

Events should be immutable and idempotent.

------------------------------------------------------------------------

# Prompt Engineering

Prompt definitions are versioned artifacts.

Each prompt specifies: - Objective - Inputs - Constraints - Output
schema - Evaluation criteria

Prompts should not embed business logic that belongs in code.

------------------------------------------------------------------------

# Observability

Every major workflow should emit: - execution time - success/failure -
agent invoked - memory reads/writes - token usage - cost estimate

------------------------------------------------------------------------

# Security

-   Least privilege access
-   Encryption in transit and at rest
-   Audit logging
-   Secret management
-   PII protection

------------------------------------------------------------------------

# Testing Strategy

Levels: 1. Unit tests 2. Integration tests 3. Workflow tests 4. Agent
evaluation 5. End-to-end demo tests

------------------------------------------------------------------------

# Documentation Standard

Every feature must include: - Purpose - Architecture - Inputs -
Outputs - Dependencies - Acceptance criteria

------------------------------------------------------------------------

# Definition of Engineering Excellence

A feature is complete only when it is: - Correct - Observable -
Explainable - Tested - Documented - Integrated with workflow and
organizational memory.
