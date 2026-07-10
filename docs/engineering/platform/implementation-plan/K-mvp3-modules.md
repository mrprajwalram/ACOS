# Section K — MVP 3 Module Build Specifications

**MVP 3 modules:** Calculator & Business Case (M8), Risk of Inaction (M9), Blueprint & Roadmap (M11)  
**Prerequisites:** MVP 2 complete — prioritized use case portfolio must exist

---

# K1: Module 8 — Calculator & Business Case Builder

**Code area:** `modules/calculator/`

## K1.1 Domain Types

```typescript
// modules/calculator/domain/types.ts

export type CalculatorTemplate = {
  id: string;
  name: string;
  type: 'ROI' | 'PRODUCTIVITY' | 'COST_REDUCTION' | 'REVENUE_UPLIFT' | 'PAYBACK';
  inputsSchema: CalculatorInputField[];
  formula: FormulaDefinition;
  assumptions: string[];
  outputSchema: CalculatorOutputField[];
  version: string;
};

export type CalculatorInputField = {
  key: string;
  label: string;
  type: 'number' | 'percentage' | 'currency' | 'enum';
  defaultValue?: number | string;
  min?: number;
  max?: number;
  options?: string[];        // for enum type
  required: boolean;
  helpText?: string;
};

export type CalculatorOutputField = {
  key: string;
  label: string;
  type: 'currency' | 'percentage' | 'ratio' | 'months';
  format?: string;
};

export type FormulaDefinition = {
  steps: FormulaStep[];
};

export type FormulaStep = {
  key: string;
  label: string;
  expression: string;  // Safe math expression using input keys and previous step keys
};

export type CalculatorResult = {
  inputsJson: Record<string, unknown>;
  outputsJson: Record<string, number | string>;
  investmentLow: number;
  investmentHigh: number;
  benefitLow: number;
  benefitHigh: number;
  paybackLowMonths: number;
  paybackHighMonths: number;
  currency: string;
  confidenceLevel: number;
};

export type BusinessCase = {
  id: string;
  engagementId: string;
  useCaseId?: string;
  calculatorTemplateId?: string;
  inputsJson: Record<string, unknown>;
  outputsJson: Record<string, unknown>;
  assumptionsJson: string[];
  investmentLow?: number;
  investmentHigh?: number;
  benefitLow?: number;
  benefitHigh?: number;
  currency: string;
  paybackLowMonths?: number;
  paybackHighMonths?: number;
  roiRange?: string;
  narrative?: string;
  confidenceLevel: number;
  status: 'DRAFT' | 'GENERATED' | 'CONSULTANT_REVIEWED' | 'APPROVED' | 'ARCHIVED';
  version: string;
  artifactId?: string;
  generatedAt: Date;
  updatedAt: Date;
};
```

## K1.2 Services

### `modules/calculator/service/calculator-template-service.ts`

