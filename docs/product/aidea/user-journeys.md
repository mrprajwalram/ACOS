# AIDEA User Journeys

**Canonical user journey specifications for AIDEA**

---

## Purpose

This document defines the 7 core user journeys that AIDEA supports. These are the canonical journey definitions — all UX design, module sequencing, and feature scope decisions must serve these journeys.

Every journey is grounded in how Happiest Minds consultants and their enterprise clients actually work — not in theoretical AI interaction patterns.

---

## Journey 1: Create Engagement

**Who:** Engagement Manager or Consultant  
**When:** At the start of every new client engagement  
**Duration:** < 10 minutes

### Steps

1. Consultant selects or creates a **Client Account** (company profile: name, industry, segment, revenue band, employee band, geography)
2. Consultant creates an **Engagement** under the client (title, objective, scope, start/end dates, lead consultant)
3. Consultant adds **Stakeholders** — each assigned to a persona (CEO, CTO, CPO, COO, CFO, CISO, VP Engineering, Head of Support, Head of CS, Transformation Office)
4. Consultant sets the **engagement objective** and known constraints
5. Consultant selects the **assessment pack** appropriate to the client's industry and company type
6. Consultant launches the engagement — AIDEA creates the engagement workspace with all linked modules

### Success Criteria

- Engagement created in under 10 minutes
- Stakeholders added with persona assignments
- Assessment pack selected and ready to launch
- Engagement status visible to all assigned consultants

---

## Journey 2: Complete Assessment

**Who:** Client stakeholders (each completing their persona-specific survey)  
**When:** After engagement launch, over 2–5 days  
**Duration:** 15–30 minutes per stakeholder

### Steps

1. Stakeholder receives an **assessment invite** (email with access link)
2. Stakeholder sees **persona-filtered questions** — a CTO sees technology and architecture questions; a CFO sees financial impact questions
3. Stakeholder answers using **Likert scale, single/multi-select, numeric inputs, or free text**
4. Stakeholder can **attach evidence** — relevant documents, screenshots, existing reports
5. Stakeholder saves progress and can resume later
6. Stakeholder **submits** final responses
7. Consultant sees **completion status by persona** in real time

### Success Criteria

- > 70% assessment completion rate from invited stakeholders
- Responses mapped to scoring dimensions
- Evidence attachments stored and linked to responses
- Consultant can see which personas are pending and send reminders

---

## Journey 3: Generate Maturity Score

**Who:** System (automated) → Maturity Interpretation Agent → Consultant review  
**When:** After sufficient assessment responses are collected  
**Duration:** < 30 minutes from data collection to report draft

### Steps

1. Consultant triggers maturity score generation (or system auto-triggers after completion threshold)
2. System calculates **dimension scores** from weighted assessment responses
3. System calculates **overall Product 4.0 score** (0–100)
4. System assigns **maturity band** (Product 1.0 → Product 4.0)
5. System compares against **industry benchmark**
6. **Maturity Interpretation Agent** generates: executive summary, top strengths, top gaps, persona divergence analysis, evidence references, confidence score
7. Score card and AI-generated interpretation presented in the **consultant workspace** — not yet visible to client

### Success Criteria

- Deterministic, reproducible score for same assessment data and model version
- Gaps identified with evidence links
- Persona divergence flagged where material
- Confidence score calculated
- Output routed to Expert Audit workspace

---

## Journey 4: Expert Review

**Who:** Consultant (reviewer role)  
**When:** After AI-generated findings are produced  
**Duration:** < 1 working day turnaround

### Steps

1. Consultant receives **review task notification** in the Expert Audit workspace
2. Consultant reviews the AI-generated interpretation alongside the raw evidence
3. Consultant can **edit narrative sections**, **adjust emphasis**, **add context**
4. Consultant can **request changes** — returns to AI generation with instructions
5. Consultant **approves** the output — which locks the approved version
6. Approved findings become available for the Executive Dashboard and client-facing report

### Success Criteria

- > 80% approval without major rewrite
- Reviewer comments captured in audit trail
- Approved version locked and versioned
- Audit trail captures reviewer identity, timestamp, and decision

---

## Journey 5: Executive Report

**Who:** Consultant + Client Leadership  
**When:** After findings are expert-approved  
**Duration:** Report generation < 5 minutes after approval

### Steps

