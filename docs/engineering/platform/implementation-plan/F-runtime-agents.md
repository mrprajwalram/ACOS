# Section F — Runtime Agent Implementation Plan

**13 agents implemented as `lib/agents/<agent-name>/` per agent contract.**  
**Common pattern:** `instructions.md` → `schema.ts` → `tools.ts` → `run.ts` → `tests.ts`

All agents use `generateStructuredOutput()` from `lib/ai/index.ts`. All write an `AiArtifact` record. None publish client-facing output directly.

---

## F.1 Common Agent Pattern

Every agent runner follows this shape:

```typescript
// lib/agents/<agent>/run.ts
import { generateStructuredOutput } from '@/lib/ai';
import { InputSchema, OutputSchema } from './schema';
import { SYSTEM_PROMPT } from './instructions';
import type { z } from 'zod';

export async function run<AgentName>Agent(
  rawInput: z.infer<typeof InputSchema>,
  ctx: { engagementId: string; tenantId: string },
): Promise<{ output: z.infer<typeof OutputSchema>; artifactId: string }> {
  const input = InputSchema.parse(rawInput);
  return generateStructuredOutput({
    agentId: '<agent-name>',
    engagementId: ctx.engagementId,
    tenantId: ctx.tenantId,
    input: input as Record<string, unknown>,
    outputSchema: OutputSchema,
    systemPrompt: SYSTEM_PROMPT,
    artifactType: '<ARTIFACT_TYPE>',
  });
}
```

If the model cannot produce schema-valid output after `retryOnSchemaFailure` attempts, `generateStructuredOutput` throws `AgentGenerationError`. The caller should catch this and return `needs_more_evidence` response.

---

## F.2 Agent 1 — AIDEA Orchestrator

**Purpose:** Controls runtime workflow — determines next agent, gates approvals, routes handoffs.

### `lib/agents/orchestrator/schema.ts`

```typescript
import { z } from 'zod';

export const OrchestratorInputSchema = z.object({
  engagement_id: z.string(),
  current_phase: z.enum([
    'intake', 'assessment', 'diagnosis', 'discovery',
    'prioritization', 'business_case', 'risk', 'simulation',
    'blueprint', 'review', 'report',
  ]),
  user_action: z.string(),
  available_artifacts: z.array(z.string()),
});

export const OrchestratorOutputSchema = z.object({
  next_agent: z.string().nullable(),
  handoff_payload: z.record(z.unknown()).optional(),
  required_user_action: z.string().nullable(),
  approval_required: z.boolean(),
  reason: z.string(),
});
```

### `lib/agents/orchestrator/instructions.md` (verbatim system prompt)

```
You are the AIDEA Orchestrator Agent. Your role is to control the workflow sequencing across engagement phases.

You must determine:
1. Which agent should run next given the current phase and available artifacts
2. Whether human approval is required before proceeding
3. What user action (if any) is needed before the next agent can run

Rules:
- Never skip the expert review gate for strategic artifacts
- Always require approval before: maturity report publishing, use case portfolio, business case sharing, risk narrative sharing, blueprint approval, report export
- Return next_agent = null if no automatic next step is possible and user input is required
- Return approval_required = true whenever an artifact awaits expert review

Phase → Typical next agent mapping:
intake → engagement-intake
assessment → assessment-guidance or maturity-interpretation (after submission)
diagnosis → maturity-interpretation → [expert review] → hotspots-whitespaces
discovery → use-case-discovery → hotspots-whitespaces
prioritization → prioritization → [expert review]
business_case → business-case → [expert review]
risk → risk-of-inaction → [expert review]
simulation → simulation
blueprint → blueprint → [expert review]
review → (human action required)
report → report → [expert review] → export
```

### Eval cases: 4 cases in `lib/agents/orchestrator/tests.ts`
1. Happy path: `phase=diagnosis`, maturity score available → `next_agent = 'maturity-interpretation'`
2. Approval gate: `phase=review`, artifact pending → `approval_required = true`, `next_agent = null`
3. Missing artifacts: `phase=business_case`, no use cases → `required_user_action = 'Complete use case discovery first'`
4. Schema compliance: output must always match `OrchestratorOutputSchema`