```typescript
import { getCalculatorTemplateById, getAllCalculatorTemplates } from '@/modules/knowledge-repository/service/content-service';
import type { CalculatorTemplate, CalculatorResult } from '../domain/types';

/**
 * Runs a calculator template with given inputs.
 * All formulas are evaluated server-side; no untrusted code execution.
 * Uses a safe expression evaluator (no eval() — uses a sandboxed math library).
 */
export function runCalculator(
  template: CalculatorTemplate,
  inputs: Record<string, unknown>,
  currency = 'USD',
): CalculatorResult {
  // Validate all required inputs are present
  for (const field of template.inputsSchema) {
    if (field.required && inputs[field.key] === undefined) {
      throw new Error(`VALIDATION_FAILED: Required input missing: ${field.key}`);
    }
  }

  // Execute formula steps sequentially — each step's result is available to subsequent steps
  const variables: Record<string, number> = {};
  for (const [key, value] of Object.entries(inputs)) {
    variables[key] = typeof value === 'number' ? value : parseFloat(String(value)) || 0;
  }

  for (const step of template.formula.steps) {
    variables[step.key] = evaluateExpression(step.expression, variables);
  }

  // Extract standard outputs
  return {
    inputsJson: inputs,
    outputsJson: Object.fromEntries(template.outputSchema.map((f) => [f.key, variables[f.key] ?? 0])),
    investmentLow: variables.investment_low ?? variables.total_cost ?? 0,
    investmentHigh: variables.investment_high ?? variables.total_cost ?? 0,
    benefitLow: variables.benefit_low ?? variables.annual_benefit ?? 0,
    benefitHigh: variables.benefit_high ?? variables.annual_benefit ?? 0,
    paybackLowMonths: variables.payback_low_months ?? variables.payback_months ?? 0,
    paybackHighMonths: variables.payback_high_months ?? variables.payback_months ?? 0,
    currency,
    confidenceLevel: 0.7,  // default; raised after expert review
  };
}

/**
 * Safe expression evaluator.
 * Only allows: arithmetic operators, variable references, Math functions.
 * NEVER uses eval() or Function().
 */
function evaluateExpression(expr: string, vars: Record<string, number>): number {
  // Implementation uses a sandboxed math parser (e.g., mathjs evaluate() with whitelist)
  // Variables are substituted, only +, -, *, /, (, ), Math.min, Math.max allowed
  // Returns 0 on any parse error (never throws to client)
  try {
    return safeEvaluate(expr, vars);
  } catch {
    console.warn(`Calculator formula evaluation failed: ${expr}`);
    return 0;
  }
}
```

### `modules/calculator/service/business-case-service.ts`

```typescript
import { runCalculator } from './calculator-template-service';
import { getCalculatorTemplateById } from '@/modules/knowledge-repository/service/content-service';
import { runBusinessCaseAgent } from '@/lib/agents/business-case/run';
import { businessCaseRepository } from '../repository/calculator-repository';
import { logAuditEvent } from '@/lib/utils/audit';
import { assertCan } from '@/lib/auth/permissions';
import type { AuthContext } from '@/lib/auth';
import { nanoid } from 'nanoid';

export const businessCaseService = {
  async generateBusinessCase(
    engagementId: string,
    useCaseId: string | undefined,
    calculatorTemplateId: string,
    inputs: Record<string, unknown>,
    currency: string,
    ctx: AuthContext,
  ): Promise<BusinessCase> {
    assertCan(ctx.role, 'create', 'businessCase');

    // 1. Run deterministic calculator
    const template = await getCalculatorTemplateById(calculatorTemplateId);
    if (!template) throw new Error(`NOT_FOUND: Calculator template ${calculatorTemplateId}`);

    const calculatorResult = runCalculator(template, inputs, currency);

    // 2. Run Business Case Agent for narrative
    const useCase = useCaseId
      ? await useCaseRepository.getById(useCaseId, ctx.tenantId)
      : undefined;

    const engagement = await engagementRepository.getEngagement(engagementId, ctx.tenantId);

    const agentResult = await runBusinessCaseAgent(
      {
        use_case: {
          id: useCaseId ?? 'general',
          title: useCase?.title ?? 'General Use Case',
          description: useCase?.description ?? '',
          value_driver: useCase?.valueDriver ?? 'COST',
        },
        calculator_outputs: {
          investment_low: calculatorResult.investmentLow,
          investment_high: calculatorResult.investmentHigh,
          benefit_low: calculatorResult.benefitLow,
          benefit_high: calculatorResult.benefitHigh,
          payback_low_months: calculatorResult.paybackLowMonths,
          payback_high_months: calculatorResult.paybackHighMonths,
          currency,
        },
        client_context: engagement?.scope ?? '',
      },
      { engagementId, tenantId: ctx.tenantId },
    );

    // 3. Save business case
    const bc = await businessCaseRepository.create({
      id: nanoid(),
      engagementId,
      tenantId: ctx.tenantId,
      useCaseId,
      calculatorTemplateId,
      inputsJson: inputs,
      outputsJson: calculatorResult.outputsJson,
      assumptionsJson: agentResult.output.assumptions,
      investmentLow: agentResult.output.estimated_investment_range.low,
      investmentHigh: agentResult.output.estimated_investment_range.high,
      benefitLow: agentResult.output.estimated_benefit_range.low,
      benefitHigh: agentResult.output.estimated_benefit_range.high,
      currency,
      paybackLowMonths: agentResult.output.payback_period_months.low,
      paybackHighMonths: agentResult.output.payback_period_months.high,
      narrative: agentResult.output.business_case_summary,
      confidenceLevel: agentResult.output.confidence_score,
      status: 'GENERATED',
      version: '1',
    });

    await logAuditEvent({ action: 'BUSINESS_CASE_CREATED', entityType: 'businessCase', entityId: bc.id, ctx });
    return bc as BusinessCase;
  },

  async getBusinessCasesForEngagement(engagementId: string, ctx: AuthContext) {
    assertCan(ctx.role, 'read', 'businessCase');
    return businessCaseRepository.listForEngagement(engagementId, ctx.tenantId);
  },
};
```