1. Approved findings are **assembled by the Report Agent** into a structured executive report
2. Report includes: executive summary, Product 4.0 maturity score, dimension scorecards, 2x2 framework visuals, benchmark comparison, top gaps, recommendations, and next steps
3. Consultant **previews the report** in the Reporting Studio
4. Consultant publishes the report to the client-facing **Executive Dashboard**
5. Client leaders access the dashboard to review findings
6. Report can be **exported as HTML / PDF** for board presentations

### Success Criteria

- Report generated within 5 minutes of approval
- All evidence references and assumptions included
- Expert approval details included in the report
- Client can access via dashboard without requiring Happiest Minds system access (if portal mode configured)

---

## Journey 6: Opportunity Discovery

**Who:** Consultant (with client stakeholder input)  
**When:** After maturity score is established — typically MVP 2 phase  
**Duration:** 1–2 workshops + 2–3 days of processing

### Steps

1. Consultant captures **workshop notes and client observations** in the platform
2. **Workshop Synthesis Agent** transforms notes into themes, pain points, and evidence tags
3. Consultant navigates the **industry value chain map** for the client's segment
4. System maps **pain points + maturity gaps** to relevant use case templates from the library
5. **Use Case Discovery Agent** generates a tailored set of transformation use cases
6. Each use case includes: title, value chain stage, business function, AI pattern, value driver, complexity estimate, data requirements, recommended Happiest Minds enablers
7. Consultant validates and curates the use case portfolio
8. Use cases are mapped to **opportunity hotspots** (current pain) and **whitespaces** (future value)

### Success Criteria

- Value chain map rendered for client's industry and company type
- Use cases generated with evidence links to pain points or maturity gaps
- Each use case includes recommended Happiest Minds enablers
- Hotspot heatmap shows pain concentration by value chain area
- Consultant can add, edit, or remove use cases

---

## Journey 7: Prioritize and Blueprint

**Who:** Consultant + Client Leadership  
**When:** After use case portfolio is validated — typically MVP 3 phase  
**Duration:** 2–4 hours of interactive scoring + automated blueprint generation

### Steps

1. **Prioritization Engine** scores each use case across business value, feasibility, data readiness, execution complexity, risk, and time to value
2. Use cases are ranked into priority bands: **Quick Win / Strategic Bet / Foundation / Defer**
3. Consultant and client review the **priority matrix** and confirm selections
4. Selected use cases receive **business cases** from the Calculator engine (cost, benefit, ROI range, payback)
5. **Risk of Not Transforming Engine** generates value-at-risk and opportunity cost narrative
6. Consultant runs **simulation scenarios** — selecting roadmap items and seeing simulated maturity uplift and org impact
7. **Blueprint Generator** synthesizes the selected, prioritized, and simulated portfolio into a 12–36 month transformation roadmap
8. Blueprint includes: horizons (0–90 days, 3–6 months, 6–12 months, 12–36 months), sequenced use cases, budget ranges, governance model, KPIs, and recommended enablers
9. Blueprint is routed to **Expert Audit** for consultant approval
10. Approved blueprint is published to Executive Dashboard and exported for client delivery

### Success Criteria

- Use cases receive deterministic weighted scores
- Business cases calculate ROI with explicit assumptions
- Risk of inaction is quantified with a narrative
- Simulation shows before/after maturity with selected roadmap items
- Blueprint covers all 4 time horizons with sequencing rationale
- Consultant can edit the blueprint before approval

---

## Journey Dependency Map

```
Journey 1: Create Engagement
    ↓
Journey 2: Complete Assessment (multi-stakeholder)
    ↓
Journey 3: Generate Maturity Score
    ↓
Journey 4: Expert Review
    ↓
Journey 5: Executive Report (MVP 1 end state)
    ↓
Journey 6: Opportunity Discovery (MVP 2)
    ↓
Journey 7: Prioritize and Blueprint (MVP 3)
```

Each journey produces outputs that are required inputs for the next. The platform enforces this dependency — a blueprint cannot be generated before a maturity score exists.

---

## Related Documents

- [Product Definition](product-definition.md)
- [Module Overview](module-overview.md)
- [MVP Sprint Plan](../../engineering/platform/06-mvp-sprint-plan.md)
- [Agent Specification](../../engineering/platform/03-agent-spec.md)
- [PRD — Core User Journeys](../../engineering/platform/02-prd.md)