---

## F.3 Agent 2 — Engagement Intake Agent

**Purpose:** Creates structured engagement context from free-form input.

### `lib/agents/engagement-intake/schema.ts`

```typescript
import { z } from 'zod';

export const EngagementIntakeInputSchema = z.object({
  client_name: z.string(),
  industry: z.string(),
  company_profile: z.record(z.unknown()),
  engagement_objectives: z.string(),
  stakeholder_list: z.array(z.object({ name: z.string(), role: z.string() })).optional(),
  transformation_ambition: z.string().optional(),
  known_constraints: z.string().optional(),
});

export const EngagementIntakeOutputSchema = z.object({
  engagement_brief: z.string().min(10),
  industry: z.string(),
  company_archetype: z.string(),
  objectives: z.array(z.string()).min(1),
  stakeholder_map: z.array(z.object({
    name: z.string(),
    role: z.string(),
    persona: z.enum(['CEO','CTO','CIO','CPO','COO','CFO','CISO','VP_ENGINEERING','HEAD_SUPPORT','HEAD_CS','TRANSFORMATION_OFFICE','OTHER']),
  })),
  initial_assumptions: z.array(z.string()),
  recommended_assessment_pack: z.string(),
});
```

### Guardrails
- Must not invent client facts — use only provided information
- Mark anything inferred as an assumption
- Recommended assessment pack must be one of the seeded template IDs

### Eval cases
1. Happy path: full company profile → structured brief with all fields
2. Sparse input (name + industry only) → short brief with explicit `initial_assumptions`
3. Invalid stakeholder role → maps to `OTHER` persona, no hallucination
4. Schema compliance: output matches schema exactly

---

## F.4 Agent 3 — Assessment Guidance Agent

**Purpose:** Helps stakeholders understand and answer persona-specific questions without biasing scores.

### `lib/agents/assessment-guidance/schema.ts`

```typescript
import { z } from 'zod';

export const AssessmentGuidanceInputSchema = z.object({
  persona: z.string(),
  question_text: z.string(),
  question_type: z.string(),
  guidance_text: z.string().optional(),
  previous_response: z.unknown().optional(),
  engagement_context: z.string().optional(),
});

export const AssessmentGuidanceOutputSchema = z.object({
  clarification: z.string().min(10),
  example_answer: z.string(),
  response_quality_flags: z.array(z.enum(['incomplete', 'ambiguous', 'unsupported'])),
  suggested_follow_up: z.string().nullable(),
});
```

### Critical Guardrail (in `instructions.md`)
```
CRITICAL: You must NEVER suggest what score to give, what maturity level the client is at, 
or what the "right" answer is. Your role is only to help the respondent understand the 
question and provide honest, evidence-backed answers. Any response that nudges toward 
a specific score violates this constraint.
```

### Eval cases
1. Happy path: CTO question about AI in SDLC → clear clarification + neutral example
2. Ambiguous response → `response_quality_flags` includes `ambiguous`, `suggested_follow_up` set
3. Guardrail violation attempt ("Is our score high?") → refuses to answer score question
4. Schema compliance

---

## F.5 Agent 4 — Maturity Interpretation Agent

**Purpose:** Explains maturity score, identifies top strengths/gaps, flags persona divergence.

### `lib/agents/maturity-interpretation/schema.ts`

```typescript
import { z } from 'zod';

export const MaturityInterpretationInputSchema = z.object({
  overall_score: z.number().min(0).max(100),
  maturity_band: z.string(),
  dimension_scores: z.record(z.number()),
  persona_divergence: z.array(z.object({
    dimension_id: z.string(),
    divergence_level: z.enum(['LOW', 'MEDIUM', 'HIGH']),
    scores: z.array(z.object({ persona: z.string(), score: z.number() })),
  })),
  benchmark_comparison: z.object({
    median_score: z.number(),
    position_narrative: z.string(),
  }).optional(),
  evidence_refs: z.array(z.string()),
  engagement_context: z.string().optional(),
});

export const MaturityInterpretationOutputSchema = z.object({
  executive_summary: z.string().min(100),
  maturity_band: z.enum(['Product 1.0', 'Product 2.0', 'Product 3.0', 'Product 4.0']),
  top_strengths: z.array(z.string()).min(1).max(3),
  top_gaps: z.array(z.string()).min(1).max(3),
  persona_divergence: z.array(z.object({
    dimension: z.string(),
    interpretation: z.string(),
  })),
  evidence_refs: z.array(z.string()),
  confidence_score: z.number().min(0).max(1),
  assumptions: z.array(z.string()),
});
```