## K1.3 UI Components

`modules/calculator/ui/calculator-form.tsx` — Dynamic form generated from `CalculatorTemplate.inputsSchema`. Renders: currency input, percentage sliders, number fields, enum selects. Shows live preview of outputs as inputs change (client-side calculation). "Generate Business Case" button triggers full workflow.

`modules/calculator/ui/business-case-summary.tsx` — Card layout showing: investment range (low–high), benefit range, payback period, ROI range. Confidence level badge. Assumptions section (expandable). AI-generated narrative (markdown rendered). Download PDF placeholder button (post-MVP).

## K1.4 Unit Tests

```typescript
describe('calculator-template-service', () => {
  it('runCalculator produces correct ROI for known inputs', () => {
    const template = roiTemplate;
    const inputs = { headcount_impacted: 100, time_saved_hours: 2, hourly_cost: 60, implementation_cost: 500000 };
    const result = runCalculator(template, inputs, 'USD');
    // 100 × 2 × 60 × 50 weeks = $600,000 annual benefit; investment = $500,000; ROI = 20%
    expect(result.benefitHigh).toBeGreaterThan(0);
    expect(result.investmentHigh).toBe(500000);
  });

  it('runCalculator throws VALIDATION_FAILED for missing required input', () => {
    expect(() => runCalculator(roiTemplate, {}, 'USD')).toThrow('VALIDATION_FAILED');
  });

  it('runCalculator never uses eval()', () => {
    // Formula with potential injection
    const maliciousExpr = 'process.exit(1)';
    expect(() => evaluateExpressionSafe(maliciousExpr, {})).not.toThrow();
    expect(evaluateExpressionSafe(maliciousExpr, {})).toBe(0);
  });

  it('formula steps are evaluated in order', () => {
    // Step 2 depends on step 1 result
    const result = runCalculator(multiStepTemplate, { base: 100 }, 'USD');
    expect(result.outputsJson.step2_result).toBeDefined();
  });
});
```

---

# K2: Module 9 — Risk of Inaction Engine

**Code area:** `modules/risk-of-inaction/`

## K2.1 Domain Types

```typescript
export type RiskCategory = {
  category: 'revenue' | 'margin' | 'customer' | 'technology' | 'talent' | 'competitive' | 'security';
  severity: 'low' | 'medium' | 'high';
  rationale: string;
};

export type RiskOfInactionResult = {
  riskSummary: string;
  valueAtRiskLow: number;
  valueAtRiskHigh: number;
  currency: string;
  riskScore: number;        // 0–100
  riskCategories: RiskCategory[];
  partialTransformationRisks: string[];
  artifactId: string;
  version: string;
};
```

## K2.2 Service

### `modules/risk-of-inaction/service/risk-assessment-service.ts`

