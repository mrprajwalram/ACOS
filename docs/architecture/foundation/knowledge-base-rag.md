# Core -- Knowledge Base & RAG

**AI Consulting Operating System (ACOS)**

Version: 0.1

------------------------------------------------------------------------

# Purpose

The Knowledge Base and Retrieval-Augmented Generation (RAG) layer
provides every agent with accurate, contextual, and traceable
information. Rather than relying only on an LLM's internal knowledge,
ACOS grounds every recommendation in organizational data, uploaded
documents, trusted reference material, and Organizational Memory.

------------------------------------------------------------------------

# Design Goals

-   Ground every recommendation in evidence
-   Reduce hallucinations
-   Enable organization-specific reasoning
-   Preserve traceability
-   Support long-running consulting engagements

------------------------------------------------------------------------

# Knowledge Sources

## Internal Knowledge

-   Organizational Memory
-   Uploaded documents
-   Workshop notes
-   Stakeholder interviews
-   Previous recommendations
-   Roadmaps
-   Governance artifacts

## External Knowledge

-   Industry benchmarks
-   Consulting frameworks
-   Regulatory guidance
-   Public research
-   Best practices
-   Market trends

External knowledge supplements---not overrides---organizational
evidence.

------------------------------------------------------------------------

# Retrieval Strategy

The retrieval pipeline executes in the following order:

1.  Explicit memory relationships
2.  Structured entities
3.  Semantic vector search
4.  Keyword search
5.  External knowledge retrieval

Higher-confidence organizational knowledge always takes precedence.

------------------------------------------------------------------------

# Retrieval Pipeline

User Request ↓ Intent Detection ↓ Context Resolution ↓ Memory Retrieval
↓ Document Retrieval ↓ External Knowledge Retrieval ↓ Context Assembly ↓
LLM Reasoning

------------------------------------------------------------------------

# Context Assembly

Every agent receives a structured context package containing:

-   Workflow stage
-   Organizational profile
-   Relevant entities
-   Supporting evidence
-   Retrieved documents
-   External references
-   Confidence metadata

Only relevant context should be injected.

------------------------------------------------------------------------

# Chunking Strategy

Documents should be divided by semantic boundaries rather than fixed
token sizes.

Preferred units:

-   Executive summaries
-   Business capabilities
-   Department sections
-   Process descriptions
-   Financial tables
-   Strategy statements

------------------------------------------------------------------------

# Citation Model

Every generated recommendation should reference:

-   Memory IDs
-   Source documents
-   Stakeholder interviews
-   Supporting evidence

This enables users to inspect the origin of any conclusion.

------------------------------------------------------------------------

# Freshness

Knowledge should track:

-   Publication date
-   Last verification
-   Organization update date
-   Confidence decay

Older knowledge should be weighted appropriately.

------------------------------------------------------------------------

# Evaluation Metrics

Measure:

-   Retrieval precision
-   Retrieval recall
-   Citation accuracy
-   Evidence coverage
-   Hallucination rate
-   User trust

------------------------------------------------------------------------

# Anti-Patterns

Avoid:

-   Sending entire documents to the LLM
-   Ignoring organizational memory
-   Using stale information without warning
-   Recommendations without citations

------------------------------------------------------------------------

# Future Evolution

The Knowledge Base should evolve into a hybrid system combining:

-   Knowledge graph
-   Vector database
-   Relational database
-   Enterprise search
-   Live organizational memory

Together these create a continuously evolving consulting knowledge
platform.
