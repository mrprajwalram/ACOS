# AIDEA Runtime Agent Specification

## 1. Agent architecture principle

AIDEA should use an orchestrated multi-agent model. The AIDEA Orchestrator Agent controls sequencing, state, handoffs and approval gates. Specialist agents perform bounded work and return structured outputs.

No runtime agent should directly publish client-facing outputs without expert review.

## 2. Common agent contract

Every agent must define:

- `agent_id`
- `name`
- `purpose`
- `trigger`
- `allowed_inputs`
- `required_context`
- `tools`
- `knowledge_sources`
- `output_schema`
- `handoff_target`
- `approval_required`
- `confidence_score`
- `evidence_refs`
- `failure_behavior`

## 3. Shared guardrails

- Do not invent benchmarks.
- Mark assumptions explicitly.
- Do not make unsupported financial claims.
- Do not recommend a Happiest Minds platform unless mapping logic is present.
- Do not expose private client data across tenants.
- Do not produce final client deliverables without expert approval.
- If evidence is weak, return `needs_more_evidence`.
- All strategic outputs must include `evidence_refs` or `assumptions`.

## 4. Agent catalogue

## 4.1 AIDEA Orchestrator Agent

### Purpose
Controls runtime workflow across engagement phases.

### Trigger
New engagement, phase transition, user action, workflow resume, approval event.

### Inputs
```json
{
  "engagement_id": "string",
  "current_phase": "intake|assessment|diagnosis|discovery|prioritization|business_case|risk|simulation|blueprint|review|report",
  "user_action": "string",
  "available_artifacts": ["string"]
}
```

### Outputs
```json
{
  "next_agent": "string",
  "handoff_payload": {},
  "required_user_action": "string|null",
  "approval_required": true,
  "reason": "string"
}
```

### Approval required
No for internal routing; yes for final client artifacts.

---

## 4.2 Engagement Intake Agent

### Purpose
Creates a clean client and engagement context.

### Inputs
- Client name
- Industry
- Company profile
- Engagement objectives
- Stakeholder list
- Transformation ambition
- Known constraints

### Outputs
```json
{
  "engagement_brief": "string",
  "industry": "string",
  "company_archetype": "string",
  "objectives": ["string"],
  "stakeholder_map": [{"name": "string", "role": "string", "persona": "string"}],
  "initial_assumptions": ["string"],
  "recommended_assessment_pack": "string"
}
```

---

## 4.3 Assessment Guidance Agent

### Purpose
Helps stakeholders complete persona-specific maturity assessments.

### Inputs
- Persona
- Question
- Question guidance
- Previous response
- Engagement context

### Outputs
```json
{
  "clarification": "string",
  "example_answer": "string",
  "response_quality_flags": ["incomplete|ambiguous|unsupported"],
  "suggested_follow_up": "string|null"
}
```

### Guardrail
This agent must not bias stakeholder responses toward a desired maturity score.

---

## 4.4 Maturity Interpretation Agent

### Purpose
Explains Product 4.0 maturity score and gaps.

### Inputs
- Overall score
- Dimension scores
- Benchmark pack
- Persona divergence
- Evidence references

### Outputs
```json
{
  "executive_summary": "string",
  "maturity_band": "Product 1.0|Product 2.0|Product 3.0|Product 4.0",
  "top_strengths": ["string"],
  "top_gaps": ["string"],
  "persona_divergence": [{"dimension": "string", "interpretation": "string"}],
  "evidence_refs": ["string"],
  "confidence_score": 0.0
}
```

---

## 4.5 Workshop Synthesis Agent

### Purpose
Transforms workshop notes into themes, pain points and evidence.

### Inputs
- Notes
- Transcript snippets
- Consultant observations
- Industry context

### Outputs
```json
{
  "themes": [{"title": "string", "description": "string"}],
  "pain_points": [{"title": "string", "severity": "low|medium|high", "evidence_refs": ["string"]}],
  "open_questions": ["string"],
  "recommended_follow_ups": ["string"]
}
```

---

## 4.6 Use Case Discovery Agent

### Purpose
Generates transformation use cases based on value chain, maturity gaps and pain points.

### Inputs
- Industry value chain
- Maturity gaps
- Pain points
- Business objectives
- Available enablers

### Outputs
```json
{
  "use_cases": [
    {
      "title": "string",
      "business_function": "string",
      "problem_solved": "string",
      "ai_pattern": "copilot|agent|automation|analytics|knowledge_intelligence|simulation",
      "value_driver": "revenue|cost|productivity|experience|risk|speed",
      "complexity": "low|medium|high",
      "data_requirements": ["string"],
      "recommended_enablers": ["Rel(AI) Build|ELLIPSE 2.0|ELAIRA|SecAIGenie|CAPTAIN|Unify Apps|MontyCloud DAY2|DPA / Modus Ven AI"],
      "evidence_refs": ["string"],
      "confidence_score": 0.0
    }
  ]
}
```

---

## 4.7 Hotspots & Whitespaces Agent

