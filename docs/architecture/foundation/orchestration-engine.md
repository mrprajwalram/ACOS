# Core -- Orchestration Engine

**AI Consulting Operating System (ACOS)**

Version: 0.1

------------------------------------------------------------------------

# Purpose

The Orchestration Engine is responsible for coordinating all platform
activities. Unlike the Workflow Engine, which defines *what* stages
execute, the Orchestration Engine decides *when*, *how*, and *under what
conditions* those stages and agents execute.

------------------------------------------------------------------------

# Responsibilities

-   Resolve execution plans
-   Schedule agent execution
-   Manage parallelism
-   Coordinate dependencies
-   Handle retries
-   Manage long-running jobs
-   Stream execution status
-   Route events between services

------------------------------------------------------------------------

# Architectural Role

    User Request
          │
    Workflow Engine
          │
    Orchestration Engine
          │
    ────────────────────────────────
    Task Planner
    Execution Scheduler
    Dependency Resolver
    Agent Router
    Event Bus
    Retry Manager
    Progress Streamer
    ────────────────────────────────
          │
    Specialized Agents

------------------------------------------------------------------------

# Execution Model

Every workflow is decomposed into executable tasks.

Example:

Discovery Stage

1.  Parse uploaded documents
2.  Extract entities
3.  Update organizational memory
4.  Run readiness assessment
5.  Publish completion events

Tasks may execute sequentially or in parallel.

------------------------------------------------------------------------

# Planning Pipeline

1.  Validate request
2.  Resolve workflow stage
3.  Build execution graph
4.  Detect parallel opportunities
5.  Allocate agents
6.  Execute tasks
7.  Validate outputs
8.  Persist state
9.  Signal completion

------------------------------------------------------------------------

# Dependency Resolution

Task execution follows explicit dependencies.

Example:

Documents Uploaded ↓ Entity Extraction ↓ Memory Enrichment ↓ Assessment
Agent ↓ Opportunity Agent

Circular dependencies are prohibited.

------------------------------------------------------------------------

# Parallel Execution

Independent tasks should execute concurrently.

Examples:

-   Stakeholder sentiment analysis
-   Industry benchmark retrieval
-   Document classification
-   Process extraction

Parallelism reduces engagement time while maintaining deterministic
outputs.

------------------------------------------------------------------------

# Retry Strategy

Failures are classified as:

-   Transient
-   Validation
-   Dependency
-   External service
-   User input

Retry policies differ by failure type.

------------------------------------------------------------------------

# Human Interaction Points

Execution pauses when:

-   Required information is missing
-   Confidence falls below threshold
-   User approval is required
-   Strategic ambiguity cannot be resolved

The orchestrator resumes automatically once conditions are satisfied.

------------------------------------------------------------------------

# Event Routing

Core events include:

-   TaskQueued
-   TaskStarted
-   TaskCompleted
-   TaskFailed
-   AgentRequested
-   AgentFinished
-   UserActionRequired
-   WorkflowResumed

------------------------------------------------------------------------

# Observability

Track:

-   Workflow duration
-   Stage duration
-   Agent latency
-   Token consumption
-   Cost per workflow
-   Success rate
-   Retry count

------------------------------------------------------------------------

# Extensibility

To add a new capability:

1.  Register task definition
2.  Define dependencies
3.  Register agent mapping
4.  Subscribe to events
5.  Expose workflow metadata

No orchestration code should require modification for standard
extensions.

------------------------------------------------------------------------

# Design Principle

The Workflow Engine defines the consulting methodology.

The Orchestration Engine operationalizes that methodology through
reliable, observable, and scalable execution.
