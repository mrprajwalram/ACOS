# Core -- Event System

**AI Consulting Operating System (ACOS)**

Version: 0.1

------------------------------------------------------------------------

# Purpose

The Event System enables loose coupling between services, workflows,
agents, and the user interface. Rather than invoking components
directly, ACOS communicates through immutable domain events that
describe business facts.

------------------------------------------------------------------------

# Design Principles

-   Events represent facts, not commands.
-   Events are immutable.
-   Events are replayable.
-   Producers do not know consumers.
-   Every event is traceable.

------------------------------------------------------------------------

# Event Categories

## Workspace

-   WorkspaceCreated
-   WorkspaceArchived

## Knowledge

-   DocumentsUploaded
-   DocumentsProcessed
-   MemoryUpdated
-   EvidenceLinked

## Workflow

-   WorkflowStarted
-   StageStarted
-   StageCompleted
-   WorkflowCompleted
-   WorkflowFailed

## Agent

-   AgentInvoked
-   AgentCompleted
-   AgentFailed

## User

-   UserInputRequested
-   UserApprovedRecommendation
-   UserRejectedRecommendation

## Reporting

-   ReportGenerated
-   PresentationGenerated
-   ExportCompleted

------------------------------------------------------------------------

# Event Schema

Every event contains:

-   eventId
-   eventType
-   aggregateId
-   workflowId
-   stageId
-   timestamp
-   producer
-   payload
-   correlationId
-   causationId
-   metadata

------------------------------------------------------------------------

# Event Lifecycle

1.  Business action occurs.
2.  Domain event created.
3.  Event persisted.
4.  Event published.
5.  Subscribers react.
6.  Read models update.
7.  UI receives progress.

------------------------------------------------------------------------

# Event Bus Responsibilities

-   Publish events
-   Subscribe handlers
-   Retry delivery
-   Dead-letter failed events
-   Preserve ordering where required
-   Support replay

------------------------------------------------------------------------

# Consumer Examples

Memory Service - listens to AgentCompleted - updates Organizational
Memory

Reporting Service - listens to WorkflowCompleted - generates reports

UI - listens to StageStarted - streams progress

Audit Service - listens to every event - records execution history

------------------------------------------------------------------------

# Reliability

Support:

-   At-least-once delivery
-   Idempotent consumers
-   Correlation tracking
-   Replay
-   Monitoring

------------------------------------------------------------------------

# Observability

Capture:

-   publish latency
-   consumer latency
-   failed deliveries
-   retry count
-   event throughput

------------------------------------------------------------------------

# Anti-Patterns

Avoid:

-   synchronous service chaining
-   mutable events
-   business logic in consumers
-   hidden side effects

------------------------------------------------------------------------

# Success Criteria

The Event System should allow new services, agents, and modules to
integrate without modifying existing producers, enabling scalable and
extensible platform evolution.
