# Core -- Reasoning Framework

**AI Consulting Operating System (ACOS)**

Version: 0.1

------------------------------------------------------------------------

# Purpose

The Reasoning Framework defines the thinking process every AI agent
follows before producing recommendations. It ensures consistency,
explainability, and consultant-grade decision making across the
platform.

------------------------------------------------------------------------

# Guiding Philosophy

Reasoning is a structured process, not a single LLM prompt.

Every recommendation must be derived from organizational evidence,
strategic context, and explicit trade-off analysis.

------------------------------------------------------------------------

# Universal Reasoning Loop

1.  Observe
2.  Understand
3.  Retrieve Context
4.  Gather Evidence
5.  Identify Knowledge Gaps
6.  Form Hypotheses
7.  Evaluate Alternatives
8.  Quantify Trade-offs
9.  Recommend
10. Explain
11. Persist Knowledge
12. Hand Off

------------------------------------------------------------------------

# Step Details

## Observe

Capture the user's request, workflow stage, and current organizational
context.

## Understand

Clarify business objectives, constraints, stakeholders, and success
criteria.

## Retrieve Context

Load only the relevant memory objects needed for this decision.

## Gather Evidence

Collect supporting documents, stakeholder insights, metrics, and
historical decisions.

## Identify Knowledge Gaps

Detect missing information and determine whether execution can continue
or user clarification is required.

## Form Hypotheses

Generate multiple plausible approaches instead of jumping to one
solution.

## Evaluate Alternatives

Compare options using: - Strategic alignment - Business value -
Feasibility - Risk - Cost - Time to value

## Quantify Trade-offs

Explain why one option is preferred over another.

## Recommend

Produce a structured recommendation with assumptions and confidence.

## Explain

Link every recommendation to evidence and reasoning.

## Persist Knowledge

Write insights, evidence, assumptions, and confidence back to
Organizational Memory.

## Hand Off

Publish outputs for downstream workflow stages.

------------------------------------------------------------------------

# Reasoning Inputs

-   Organizational profile
-   Strategic goals
-   Stakeholder feedback
-   Process maps
-   Prior recommendations
-   Financial assumptions
-   Industry benchmarks

------------------------------------------------------------------------

# Required Outputs

Every reasoning cycle returns:

-   Findings
-   Recommendations
-   Alternatives considered
-   Supporting evidence
-   Confidence score
-   Risks
-   Assumptions
-   Suggested next actions

------------------------------------------------------------------------

# Confidence Model

Confidence should consider:

-   Evidence quality
-   Source credibility
-   Data freshness
-   Agreement across sources
-   User validation

Never present uncertain conclusions as facts.

------------------------------------------------------------------------

# Explainability Standard

Every recommendation must answer:

-   Why?
-   Based on what evidence?
-   Which goals does it support?
-   Which stakeholders are affected?
-   What assumptions were made?
-   What are the primary risks?

------------------------------------------------------------------------

# Escalation Rules

Pause and request user input when:

-   Critical evidence is missing.
-   Confidence falls below threshold.
-   Strategic objectives conflict.
-   Multiple options are equally viable.

------------------------------------------------------------------------

# Anti-Patterns

Avoid: - Single-option reasoning - Unsupported recommendations - Hidden
assumptions - Ignoring contradictory evidence - Overconfidence

------------------------------------------------------------------------

# Success Criteria

A reasoning cycle is complete only when the recommendation is
evidence-backed, explainable, traceable, actionable, and stored for
future reuse.
