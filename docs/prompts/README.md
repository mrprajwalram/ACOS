# Prompts

**ACOS Prompt Library**

---

## Purpose

This directory is the canonical prompt library for ACOS. It contains the production prompt templates, system prompts, few-shot example sets, and prompt chain definitions used by ACOS agents across all framework execution contexts.

## Scope

Prompt documents include: system prompt definitions for each ACOS agent role, task-specific prompt templates for each framework, few-shot example libraries, chain-of-thought templates, and prompt versioning records.

## Contents

Prompts will be organized by framework and agent role as they are developed. Contributions should follow the ACOS prompt engineering standards defined in:

- [Prompt Engineering Architecture](../architecture/foundation/prompt-engineering.md)

Proposed organization:

```
prompts/
├── system/          # Base system prompts for ACOS agent personas
├── EARF/            # EARF™ framework task prompts
├── SIF/             # SIF™ framework task prompts
├── SODF/            # SODF™ framework task prompts
├── EVIF/            # EVIF™ framework task prompts
├── APOF/            # APOF™ framework task prompts
├── FIBF/            # FIBF™ framework task prompts
├── ERGF/            # ERGF™ framework task prompts
├── ESF/             # ESF™ framework task prompts
├── ERBIF/           # ERBIF™ framework task prompts
└── ATBG/            # ATBG™ framework task prompts
```

## Navigation

- **Parent:** [Documentation Root](../README.md)
- **Prompt Architecture:** [architecture/foundation/prompt-engineering.md](../architecture/foundation/prompt-engineering.md)
- **AI:** [ai/](../ai/README.md)

## Related Documents

- [Prompt Engineering](../architecture/foundation/prompt-engineering.md)
- [Agent Framework](../architecture/foundation/agent-framework.md)
- [Reasoning Framework](../architecture/foundation/reasoning-framework.md)
