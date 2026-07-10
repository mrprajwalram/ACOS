# AIDEA Developer Handoff Pack

This pack converts the AIDEA concept, platform architecture, and agent architecture into developer-ready working documents.

## How to use this pack

1. Start with `01_BRD.md` to understand the business intent.
2. Read `02_PRD.md` to understand MVP scope and product behavior.
3. Use `03_AGENT_SPEC.md` to implement runtime AIDEA agents with explicit contracts.
4. Use `04_DATA_MODEL.md` for database schema design.
5. Use `05_API_CONTRACTS.md` for service/API implementation.
6. Use `06_MVP_SPRINT_PLAN.md` for phased delivery.
7. Use `07_TECHNICAL_BUILD_GUIDE.md` for implementation standards, stack assumptions, repo structure and engineering rules.

## Build philosophy

AIDEA should be built as a modular consulting platform for AI-native transformation, not as a generic chatbot. The MVP should first prove assessment, scoring, expert review and executive reporting. Advanced modules such as simulator, blueprint generator and portfolio recommendation should be layered after the scoring and reporting core is reliable.

## MVP 1 recommendation

Build the Assessment-to-Report MVP first:

- Client and engagement workspace
- Product 4.0 Maturity Index
- Self-assessment survey engine
- 2x2 framework library
- Expert review workspace
- Executive dashboard and report generator
- Admin, RBAC, tenant isolation and audit trail

## Key artifacts from previous work

- AIDEA platform HTML
- AIDEA architecture diagram
- AIDEA agent architecture HTML
- Existing `architecture.md`

This pack should be considered the next layer of developer handoff detail.
