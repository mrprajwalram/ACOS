# Core -- Prompt Engineering

**AI Consulting Operating System (ACOS)**

Version: 0.1

------------------------------------------------------------------------

# Purpose

Prompt Engineering defines how every AI agent communicates with the
underlying LLM. Prompts are treated as versioned software assets, not
embedded strings.

------------------------------------------------------------------------

# Design Principles

-   Deterministic structure
-   Explicit objectives
-   Structured outputs
-   Minimal ambiguity
-   Reusable templates
-   Version control

------------------------------------------------------------------------

# Prompt Architecture

Every prompt contains:

1.  System Role
2.  Business Objective
3.  Workflow Context
4.  Organizational Context
5.  Relevant Memory
6.  Constraints
7.  Required Reasoning Steps
8.  Output Schema
9.  Validation Checklist

------------------------------------------------------------------------

# Prompt Layers

## Global System Prompt

Defines platform identity.

Example responsibilities: - Behave like an enterprise AI consultant. -
Ground responses in evidence. - Never fabricate organizational facts. -
Explain recommendations.

## Agent Prompt

Defines the domain expertise of each agent.

Example: - Assessment Agent - Finance Agent - Governance Agent

## Task Prompt

Contains workflow-specific instructions.

## User Context

Conversation, uploaded documents, approvals and clarifications.

------------------------------------------------------------------------

# Output Contract

Every prompt should produce structured JSON (or equivalent typed schema)
containing:

-   summary
-   findings
-   recommendations
-   evidence
-   assumptions
-   confidence
-   risks
-   next_actions

Free-form text should be reserved for user-facing explanations.

------------------------------------------------------------------------

# Prompt Versioning

Every prompt includes:

-   Prompt ID
-   Version
-   Owner
-   Change Log
-   Supported Agents
-   Expected Schema

Older prompt versions remain reproducible for audit purposes.

------------------------------------------------------------------------

# Guardrails

Prompts must:

-   Distinguish facts from assumptions.
-   Request clarification when evidence is insufficient.
-   Avoid unsupported recommendations.
-   Respect workflow stage boundaries.
-   Never overwrite validated memory without justification.

------------------------------------------------------------------------

# Evaluation Rubric

Evaluate prompts on:

-   Accuracy
-   Consistency
-   Explainability
-   Schema compliance
-   Hallucination rate
-   Token efficiency

------------------------------------------------------------------------

# Testing

Every prompt should have:

-   Happy path examples
-   Edge cases
-   Missing information cases
-   Contradictory evidence cases
-   Regression tests

------------------------------------------------------------------------

# Prompt Library

Organize prompts by:

-   Shared templates
-   Agent prompts
-   Workflow prompts
-   Report prompts
-   Evaluation prompts

Prompts should be reusable and composable.

------------------------------------------------------------------------

# Future Evolution

Introduce automatic prompt evaluation, A/B testing, prompt analytics,
and model-specific optimization while preserving a stable contract for
every agent.
