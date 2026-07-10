# 03 -- System Architecture

**AI Consulting Operating System (ACOS)**

Version: 0.1

------------------------------------------------------------------------

# Purpose

This document defines the logical architecture of ACOS. The platform is
designed as an AI-native consulting operating system composed of
independent services coordinated through a workflow engine and a shared
organizational memory.

------------------------------------------------------------------------

# Architectural Principles

-   Modular over monolithic
-   Stateless agents
-   Shared organizational memory
-   Event-driven orchestration
-   Explainability by design
-   Conversation-first UX
-   API-first architecture

------------------------------------------------------------------------

# High-Level Architecture

                        User
                          │
                 Consultant Interface
                          │
                 Workflow Orchestrator
                          │
     ┌─────────────────────────────────────┐
     │ Assessment Agent                    │
     │ Stakeholder Agent                   │
     │ Opportunity Agent                   │
     │ Value Chain Agent                   │
     │ Portfolio Agent                     │
     │ Finance Agent                       │
     │ Risk Agent                          │
     │ Blueprint Agent                     │
     │ Governance Agent                    │
     │ Reporting Agent                     │
     └─────────────────────────────────────┘
                          │
            Shared Organizational Memory
                          │
            Knowledge / RAG / LLM Providers
                          │
              Database & External Services

------------------------------------------------------------------------

# Core Components

## Consultant Interface

Responsibilities: - Conversational interface - Timeline visualization -
Report previews - Evidence explorer - Executive dashboard

## Workflow Orchestrator

Responsibilities: - Stage sequencing - Dependency validation - Agent
execution - Event publishing - Progress tracking - Retry & recovery

The orchestrator is the brain of execution.

## Shared Organizational Memory

Stores: - Organization profile - Documents - Goals - Stakeholders -
Processes - Insights - Recommendations - Evidence - Decisions - Reports

Memory is the single source of truth.

## Specialized Agents

Agents are responsible for reasoning only.

They: - Read memory - Perform analysis - Produce structured outputs -
Update memory

Agents never maintain private state.

------------------------------------------------------------------------

# Request Lifecycle

1.  User submits input.
2.  Workflow validates stage.
3.  Required memory is loaded.
4.  Relevant agents execute.
5.  Results are validated.
6.  Memory is updated.
7.  Events are emitted.
8.  UI streams progress.
9.  Reports and visualizations refresh.

------------------------------------------------------------------------

# Event Flow

Typical events:

-   WorkspaceCreated
-   DocumentsUploaded
-   MemoryUpdated
-   AssessmentCompleted
-   OpportunitiesGenerated
-   RoadmapCreated
-   ReportGenerated
-   PresentationExported

All downstream services react to events instead of polling.

------------------------------------------------------------------------

# Data Flow

Input Sources ↓ Document Processing ↓ Memory Enrichment ↓ Agent
Reasoning ↓ Recommendations ↓ Workflow Decisions ↓ Reports ↓ Executive
Outputs

------------------------------------------------------------------------

# Service Boundaries

Frontend - Chat - Dashboards - Visualizations

Backend - APIs - Workflow engine - Memory services - Authentication

AI Layer - Agents - Prompt execution - Tool orchestration

Data Layer - Relational database - Vector store - Object storage - Event
log

------------------------------------------------------------------------

# Non-Functional Requirements

Scalability - Independent agent scaling

Reliability - Workflow retries - Idempotent events

Security - Role-based access - Audit logging - Encryption

Observability - Agent metrics - Workflow traces - Event monitoring

------------------------------------------------------------------------

# Design Decisions

1.  Memory owns state.
2.  Agents own reasoning.
3.  Workflow owns orchestration.
4.  UI owns experience.
5.  Reports are generated from memory, never directly from
    conversations.

------------------------------------------------------------------------

# Future Evolution

The architecture should support: - Additional consulting domains - New
agent types - Multi-organization benchmarking - Marketplace
integrations - Human consultant collaboration - Autonomous long-running
engagements
