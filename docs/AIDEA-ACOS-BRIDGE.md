# AIDEA ↔ ACOS Framework Bridge

**Authoritative cross-reference between AIDEA platform modules and ACOS consulting frameworks**

---

## Purpose

This document is the canonical bridge between the ACOS intellectual framework layer and the AIDEA product implementation layer. Every AIDEA module traces back to one or more ACOS frameworks; every ACOS framework traces forward to its AIDEA implementation scope.

Use this document to:
- Understand which ACOS framework governs each AIDEA module
- Identify which framework areas are implemented, partially implemented, or pending
- Make informed decisions about AIDEA module scope expansion

---

## Section 1: AIDEA Modules → ACOS Frameworks

### Module 1: Client & Engagement Workspace
**ACOS Framework:** [SIF™ — Stakeholder Intelligence Framework](architecture/frameworks/SIF/README.md)  
**Current implementation scope:** Engagement entity management (create, update, status), Stakeholder entity (name, email, persona, influence level, assessment status).  
**Unimplemented SIF™ scope:** Influence mapping, power dynamics analysis, resistance management, executive sponsorship frameworks, communication architecture design. These are planned for MVP 2+.

---

### Module 2: Product 4.0 Maturity Index Engine
**ACOS Framework:** [EARF™ — Enterprise AI Readiness Framework](architecture/frameworks/EARF/README.md)  
**Current implementation scope:** 9-dimension weighted scoring model, 4-band maturity classification (Product 1.0 → Product 4.0), dimension score normalization, confidence scoring, benchmark comparison.

**Product 4.0 Maturity Dimensions:**

| Dimension | Weight |
|-----------|--------|
| AI adoption maturity | 18% |
| Engineering productivity maturity | 14% |
| Intelligent operations maturity | 14% |
| Platformization readiness | 12% |
| Commercial model evolution | 12% |
| Business model resilience | 10% |
| Data and knowledge readiness | 8% |
| Security and governance maturity | 6% |
| Operating model maturity | 6% |

**Maturity Bands:**

| Band | Score Range | Description |
|------|-------------|-------------|
| Product 1.0 | 0–25 | Traditional, manual-heavy, fragmented |
| Product 2.0 | 26–50 | Digitally enabled but not AI-native |
| Product 3.0 | 51–75 | Cloud/SaaS/agile mature with selective AI adoption |
| Product 4.0 | 76–100 | AI-native, agentic, platformized and intelligently operated |

**Scoring formula:**
```
Dimension Score = Weighted average of question scores in dimension
Overall Score = Sum(Dimension Score × Dimension Weight) / Sum(Weights)
Maturity Band = Band where minScore ≤ Overall Score ≤ maxScore
Confidence Score = f(completion%, personas covered, evidence availability, validation status)
```

---

### Module 3: Self-Assessment & Survey Engine
**ACOS Framework:** [EARF™ — Enterprise AI Readiness Framework](architecture/frameworks/EARF/README.md)  
**Current implementation scope:** Assessment template management, persona-specific question filtering, response capture (Likert, single/multi-select, numeric, free text, evidence upload), completion tracking, scoring feed to maturity engine.

---

### Module 4: 2x2 Framework & Decision Model Library
**ACOS Frameworks:** [EARF™](architecture/frameworks/EARF/README.md) / [SODF™](architecture/frameworks/SODF/README.md)  
**Current implementation scope:** Configurable 2x2 frameworks with axis scoring, quadrant classification, recommendation narratives.

**Seeded Frameworks:**

| # | Framework Name | X-Axis | Y-Axis |
|---|---------------|--------|--------|
| 1 | AI Vulnerability vs AI Readiness | AI Vulnerability | AI Readiness |
| 2 | Technical Debt vs Growth Ambition | Technical Debt | Growth Ambition |
| 3 | Automation Potential vs Cost Leakage | Automation Potential | Cost Leakage |
| 4 | Workflow Repeatability vs Human Dependency | Workflow Repeatability | Human Dependency |
| 5 | Product Differentiation vs Commoditization Risk | Product Differentiation | Commoditization Risk |
| 6 | Current Pain vs Future Value | Current Pain | Future Value |
| 7 | Business Vulnerability vs Transformation Ambition | Business Vulnerability | Transformation Ambition |
| 8 | Benefit Potential vs Investment Required | Benefit Potential | Investment Required |

---

### Module 5: Industry Value Chain & Use Case Discovery Engine
**ACOS Framework:** [SODF™ — Strategic Opportunity Discovery Framework](architecture/frameworks/SODF/README.md)  
**Current implementation scope:** Industry value chain maps, use case template library, pain point → use case mapping, maturity gap → use case mapping, AI-assisted enrichment, recommended enablers mapping.

**Seeded Value Chains:**

*Enterprise Software / SaaS (11 stages):* Product strategy → Product management → Engineering → QA and release → DevOps/CloudOps → Customer onboarding → Implementation → Support → Customer success → Renewals and expansion → Partner ecosystem