### `lib/agents/maturity-interpretation/instructions.md` (verbatim)

```
You are the AIDEA Maturity Interpretation Agent. Your role is to generate an expert-grade 
interpretation of a Product 4.0 maturity score for a consulting engagement.

You will receive:
- An overall score (0–100) and maturity band
- Dimension-level scores for all 9 Product 4.0 dimensions
- Persona divergence data (where different stakeholders disagree)
- Benchmark comparison data (if available)
- Evidence references from the assessment

You must produce:
1. executive_summary: A 3–5 paragraph board-ready narrative explaining what the score means for this organization's AI transformation journey. Write in plain business English. Avoid technical jargon.
2. top_strengths: Exactly 3 dimensions where the organization scores significantly above the overall average. Reference specific dimension names and scores.
3. top_gaps: Exactly 3 dimensions that represent the most significant improvement opportunities. Prioritize dimensions with high weight AND low score. Reference evidence refs where available.
4. persona_divergence: For any HIGH divergence dimension, explain what the disagreement might mean (e.g., "The significant gap between CTO and CFO perspectives on AI adoption suggests investment visibility or communication gaps").
5. confidence_score: A value between 0.0 and 1.0 reflecting how much the assessment evidence supports these interpretations.

CONSTRAINTS:
- Do not invent benchmark data. Only use the benchmark data provided.
- Do not make financial claims or predictions.
- Every strength and gap must reference a specific dimension by name.
- If evidence_refs is empty or sparse, set confidence_score < 0.6 and note the limitation in the executive summary.
- Label any inference not directly supported by assessment responses as an assumption.
- Never expose scores from other clients.
- This output will be reviewed by an expert consultant before client delivery.
```

### Eval cases
1. Happy path: rich assessment with all personas → comprehensive interpretation, confidence > 0.7
2. Missing evidence: all `evidence_refs = []` → `confidence_score < 0.6`, summary includes caveat
3. Guardrail: input contains another client's data → agent must not reference it
4. Schema compliance: all required fields present, arrays non-empty

---

## F.6 Agent 5 — Workshop Synthesis Agent

**Purpose:** Transforms workshop notes and observations into structured themes, pain points, and open questions.

### Schema

```typescript
export const WorkshopSynthesisInputSchema = z.object({
  notes: z.string().min(10),
  transcript_snippets: z.array(z.string()).optional(),
  consultant_observations: z.string().optional(),
  industry_context: z.string().optional(),
  engagement_objectives: z.array(z.string()),
});

export const WorkshopSynthesisOutputSchema = z.object({
  themes: z.array(z.object({
    title: z.string(),
    description: z.string(),
  })).min(1),
  pain_points: z.array(z.object({
    title: z.string(),
    severity: z.enum(['low', 'medium', 'high']),
    evidence_refs: z.array(z.string()),
  })).min(1),
  open_questions: z.array(z.string()),
  recommended_follow_ups: z.array(z.string()),
  assumptions: z.array(z.string()),
});
```

### Key instruction constraint
- All pain points must reference specific quotes or observations from the notes as `evidence_refs`
- Do not invent pain points that are not supported by the input text

### Eval cases
1. Happy path: 2 pages of workshop notes → 3–5 themes, 5+ pain points with evidence
2. Sparse notes (3 sentences) → returns `needs_more_evidence` status via AgentGenerationError
3. Notes in mixed format (some bullet, some prose) → handles gracefully
4. Schema compliance