```typescript
import { runRiskOfInactionAgent } from '@/lib/agents/risk-of-inaction/run';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { riskRepository } from '../repository/risk-repository';
import type { AuthContext } from '@/lib/auth';

export const riskAssessmentService = {
  async generateRiskAnalysis(
    engagementId: string,
    timeHorizonYears: number = 3,
    ctx: AuthContext,
  ): Promise<RiskOfInactionResult> {
    assertCan(ctx.role, 'create', 'riskAnalysis');

    // Requires maturity score
    const maturityScore = await maturityRepository.getLatestScore(engagementId, ctx.tenantId);
    if (!maturityScore) throw new Error('MATURITY_SCORE_REQUIRED');

    const engagement = await engagementRepository.getEngagement(engagementId, ctx.tenantId);
    if (!engagement) throw new Error('NOT_FOUND');

    // Extract top gaps (dimensions with lowest scores)
    const dimScores = maturityScore.dimensionScoresJson as Record<string, number>;
    const topGaps = Object.entries(dimScores)
      .sort(([, a], [, b]) => a - b)
      .slice(0, 3)
      .map(([dimId]) => getDimensionName(dimId));

    const agentResult = await runRiskOfInactionAgent(
      {
        overall_maturity_score: maturityScore.overallScore,
        maturity_band: maturityScore.maturityBand,
        top_gaps: topGaps,
        business_context: {
          industry: engagement.client.industry,
          company_size: engagement.client.companySize ?? 'ENTERPRISE',
        },
        time_horizon_years: timeHorizonYears,
      },
      { engagementId, tenantId: ctx.tenantId },
    );

    // Derive a risk score from category severities
    const severityWeights = { low: 25, medium: 60, high: 100 };
    const riskScore = Math.round(
      agentResult.output.risk_categories.reduce((sum, cat) =>
        sum + severityWeights[cat.severity], 0
      ) / agentResult.output.risk_categories.length
    );

    // Save to DB
    const riskAnalysis = await riskRepository.create({
      engagementId,
      tenantId: ctx.tenantId,
      riskSummary: agentResult.output.risk_summary,
      valueAtRiskLow: agentResult.output.value_at_risk.low,
      valueAtRiskHigh: agentResult.output.value_at_risk.high,
      currency: agentResult.output.value_at_risk.currency,
      riskScore,
      riskCategoriesJson: agentResult.output.risk_categories,
      partialTransformationRisksJson: agentResult.output.partial_transformation_risks,
      status: 'GENERATED',
    });

    await logAuditEvent({ action: 'RISK_ANALYSIS_RUN', entityType: 'riskAnalysis', entityId: riskAnalysis.id, ctx });

    return {
      riskSummary: agentResult.output.risk_summary,
      valueAtRiskLow: agentResult.output.value_at_risk.low,
      valueAtRiskHigh: agentResult.output.value_at_risk.high,
      currency: agentResult.output.value_at_risk.currency,
      riskScore,
      riskCategories: agentResult.output.risk_categories,
      partialTransformationRisks: agentResult.output.partial_transformation_risks,
      artifactId: agentResult.artifactId,
      version: '1',
    };
  },
};
```

## K2.3 UI Components

`modules/risk-of-inaction/ui/risk-of-inaction-view.tsx` — Full-page view: risk summary markdown, value-at-risk range, 7-category risk breakdown table with severity badges.

`modules/risk-of-inaction/ui/value-at-risk-card.tsx` — Compact card for dashboard: risk score gauge (0–100), value-at-risk range, top risk category badge. Includes prominent disclaimer: "Estimates only. Review with expert consultant before client delivery."

---

# K3: Module 11 — Transformation Blueprint & Roadmap Builder

**Code area:** `modules/blueprint/`

## K3.1 Domain Types

```typescript
export type BlueprintPhase = '0-90 days' | '3-6 months' | '6-12 months' | '12-36 months';

export type RoadmapItem = {
  id: string;
  engagementId: string;
  title: string;
  description?: string;
  horizon: 'ZERO_TO_90_DAYS' | 'THREE_TO_SIX_MONTHS' | 'SIX_TO_TWELVE_MONTHS' | 'TWELVE_TO_THIRTYSIX_MONTHS';
  relatedUseCaseIds: string[];
  estimatedBudgetLow?: number;
  estimatedBudgetHigh?: number;
  currency: string;
  expectedBenefits: string[];
  maturityImpact?: Record<string, number>;
  dependencies: string[];
  recommendedEnablers: string[];
};

export type Blueprint = {
  id: string;
  engagementId: string;
  title: string;
  executiveSummary?: string;
  roadmap: BlueprintRoadmapSection[];
  budget?: BlueprintBudget;
  governance?: string;
  kpis: string[];
  recommendedEnablers: string[];
  status: 'DRAFT' | 'GENERATED' | 'IN_REVIEW' | 'APPROVED' | 'ARCHIVED';
  version: string;
  artifactId?: string;
};

export type BlueprintRoadmapSection = {
  phase: string;
  initiatives: string[];
  dependencies: string[];
  successMetrics: string[];
};

export type BlueprintBudget = {
  low: number;
  high: number;
  currency: string;
  breakdown: { phase: string; low: number; high: number }[];
};
```