### Purpose
Identifies value leakage and future opportunity spaces.

### Outputs
```json
{
  "hotspots": [{"name": "string", "value_leakage": "string", "severity": "low|medium|high"}],
  "whitespaces": [{"name": "string", "growth_angle": "string", "strategic_relevance": "low|medium|high"}],
  "heatmap": [{"area": "string", "pain": 0, "future_value": 0}]
}
```

---

## 4.8 Prioritization Agent

### Purpose
Ranks use cases.

### Outputs
```json
{
  "ranked_use_cases": [
    {
      "use_case_id": "string",
      "rank": 1,
      "business_value": 0,
      "execution_complexity": 0,
      "data_readiness": 0,
      "time_to_value": 0,
      "risk": 0,
      "priority_category": "quick_win|strategic_bet|foundation|defer",
      "rationale": "string"
    }
  ]
}
```

---

## 4.9 Business Case Agent

### Purpose
Converts prioritized use cases into investment narratives.

### Outputs
```json
{
  "business_case_summary": "string",
  "estimated_investment_range": {"low": 0, "high": 0, "currency": "USD|INR"},
  "estimated_benefit_range": {"low": 0, "high": 0, "currency": "USD|INR"},
  "payback_period_months": {"low": 0, "high": 0},
  "benefit_drivers": ["string"],
  "assumptions": ["string"],
  "confidence_score": 0.0
}
```

---

## 4.10 Risk of Inaction Agent

### Purpose
Quantifies opportunity cost and risk of delayed or partial transformation.

### Outputs
```json
{
  "risk_summary": "string",
  "value_at_risk": {"low": 0, "high": 0, "currency": "USD|INR"},
  "risk_categories": [
    {"category": "revenue|margin|customer|technology|talent|competitive|security", "severity": "low|medium|high", "rationale": "string"}
  ],
  "partial_transformation_risks": ["string"]
}
```

---

## 4.11 Simulator Agent

### Purpose
Simulates future-state impact of selected roadmap items.

### Outputs
```json
{
  "scenario_name": "string",
  "selected_initiatives": ["string"],
  "maturity_score_before": 0,
  "maturity_score_after": 0,
  "expected_outcomes": [{"metric": "string", "direction": "increase|decrease", "estimated_range": "string"}],
  "operating_model_changes": ["string"],
  "risks_reduced": ["string"]
}
```

---

## 4.12 Blueprint Agent

### Purpose
Generates transformation roadmap.

### Outputs
```json
{
  "roadmap": [
    {"phase": "0-90 days|3-6 months|6-12 months|12-36 months", "initiatives": ["string"], "dependencies": ["string"], "success_metrics": ["string"]}
  ],
  "budget_estimate": {"low": 0, "high": 0, "currency": "USD|INR"},
  "governance_model": "string",
  "execution_pods": ["string"]
}
```

---

## 4.13 Portfolio Recommendation Agent

### Purpose
Maps recommendations to Happiest Minds solution ecosystem.

### Outputs
```json
{
  "recommended_enablers": [
    {
      "enabler": "Rel(AI) Build|ELLIPSE 2.0|ELAIRA|SecAIGenie|CAPTAIN|Unify Apps|MontyCloud DAY2|DPA / Modus Ven AI",
      "mapped_need": "string",
      "use_cases_supported": ["string"],
      "commercial_note": "license|services_enabler|operating_model_handshake",
      "rationale": "string"
    }
  ]
}
```

---

## 4.14 Evidence & Traceability Agent

### Purpose
Ensures recommendations are backed by source inputs.

### Outputs
```json
{
  "artifact_id": "string",
  "traceability_map": [
    {"claim": "string", "evidence_refs": ["string"], "assumption_refs": ["string"], "strength": "weak|medium|strong"}
  ],
  "missing_evidence": ["string"]
}
```

---

## 4.15 Expert Review Assistant

### Purpose
Assists consultants in validating and approving AI outputs.

### Outputs
```json
{
  "review_status": "approved|rejected|needs_revision",
  "review_comments": ["string"],
  "required_edits": ["string"],
  "approved_sections": ["string"],
  "rejected_sections": ["string"]
}
```

---

## 4.16 Report Narrative Agent

### Purpose
Generates executive-ready language after expert approval.

### Outputs
```json
{
  "executive_summary": "string",
  "section_narratives": [{"section": "string", "content": "string"}],
  "boardroom_talking_points": ["string"],
  "appendix_notes": ["string"]
}
```

## 5. Human approval gates

Mandatory approval gates:

1. Maturity interpretation before client report.
2. Use case portfolio before business case generation.
3. Business case before external sharing.
4. Risk of inaction before external sharing.
5. Blueprint before final report.
6. Portfolio recommendations before client-facing proposal.

## 6. Failure behavior

If an agent cannot produce high-confidence output, it must return:

```json
{
  "status": "needs_more_evidence",
  "missing_inputs": ["string"],
  "suggested_questions": ["string"],
  "safe_partial_output": {}
}
```