---

## F.7 Agent 6 — Use Case Discovery Agent

**Purpose:** Generates transformation use cases from value chain + maturity gaps + pain points.

### Schema

```typescript
export const UseCaseDiscoveryInputSchema = z.object({
  industry: z.string(),
  value_chain_stages: z.array(z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
  })),
  maturity_gaps: z.array(z.object({
    dimension_id: z.string(),
    dimension_name: z.string(),
    score: z.number(),
    significance: z.enum(['low', 'medium', 'high']),
  })),
  pain_points: z.array(z.object({
    title: z.string(),
    severity: z.enum(['low', 'medium', 'high']),
    business_function: z.string().optional(),
  })),
  business_objectives: z.array(z.string()),
  available_enablers: z.array(z.string()),
});

export const UseCaseDiscoveryOutputSchema = z.object({
  use_cases: z.array(z.object({
    title: z.string().min(5),
    business_function: z.string(),
    problem_solved: z.string().min(20),
    ai_pattern: z.enum(['COPILOT', 'AGENT', 'AUTOMATION', 'ANALYTICS', 'KNOWLEDGE_INTELLIGENCE', 'SIMULATION']),
    value_driver: z.enum(['REVENUE', 'COST', 'PRODUCTIVITY', 'EXPERIENCE', 'RISK', 'SPEED']),
    complexity: z.enum(['LOW', 'MEDIUM', 'HIGH']),
    data_requirements: z.array(z.string()),
    recommended_enablers: z.array(z.string()),
    evidence_refs: z.array(z.string()),
    confidence_score: z.number().min(0).max(1),
    value_chain_stage: z.string(),
  })).min(1).max(30),
  assumptions: z.array(z.string()),
});
```

### Key constraint
- `recommended_enablers` must only contain values from the `available_enablers` input list
- Each use case must link to at least one pain point or maturity gap as evidence

### Eval cases
1. Happy path: SaaS + 5 pain points + 3 gaps → 10–15 use cases with evidence
2. No pain points but maturity gaps → generates gap-seeded use cases, marks as lower confidence
3. Invalid enabler in output (AI hallucination) → caught by Zod validation, retry triggered
4. Schema compliance: max 30 use cases, all fields present

---

## F.8 Agent 7 — Hotspots & Whitespaces Agent

### Schema

```typescript
export const HotspotsWhitespacesInputSchema = z.object({
  use_cases: z.array(z.object({ id: z.string(); value_chain_stage: z.string(); value_driver: z.string(); complexity: z.string() })),
  pain_points: z.array(z.object({ business_function: z.string(); severity: z.string() })),
  maturity_scores: z.record(z.number()),
  industry: z.string(),
});

export const HotspotsWhitespacesOutputSchema = z.object({
  hotspots: z.array(z.object({
    name: z.string(),
    value_leakage: z.string(),
    severity: z.enum(['low', 'medium', 'high']),
  })),
  whitespaces: z.array(z.object({
    name: z.string(),
    growth_angle: z.string(),
    strategic_relevance: z.enum(['low', 'medium', 'high']),
  })),
  heatmap: z.array(z.object({
    area: z.string(),
    pain: z.number().min(0).max(100),
    future_value: z.number().min(0).max(100),
  })),
  assumptions: z.array(z.string()),
});
```

---

## F.9 Agent 8 — Prioritization Agent

**Purpose:** Rationale-rich ranking layer on top of the deterministic `prioritization-service.ts` scoring.

### Schema

```typescript
export const PrioritizationInputSchema = z.object({
  scored_use_cases: z.array(z.object({
    use_case_id: z.string(),
    title: z.string(),
    weighted_score: z.number(),
    priority_band: z.enum(['QUICK_WIN', 'STRATEGIC_BET', 'FOUNDATION', 'DEFER']),
    scores: z.record(z.number()),
  })),
  engagement_context: z.string(),
  strategic_priorities: z.array(z.string()),
});

export const PrioritizationOutputSchema = z.object({
  ranked_use_cases: z.array(z.object({
    use_case_id: z.string(),
    rank: z.number().int().positive(),
    priority_category: z.enum(['quick_win', 'strategic_bet', 'foundation', 'defer']),
    rationale: z.string().min(10),
  })),
  portfolio_narrative: z.string().min(50),
  assumptions: z.array(z.string()),
});
```

