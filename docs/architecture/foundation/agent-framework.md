# Core -- Agent Framework

**AI Consulting Operating System (ACOS)**

Version: 0.1

------------------------------------------------------------------------

# Purpose

The Agent Framework defines how every AI agent behaves, communicates,
reasons, and collaborates. It establishes a common execution contract so
specialized agents remain interchangeable, predictable, and easy to
extend.

------------------------------------------------------------------------

# Core Philosophy

Agents own reasoning.

Organizational Memory owns knowledge.

Workflow Engine owns execution.

No agent owns application state.

------------------------------------------------------------------------

# Agent Lifecycle

Every agent follows the same lifecycle:

1.  Receive execution context
2.  Load relevant organizational memory
3.  Validate required inputs
4.  Reason using consulting framework
5.  Produce structured outputs
6.  Attach evidence & confidence
7.  Persist knowledge
8.  Publish completion event
9.  Return control to Workflow Engine

------------------------------------------------------------------------

# Standard Agent Contract

Every agent exposes:

-   Agent ID
-   Name
-   Domain
-   Version
-   Purpose
-   Inputs
-   Outputs
-   Required Memory
-   Produced Memory
-   Tools
-   Prompt
-   Evaluation Rules

------------------------------------------------------------------------

# Consulting Reasoning Framework

Every agent must execute the following reasoning loop:

Observe

↓

Understand

↓

Gather Evidence

↓

Identify Knowledge Gaps

↓

Generate Hypotheses

↓

Evaluate Alternatives

↓

Recommend

↓

Explain

↓

Persist Knowledge

↓

Hand Off

------------------------------------------------------------------------

# Input Contract

Each execution receives:

-   Workflow context
-   Stage metadata
-   Organizational profile
-   Relevant memory objects
-   User inputs
-   Execution constraints

------------------------------------------------------------------------

# Output Contract

Every agent returns:

-   Findings
-   Recommendations
-   Confidence score
-   Supporting evidence
-   Assumptions
-   Risks
-   Next actions
-   Memory updates
-   Events to publish

No free-form output should bypass this schema.

------------------------------------------------------------------------

# Memory Interaction

Read: - Organization - Stakeholders - Goals - Processes - Evidence -
Prior recommendations

Write: - Insights - Decisions - Opportunities - Risks - Business cases -
Reports

------------------------------------------------------------------------

# Tool Interface

Agents may invoke:

-   Document parser
-   Search / RAG
-   Calculator
-   Diagram generator
-   Financial model
-   Report generator
-   Presentation generator

Tools are deterministic; reasoning remains with the agent.

------------------------------------------------------------------------

# Prompt Architecture

Each prompt contains:

-   Role
-   Objective
-   Context
-   Constraints
-   Required reasoning steps
-   Output schema
-   Evaluation checklist

Prompt templates are versioned separately.

------------------------------------------------------------------------

# Collaboration Model

Agents never call each other directly.

All collaboration occurs through:

Workflow Engine + Organizational Memory + Domain Events

This prevents circular dependencies.

------------------------------------------------------------------------

# Evaluation

Each agent is measured on:

-   Accuracy
-   Explainability
-   Traceability
-   Memory quality
-   Consistency
-   Completion rate

------------------------------------------------------------------------

# Failure Strategy

When an agent cannot proceed:

1.  Explain missing information.
2.  Request clarification.
3.  Persist partial findings.
4.  Avoid speculative conclusions.
5.  Resume after new evidence is available.

------------------------------------------------------------------------

# Extensibility

Adding a new agent requires only:

-   Agent definition
-   Prompt package
-   Tool configuration
-   Memory contract
-   Workflow registration

No existing agents should require modification.

------------------------------------------------------------------------

# Initial Agent Catalog

-   Assessment Agent
-   Stakeholder Agent
-   Opportunity Agent
-   Value Chain Agent
-   Use Case Agent
-   Portfolio Agent
-   Finance Agent
-   Risk Agent
-   Simulation Agent
-   Blueprint Agent
-   Governance Agent
-   Reporting Agent

All inherit this framework.