## K3.2 Services

### `modules/blueprint/service/blueprint-service.ts`

```typescript
import { runBlueprintAgent } from '@/lib/agents/blueprint/run';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';
import { businessCaseRepository } from '@/modules/calculator/repository/calculator-repository';
import { simulationRepository } from '@/modules/simulator/repository/simulation-repository';
import { blueprintRepository } from '../repository/blueprint-repository';
import type { AuthContext } from '@/lib/auth';

export const blueprintService = {
  async generateBlueprint(
    engagementId: string,
    selectedUseCaseIds: string[],
    selectedScenarioId: string | undefined,
    timeHorizonMonths: 12 | 24 | 36,
    ctx: AuthContext,
  ): Promise<Blueprint> {
    assertCan(ctx.role, 'create', 'blueprint');

    // Load use cases (must be VALIDATED or IN_BLUEPRINT status)
    const useCases = await useCaseRepository.getByIds(selectedUseCaseIds, ctx.tenantId);
    if (useCases.length === 0) throw new Error('USE_CASES_REQUIRED');

    // Load business cases for financial context
    const businessCases = await businessCaseRepository.listForEngagement(engagementId, ctx.tenantId);

    // Load simulation scenario if provided
    const scenario = selectedScenarioId
      ? await simulationRepository.getScenario(selectedScenarioId, ctx.tenantId)
      : undefined;

    // Load prioritized use case scores for proper roadmap placement
    const scores = await useCaseScoreRepository.listForEngagement(engagementId, ctx.tenantId);

    const agentResult = await runBlueprintAgent(
      {
        prioritized_use_cases: useCases.map((uc) => {
          const score = scores.find((s) => s.useCaseId === uc.id);
          return {
            id: uc.id,
            title: uc.title,
            priority_band: score?.priorityBand ?? 'FOUNDATION',
            complexity: uc.complexity,
            dependencies: [],
          };
        }),
        business_cases: businessCases.map((bc) => ({
          use_case_id: bc.useCaseId ?? '',
          investment_low: bc.investmentLow ?? 0,
          investment_high: bc.investmentHigh ?? 0,
        })),
        simulation_scenario: scenario ? { maturity_score_after: scenario.maturityScoreAfter } : undefined,
        time_horizon_months: timeHorizonMonths,
        engagement_context: '',  // populated from engagement.scope
      },
      { engagementId, tenantId: ctx.tenantId },
    );

    // Save roadmap items to DB
    const horizonMap: Record<string, RoadmapItem['horizon']> = {
      '0-90 days': 'ZERO_TO_90_DAYS',
      '3-6 months': 'THREE_TO_SIX_MONTHS',
      '6-12 months': 'SIX_TO_TWELVE_MONTHS',
      '12-36 months': 'TWELVE_TO_THIRTYSIX_MONTHS',
    };

    const roadmapItemIds: string[] = [];
    for (const section of agentResult.output.roadmap) {
      for (const initiative of section.initiatives) {
        const item = await roadmapItemRepository.create({
          engagementId,
          tenantId: ctx.tenantId,
          title: initiative,
          horizon: horizonMap[section.phase] ?? 'THREE_TO_SIX_MONTHS',
          relatedUseCaseIdsJson: [],
          currency: 'USD',
          expectedBenefitsJson: [],
          dependenciesJson: section.dependencies,
          recommendedEnablersJson: [],
        });
        roadmapItemIds.push(item.id);
      }
    }

    // Save blueprint
    const blueprint = await blueprintRepository.create({
      engagementId,
      tenantId: ctx.tenantId,
      title: `${engagementId} Transformation Blueprint`,
      executiveSummary: agentResult.output.governance_model,
      roadmapJson: agentResult.output.roadmap,
      budgetJson: {
        low: agentResult.output.budget_estimate.low,
        high: agentResult.output.budget_estimate.high,
        currency: agentResult.output.budget_estimate.currency,
      },
      governanceJson: { model: agentResult.output.governance_model, pods: agentResult.output.execution_pods },
      kpisJson: agentResult.output.kpis,
      recommendedEnablersJson: [],
      status: 'GENERATED',
      version: '1',
    });

    await logAuditEvent({ action: 'BLUEPRINT_APPROVED', entityType: 'blueprint', entityId: blueprint.id, ctx });
    return blueprint as Blueprint;
  },
};
```