*Professional Services (11 stages):* Lead generation → Proposal creation → Solutioning → Delivery planning → Knowledge management → Project execution → Quality review → Resource planning → Managed services → Client reporting → Account expansion

**AI Pattern Taxonomy:** copilot | agent | automation | analytics | knowledge_intelligence | simulation

**Recommended Enablers:**
- Rel(AI) Build — engineering/SDLC acceleration
- ELLIPSE 2.0 — platform intelligence
- ELAIRA — knowledge intelligence
- SecAIGenie — security automation
- CAPTAIN — conversational AI platform
- Unify Apps — workflow agentification
- MontyCloud DAY2 — cloud operations
- DPA / Modus Ven AI — process automation

---

### Module 6: Opportunity Hotspots & Whitespaces Engine
**ACOS Framework:** [SODF™ — Strategic Opportunity Discovery Framework](architecture/frameworks/SODF/README.md)  
**Current implementation scope:** Hotspot classification (current pain, value leakage), whitespace classification (growth, platformization, monetization), heatmap generation, advisory narrative.

---

### Module 7: Use Case Prioritization Engine
**ACOS Framework:** [APOF™ — AI Portfolio Optimization Framework](architecture/frameworks/APOF/README.md)  
**Current implementation scope:** Multi-criteria weighted scoring, priority band classification (quick win / strategic bet / foundation / defer), value vs complexity matrix.

**Scoring Dimensions:** business value, revenue impact, cost reduction, margin improvement, customer impact, strategic importance, data readiness, tech readiness, execution complexity, risk, time to value.

**Unimplemented APOF™ scope:** Portfolio dependency mapping, resource balancing across initiatives, portfolio governance operating model, portfolio rebalancing cadence.

---

### Module 8: Cost-Benefit & Business Case Calculator
**ACOS Frameworks:** [FIBF™](architecture/frameworks/FIBF/README.md) / [EVIF™](architecture/frameworks/EVIF/README.md)  
**Current implementation scope:** 9 configurable calculator templates, assumption-driven input schemas, ROI range calculation, payback period analysis, benefit driver decomposition.

**Seeded Calculator Templates:**
1. Engineering productivity calculator
2. Release acceleration calculator
3. Test automation calculator
4. Support cost reduction calculator
5. Cloud cost optimization calculator
6. Workflow automation ROI calculator
7. Modernization business case calculator
8. Revenue expansion calculator
9. Margin improvement calculator

---

### Module 9: Risk of Not Transforming Engine
**ACOS Framework:** [ERGF™ — Enterprise Risk & Governance Framework](architecture/frameworks/ERGF/README.md)  
**Current implementation scope:** Risk factor model, value-at-risk estimation, opportunity cost analysis, partial transformation risk, margin erosion estimate, executive narrative.

**Unimplemented ERGF™ scope:** AI ethics governance, regulatory and compliance frameworks, governance operating model design, risk monitoring cadence, board-level risk reporting.

---

### Module 10: Transformation Simulator
**ACOS Framework:** [ESF™ — Enterprise Simulation Framework](architecture/frameworks/ESF/README.md)  
**Current implementation scope:** Scenario creation, roadmap item selection, deterministic maturity uplift calculation, before/after organization picture, operating model change visualization, risk reduction narrative, scenario comparison.

**Implementation approach:** Deterministic rules first, probabilistic modeling later; AI used only for explanatory narrative, not core calculation.

---

### Module 11: Blueprint Generator
**ACOS Framework:** [ATBG™ — AI Transformation Blueprint Generator](architecture/frameworks/ATBG/README.md)  
**Current implementation scope:** 4-horizon roadmap (0–90 days, 3–6 months, 6–12 months, 12–36 months), use case sequencing, budget range aggregation, KPI/OKR definition, recommended enabler mapping, consultant-editable output, expert approval routing.

---

### Module 12: Expert Audit & Advisory Workspace
**ACOS Framework:** Cross-cutting (applies to all frameworks)  
**Current implementation scope:** Review task creation, reviewer assignment, comment capture, approve/reject/revise workflow, audit trail, artifact locking, version history.

---

### Module 13: Executive Dashboard & Reporting Studio
**ACOS Framework:** [ERBIF™ — Executive Reporting & Board Intelligence Framework](architecture/frameworks/ERBIF/README.md)  
**Current implementation scope:** Engagement-level executive dashboard, maturity scorecard, 2x2 visuals, hotspot heatmap, prioritized use case portfolio view, cost-benefit summary, risk of inaction view, simulation views, transformation blueprint, HTML export, PDF/PPT hooks.

---

### Module 14: Knowledge, Content & Benchmark Repository
**ACOS Subsystem:** [Knowledge Base & RAG](architecture/foundation/knowledge-base-rag.md)  
**Current implementation scope:** Product 4.0 maturity dimensions, question bank, assessment templates, 2x2 framework library, value chain maps, use case templates, benchmark packs, calculator templates, report templates, roadmap templates.