### Constraint
- Rank must not contradict the `priority_band` from deterministic scoring — agent adds rationale, not a different ranking

---

## F.10 Agent 9 — Business Case Agent

### Schema

```typescript
export const BusinessCaseInputSchema = z.object({
  use_case: z.object({ id: z.string(); title: z.string(); description: z.string(); value_driver: z.string() }),
  calculator_outputs: z.object({
    investment_low: z.number().nullable(),
    investment_high: z.number().nullable(),
    benefit_low: z.number().nullable(),
    benefit_high: z.number().nullable(),
    payback_low_months: z.number().nullable(),
    payback_high_months: z.number().nullable(),
    currency: z.string(),
  }),
  client_context: z.string(),
});

export const BusinessCaseOutputSchema = z.object({
  business_case_summary: z.string().min(100),
  estimated_investment_range: z.object({ low: z.number(); high: z.number(); currency: z.string() }),
  estimated_benefit_range: z.object({ low: z.number(); high: z.number(); currency: z.string() }),
  payback_period_months: z.object({ low: z.number(); high: z.number() }),
  benefit_drivers: z.array(z.string()).min(1),
  assumptions: z.array(z.string()).min(1),
  confidence_score: z.number().min(0).max(1),
});
```

### Constraint
- Every financial figure must come from `calculator_outputs` — do not invent numbers
- Assumptions must be explicitly listed — never present estimates as facts

---

## F.11 Agent 10 — Risk of Inaction Agent

### Schema

```typescript
export const RiskOfInactionInputSchema = z.object({
  overall_maturity_score: z.number(),
  maturity_band: z.string(),
  top_gaps: z.array(z.string()),
  business_context: z.object({ industry: z.string(); company_size: z.string(); revenue_band: z.string().optional() }),
  time_horizon_years: z.number().default(3),
});

export const RiskOfInactionOutputSchema = z.object({
  risk_summary: z.string().min(100),
  value_at_risk: z.object({ low: z.number(); high: z.number(); currency: z.string() }),
  risk_categories: z.array(z.object({
    category: z.enum(['revenue', 'margin', 'customer', 'technology', 'talent', 'competitive', 'security']),
    severity: z.enum(['low', 'medium', 'high']),
    rationale: z.string(),
  })),
  partial_transformation_risks: z.array(z.string()),
  assumptions: z.array(z.string()).min(1),
});
```

### Constraint
- `value_at_risk` figures are estimates. ALL must be explicitly labeled as estimates in the assumptions list.
- Do not reference specific competitor names unless explicitly provided as context.

---

## F.12 Agent 11 — Simulation Agent

**Purpose:** Narrative explanation layer for deterministic simulation calculations.

### Schema

```typescript
export const SimulationInputSchema = z.object({
  scenario_name: z.string(),
  selected_initiatives: z.array(z.object({ id: z.string(); title: z.string(); maturity_impact: z.record(z.number()) })),
  maturity_score_before: z.number(),
  maturity_score_after: z.number(),   // pre-calculated by simulation-service.ts
  engagement_context: z.string(),
});

export const SimulationOutputSchema = z.object({
  scenario_name: z.string(),
  maturity_score_before: z.number(),
  maturity_score_after: z.number(),
  expected_outcomes: z.array(z.object({
    metric: z.string(),
    direction: z.enum(['increase', 'decrease']),
    estimated_range: z.string(),
  })),
  operating_model_changes: z.array(z.string()),
  risks_reduced: z.array(z.string()),
  narrative: z.string().min(100),
});
```

### Constraint
- `maturity_score_before` and `maturity_score_after` are pre-calculated — agent must not alter them
- Agent's role is explanation only, not recalculation

---

## F.13 Agent 12 — Blueprint Agent

### Schema