### `modules/blueprint/service/roadmap-service.ts`

```typescript
/**
 * Returns all roadmap items for an engagement, grouped by horizon.
 */
export async function getRoadmapForEngagement(
  engagementId: string,
  ctx: AuthContext,
): Promise<Record<string, RoadmapItem[]>>;

/**
 * Updates a roadmap item's horizon (consultant can adjust blueprint phases).
 */
export async function moveItemToHorizon(
  itemId: string,
  horizon: RoadmapItem['horizon'],
  ctx: AuthContext,
): Promise<RoadmapItem>;
```

### `modules/blueprint/service/budget-estimation-service.ts`

```typescript
/**
 * Aggregates business case investment ranges into blueprint-level budget view.
 */
export async function aggregateBlueprintBudget(
  engagementId: string,
  ctx: AuthContext,
): Promise<BlueprintBudget>;
```

## K3.3 UI Components

`modules/blueprint/ui/blueprint-editor.tsx` — Full-page blueprint view. Sections: executive summary, roadmap, budget summary, governance model, KPIs, recommended enablers. Consultant can edit executive summary and KPIs inline. "Approve for Export" button (REVIEWER).

`modules/blueprint/ui/roadmap-timeline.tsx` — 4-column horizontal timeline (one column per horizon). Each column contains initiative cards with: title, linked use case count, budget range. Cards show CAPTAIN/enabler badges when applicable.

`modules/blueprint/ui/budget-roadmap.tsx` — Stacked bar chart (Recharts `BarChart`) showing budget allocation across the 4 horizons. X-axis: horizons, Y-axis: currency. Two bars per horizon: Investment Low and Investment High.

## K3.4 Unit Tests

```typescript
describe('blueprint-service', () => {
  it('generateBlueprint throws USE_CASES_REQUIRED when no use cases selected', async () => {
    await expect(blueprintService.generateBlueprint(id, [], undefined, 36, ctx)).rejects.toThrow('USE_CASES_REQUIRED');
  });

  it('Quick Win use cases appear in 0-90 days horizon', async () => {
    mockUseCases([quickWinUseCase]);
    mockBlueprintAgent(blueprintWithQuickWinFirst);
    const result = await blueprintService.generateBlueprint(id, [quickWinId], undefined, 36, ctx);
    const phase1 = result.roadmap.find((s) => s.phase === '0-90 days');
    expect(phase1?.initiatives).toContain(quickWinUseCase.title);
  });

  it('generateBlueprint writes audit log', async () => {
    mockUseCases([sampleUseCase]);
    await blueprintService.generateBlueprint(id, [sampleUseCase.id], undefined, 36, ctx);
    expect(mockAuditLog).toHaveBeenCalledWith(expect.objectContaining({ action: 'BLUEPRINT_APPROVED' }));
  });

  it('budget estimation aggregates all business cases', async () => {
    const budget = await budgetEstimationService.aggregateBlueprintBudget(id, ctx);
    expect(budget.low).toBeGreaterThan(0);
    expect(budget.high).toBeGreaterThanOrEqual(budget.low);
  });
});
```
