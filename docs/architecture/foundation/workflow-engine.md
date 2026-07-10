# Core -- Workflow Engine

**AI Consulting Operating System (ACOS)**

Version: 0.1

------------------------------------------------------------------------

# Purpose

The Workflow Engine orchestrates every consulting engagement. It
coordinates AI agents, validates dependencies, manages execution state,
and ensures that every stage produces traceable outputs backed by
Organizational Memory.

------------------------------------------------------------------------

# Responsibilities

-   Execute consulting stages
-   Validate prerequisites
-   Invoke appropriate agents
-   Stream progress to the UI
-   Persist outcomes
-   Publish domain events
-   Recover from failures

The Workflow Engine owns **execution**, not reasoning.

------------------------------------------------------------------------

# Workflow Philosophy

The user experiences one continuous engagement.

Internally, the engine executes a sequence of workflows with explicit
dependencies.

------------------------------------------------------------------------

# Canonical Consulting Flow

1.  Workspace Initialization
2.  Knowledge Ingestion
3.  Organizational Understanding
4.  Readiness Assessment
5.  Stakeholder Intelligence
6.  Opportunity Discovery
7.  Value Chain Mapping
8.  Use Case Generation
9.  Portfolio Optimization
10. Financial Modeling
11. Risk Assessment
12. Transformation Blueprint
13. Governance
14. Executive Reporting

Each stage enriches Organizational Memory before handing control to the
next.

------------------------------------------------------------------------

# Workflow State Machine

States:

-   Pending
-   Ready
-   Running
-   WaitingForUser
-   WaitingForApproval
-   Completed
-   Failed
-   Cancelled

Transitions are event-driven and fully auditable.

------------------------------------------------------------------------

# Stage Contract

Every stage defines:

-   Purpose
-   Entry conditions
-   Required memory
-   Invoked agents
-   Generated artifacts
-   Memory writes
-   Exit criteria
-   Published events

------------------------------------------------------------------------

# Agent Invocation

The Workflow Engine determines:

1.  Which agents are required.
2.  Execution order.
3.  Parallel execution opportunities.
4.  Retry policy.
5.  Validation rules.

Agents never invoke each other directly.

------------------------------------------------------------------------

# Dependency Management

Examples:

Readiness Assessment → Stakeholder Intelligence

Stakeholder Intelligence → Opportunity Discovery

Opportunity Discovery → Portfolio Optimization

Portfolio Optimization → Financial Modeling

Financial Modeling → Transformation Blueprint

Blueprint → Executive Reporting

------------------------------------------------------------------------

# Event Model

Representative events:

-   WorkflowStarted
-   StageStarted
-   AgentInvoked
-   AgentCompleted
-   MemoryUpdated
-   UserInputRequested
-   StageCompleted
-   WorkflowCompleted
-   WorkflowFailed

Events are immutable and replayable.

------------------------------------------------------------------------

# Failure Handling

If a stage fails:

1.  Persist partial progress.
2.  Record diagnostic information.
3.  Retry when appropriate.
4.  Request human clarification if required.
5.  Resume from the last successful checkpoint.

No completed stage should execute twice unnecessarily.

------------------------------------------------------------------------

# Progress Streaming

The engine emits incremental progress updates such as:

-   Reading documents...
-   Building organizational memory...
-   Discovering opportunities...
-   Calculating business value...
-   Preparing executive presentation...

This keeps users informed during long-running workflows.

------------------------------------------------------------------------

# Extensibility

New consulting capabilities should be added by registering:

-   Stage definition
-   Agent mapping
-   Entry conditions
-   Exit conditions
-   Events
-   UI metadata

No existing workflow should require modification to support a new stage.

------------------------------------------------------------------------

# Success Criteria

A workflow is considered successful when:

-   All prerequisites are satisfied.
-   Memory is updated consistently.
-   Outputs are traceable.
-   Required artifacts are generated.
-   Subsequent stages can execute without ambiguity.