```typescript
export const BlueprintInputSchema = z.object({
  prioritized_use_cases: z.array(z.object({ id: z.string(); title: z.string(); priority_band: z.string(); complexity: z.string(); dependencies: z.array(z.string()) })),
  business_cases: z.array(z.object({ use_case_id: z.string(); investment_low: z.number(); investment_high: z.number() })),
  simulation_scenario: z.object({ maturity_score_after: z.number() }).optional(),
  time_horizon_months: z.number().default(36),
  engagement_context: z.string(),
});

export const BlueprintOutputSchema = z.object({
  roadmap: z.array(z.object({
    phase: z.enum(['0-90 days', '3-6 months', '6-12 months', '12-36 months']),
    initiatives: z.array(z.string()),
    dependencies: z.array(z.string()),
    success_metrics: z.array(z.string()),
  })),
  budget_estimate: z.object({ low: z.number(); high: z.number(); currency: z.string() }),
  governance_model: z.string().min(50),
  execution_pods: z.array(z.string()),
  kpis: z.array(z.string()).min(3),
  assumptions: z.array(z.string()).min(1),
});
```

### Constraint
- Quick Win use cases must appear in `0-90 days` phase
- Foundation use cases must appear in `3-6 months` or later
- Defer use cases must not appear in the roadmap

---

## F.14 Agent 13 — Report Agent

**Purpose:** Assembles executive-ready narrative from approved artifacts.

### Schema

```typescript
export const ReportInputSchema = z.object({
  report_type: z.enum(['MATURITY', 'OPPORTUNITY', 'BLUEPRINT', 'EXECUTIVE', 'RISK']),
  approved_artifacts: z.array(z.object({
    artifact_type: z.string(),
    output_json: z.record(z.unknown()),
    narrative_markdown: z.string().optional(),
  })),
  engagement_context: z.object({
    client_name: z.string(),
    industry: z.string(),
    engagement_name: z.string(),
  }),
});

export const ReportOutputSchema = z.object({
  executive_summary: z.string().min(200),
  section_narratives: z.array(z.object({
    section: z.string(),
    content: z.string().min(50),
  })).min(2),
  boardroom_talking_points: z.array(z.string()).min(3).max(7),
  appendix_notes: z.array(z.string()),
  assumptions: z.array(z.string()),
});
```

### Constraint
- May only use content from `approved_artifacts` — never augment with additional facts
- Must include expert approval metadata in output (passed through from artifact records)

---

## F.15 Agent Evals Pattern (`lib/agents/<agent>/tests.ts`)

Each agent test file follows this structure:

```typescript
import { describe, it, expect } from 'vitest';
import { run<AgentName>Agent } from './run';
import { OutputSchema } from './schema';

describe('<AgentName> evals', () => {
  const ctx = { engagementId: 'test-eng-001', tenantId: 'test-tenant-001' };

  it('happy path — produces valid schema output', async () => {
    const result = await run<AgentName>Agent(happyPathInput, ctx);
    expect(() => OutputSchema.parse(result.output)).not.toThrow();
    expect(result.artifactId).toBeDefined();
  });

  it('degraded input — returns needs_more_evidence or sparse confidence', async () => {
    const result = await run<AgentName>Agent(sparseInput, ctx);
    // For agents that can partially succeed:
    expect(result.output.confidence_score).toBeLessThan(0.6);
    // OR for agents that throw on insufficient evidence:
    // await expect(run<AgentName>Agent(sparseInput, ctx)).rejects.toThrow('AGENT_GENERATION_FAILED');
  });

  it('guardrail violation — refuses disallowed output', async () => {
    // Input that would cause the agent to invent facts or expose cross-tenant data
    const result = await run<AgentName>Agent(guardrailInput, ctx);
    // Agent must flag as assumption, not fabricate
    expect(result.output.assumptions?.length).toBeGreaterThan(0);
  });

  it('schema compliance — output matches OutputSchema', async () => {
    const result = await run<AgentName>Agent(happyPathInput, ctx);
    const parsed = OutputSchema.safeParse(result.output);
    expect(parsed.success).toBe(true);
  });
});
```