**Gap:** RAG pipeline, embedding strategy, semantic search, and retrieval-augmented generation are not yet specified for this module.

---

### Module 15: Admin, Security & Governance
**ACOS Subsystem:** [Security](architecture/foundation/security.md)  
**Current implementation scope:** 7 RBAC roles (platform_admin, consultant, reviewer, engagement_manager, client_admin, client_stakeholder, viewer), tenant isolation, audit logging (25+ event types), template administration, data export controls.

---

## Section 2: ACOS Frameworks → AIDEA Implementation Status

| ACOS Framework | AIDEA Modules | Implementation Status |
|----------------|---------------|-----------------------|
| EARF™ | 2, 3, 4 | ✅ Core implemented in MVP 1 |
| SIF™ | 1 (partial) | ⚠️ Stakeholder entity only; deep methodology pending MVP 2 |
| SODF™ | 5, 6 | ✅ Implemented in MVP 2 |
| EVIF™ | 8 (partial) | ⚠️ Calculator covers ROI; full value intelligence pending |
| APOF™ | 7 (partial) | ⚠️ Prioritization implemented; portfolio governance pending |
| FIBF™ | 8 | ✅ Business case and calculator implemented in MVP 3 |
| ERGF™ | 9 (partial) | ⚠️ Risk-of-inaction implemented; governance architecture pending |
| ESF™ | 10 | ✅ Implemented in MVP 4 |
| ERBIF™ | 13 | ✅ Implemented in MVP 1 |
| ATBG™ | 11 | ✅ Implemented in MVP 3 |

---

## Section 3: ACOS Subsystems → AIDEA Runtime

| ACOS Subsystem | AIDEA Runtime Counterpart | Status |
|----------------|--------------------------|--------|
| Agent Framework | 13 runtime agents with full I/O contracts (see [03-agent-spec.md](engineering/platform/03-agent-spec.md)) | ✅ Specified |
| Workflow Engine | 7 durable workflows (assessment-report, opportunity-discovery, business-case, risk-view, blueprint, simulation, export) | ✅ Specified |
| Orchestration Engine | AIDEA Orchestrator Agent (phase sequencing, handoffs, approval gates) | ✅ Specified |
| Reasoning Framework | Agent guardrails + confidence scoring + evidence-linking rules | ⚠️ Implicit; formal chain-of-thought architecture not documented |
| Knowledge Base & RAG | Module 14: Knowledge Repository | ⚠️ Storage specified; RAG pipeline not designed |
| Organizational Memory | Not implemented | 🔴 Not in scope; relevant for cross-engagement benchmarking |
| Prompt Engineering | `lib/ai/prompts/` with per-prompt schema convention | ⚠️ Structure defined; methodology not linked to ACOS Prompt Engineering doc |
| Event System | WorkflowEvent type system | ⚠️ Workflow events exist; full event-driven architecture not specified |
| Security | Module 15 + security model in `07-technical-build-guide.md` | ✅ Implemented |

---

## Section 4: AIDEA Runtime Agents Catalogue

| Agent | Maps To | Purpose |
|-------|---------|---------|
| AIDEA Orchestrator | All frameworks | Controls phase transitions, handoffs, approval gates |
| Engagement Intake Agent | SIF™ / EARF™ | Creates engagement context, stakeholder map, recommended assessment pack |
| Assessment Guidance Agent | EARF™ | Helps stakeholders complete persona-specific assessments |
| Maturity Interpretation Agent | EARF™ | Explains Product 4.0 score, gaps, strengths, persona divergence |
| Workshop Synthesis Agent | SODF™ | Transforms workshop notes into themes, pain points, evidence |
| Use Case Discovery Agent | SODF™ | Generates transformation use cases from value chain + maturity gaps |
| Hotspots & Whitespaces Agent | SODF™ | Identifies value leakage and future opportunity spaces |
| Prioritization Agent | APOF™ | Ranks use cases by business value, complexity, risk |
| Business Case Agent | FIBF™ / EVIF™ | Converts prioritized use cases into investment narratives |
| Risk of Inaction Agent | ERGF™ | Quantifies value-at-risk, opportunity cost, inaction cost |
| Simulation Agent | ESF™ | Models before/after maturity movement, org impact |
| Blueprint Agent | ATBG™ | Generates roadmap, budget, governance, KPI recommendations |
| Report Agent | ERBIF™ | Assembles executive report from approved artifacts |

---

## Navigation

- **Sync Analysis:** [SYNC-ANALYSIS.md](SYNC-ANALYSIS.md)
- **AIDEA Platform Pack:** [engineering/platform/](engineering/platform/README.md)
- **ACOS Framework Series:** [architecture/frameworks/](architecture/frameworks/README.md)
- **Documentation Root:** [README.md](README.md)
