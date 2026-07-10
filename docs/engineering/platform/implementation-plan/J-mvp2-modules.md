# Section J — MVP 2 Module Build Specifications

**MVP 2 modules:** Use Case Discovery (M5), Hotspots & Whitespaces (M6), Prioritization (M7)  
**Prerequisites:** MVP 1 complete — maturity score must exist before discovery modules run

---

# J1: Module 5 — Use Case Discovery & Value Chain Mapping

**Code area:** `modules/use-case-discovery/`

## J1.1 Domain Types

```typescript
// modules/use-case-discovery/domain/types.ts

export type ValueChainMap = {
  id: string;
  industry: string;
  companyType: string;
  stages: ValueChainStage[];
  version: string;
};

export type ValueChainStage = {
  id: string;
  name: string;
  description: string;
  functions: string[];
};

export type UseCaseTemplate = {
  id: string;
  title: string;
  description: string;
  industry: string;
  valueChainStage: string;
  businessFunction: string;
  aiPattern: AiPattern;
  valueDriver: ValueDriver;
  complexity: Complexity;
  dataRequirements: string[];
  recommendedEnablers: string[];
  valueHypothesis?: string;
  version: string;
};

export type AiPattern = 'COPILOT' | 'AGENT' | 'AUTOMATION' | 'ANALYTICS' | 'KNOWLEDGE_INTELLIGENCE' | 'SIMULATION';
export type ValueDriver = 'REVENUE' | 'COST' | 'PRODUCTIVITY' | 'EXPERIENCE' | 'RISK' | 'SPEED';
export type Complexity = 'LOW' | 'MEDIUM' | 'HIGH';

export type UseCaseDiscoveryResult = {
  useCases: GeneratedUseCase[];
  artifactId: string;
  assumptionsCount: number;
  evidenceRefs: string[];
};

export type GeneratedUseCase = {
  title: string;
  businessFunction: string;
  painPointSolved: string;
  aiPattern: AiPattern;
  valueDriver: ValueDriver;
  complexity: Complexity;
  dataRequirements: string[];
  recommendedEnablers: string[];
  valueChainStage: string;
  evidenceRefs: string[];
  confidenceScore: number;
};
```

## J1.2 Zod Schemas (`modules/use-case-discovery/domain/schema.ts`)

```typescript
import { z } from 'zod';

export const GenerateUseCasesSchema = z.object({
  focusStages: z.array(z.string()).optional(),  // if empty, use all value chain stages
  prioritizeGaps: z.boolean().default(true),   // use maturity gaps as primary signal
  useWorkshopNotes: z.boolean().default(true),
  maxUseCases: z.number().int().min(5).max(30).default(15),
});

export const ValidateUseCaseSchema = z.object({
  useCaseId: z.string(),
  status: z.enum(['VALIDATED', 'REJECTED']),
  reviewNotes: z.string().max(2000).optional(),
});
```

## J1.3 Services

### `modules/use-case-discovery/service/value-chain-service.ts`

```typescript
import { getValueChainMap } from '@/modules/knowledge-repository/service/content-service';
import type { ValueChainMap, ValueChainStage } from '../domain/types';

/**
 * Retrieves the value chain map for a given industry + company type.
 * Falls back to generic enterprise map if specific map not found.
 */
export async function getValueChainForEngagement(
  industry: string,
  companySize: string,
): Promise<ValueChainMap> {
  const map = await getValueChainMap(industry, deriveCompanyType(companySize));
  if (!map) {
    const fallback = await getValueChainMap('OTHER', 'ENTERPRISE');
    if (!fallback) throw new Error('No value chain map found for industry: ' + industry);
    return { ...fallback, industry };
  }
  return map;
}

function deriveCompanyType(companySize: string): string {
  if (['STARTUP', 'SMB'].includes(companySize)) return 'STARTUP';
  if (companySize === 'MID_MARKET') return 'SMB';
  return 'ENTERPRISE';
}

/**
 * Returns all value chain stages as flat list for agent input.
 */
export function flattenStages(map: ValueChainMap): ValueChainStage[] {
  return map.stages;
}
```

### `modules/use-case-discovery/service/use-case-template-service.ts`

```typescript
/**
 * Library lookup — returns matching templates for a given industry + value chain stage.
 * Used for pre-populating suggestions before AI generation.
 */
export async function getTemplateSuggestions(
  industry: string,
  valueChainStage?: string,
): Promise<UseCaseTemplate[]>;

/**
 * Applies template to engagement context — fills in client-specific details.
 */
export function instantiateTemplate(
  template: UseCaseTemplate,
  engagementContext: { clientName: string; industry: string },
): GeneratedUseCase;
```

### `modules/use-case-discovery/service/use-case-discovery-service.ts`

```typescript
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { getValueChainForEngagement, flattenStages } from './value-chain-service';
import { runUseCaseDiscoveryAgent } from '@/lib/agents/use-case-discovery/run';
import { useCaseRepository } from '../repository/use-case-repository';
import { logAuditEvent } from '@/lib/utils/audit';
import { assertCan } from '@/lib/auth/permissions';
import type { AuthContext } from '@/lib/auth';
import type { z } from 'zod';
import type { GenerateUseCasesSchema } from '../domain/schema';

export const useCaseDiscoveryService = {
  /**
   * Main entry point — called by the /generate-use-cases API.
   * Workflow: load context → run agent → save use cases → return artifact
   */
  async generateUseCases(
    engagementId: string,
    options: z.infer<typeof GenerateUseCasesSchema>,
    ctx: AuthContext,
  ): Promise<UseCaseDiscoveryResult> {
    assertCan(ctx.role, 'create', 'useCase');

    // 1. Load engagement context
    const engagement = await engagementRepository.getEngagement(engagementId, ctx.tenantId);
    if (!engagement) throw new Error('NOT_FOUND');

    // 2. Load latest maturity score for gap analysis
    const maturityScore = await maturityRepository.getLatestScore(engagementId, ctx.tenantId);
    if (!maturityScore) throw new Error('MATURITY_SCORE_REQUIRED: Run assessment and calculate maturity score first');

    // 3. Load value chain map
    const valueChainMap = await getValueChainForEngagement(
      engagement.client.industry,
      engagement.client.companySize ?? 'ENTERPRISE',
    );
    const stages = options.focusStages?.length
      ? valueChainMap.stages.filter((s) => options.focusStages!.includes(s.id))
      : valueChainMap.stages;

    // 4. Load pain points from workshop synthesis
    const painPoints = options.useWorkshopNotes
      ? await painPointRepository.listForEngagement(engagementId, ctx.tenantId)
      : [];

    // 5. Build maturity gaps input
    const maturityGaps = Object.entries(maturityScore.dimensionScoresJson)
      .map(([dimId, score]) => ({
        dimension_id: dimId,
        dimension_name: getDimensionName(dimId),
        score: score as number,
        significance: score < 40 ? 'high' : score < 60 ? 'medium' : 'low',
      }))
      .filter((g) => g.significance !== 'low');

    // 6. Run Use Case Discovery Agent
    const agentResult = await runUseCaseDiscoveryAgent(
      {
        industry: engagement.client.industry,
        value_chain_stages: stages,
        maturity_gaps: maturityGaps,
        pain_points: painPoints.map((p) => ({
          title: p.title,
          severity: p.severity as any,
          business_function: p.businessFunction ?? undefined,
        })),
        business_objectives: engagement.objectivesJson,
        available_enablers: ['CAPTAIN', 'AWS SageMaker', 'Azure AI', 'Google Vertex AI', 'Hugging Face', 'OpenAI', 'Anthropic', 'Databricks', 'Snowflake'],
      },
      { engagementId, tenantId: ctx.tenantId },
    );

    // 7. Save use cases to DB
    const savedUseCases = await Promise.all(
      agentResult.output.use_cases.slice(0, options.maxUseCases).map((uc) =>
        useCaseRepository.create({
          engagementId,
          tenantId: ctx.tenantId,
          title: uc.title,
          description: uc.problem_solved,
          businessFunction: uc.business_function,
          valueChainStage: uc.value_chain_stage,
          aiPattern: uc.ai_pattern,
          valueDriver: uc.value_driver,
          complexity: uc.complexity,
          painPoint: uc.problem_solved,
          dataRequirementsJson: uc.data_requirements,
          recommendedEnablersJson: uc.recommended_enablers,
          evidenceRefsJson: uc.evidence_refs,
          status: 'GENERATED',
          source: 'AI_GENERATED',
        }),
      ),
    );

    await logAuditEvent({ action: 'USE_CASE_CREATED', entityType: 'engagement', entityId: engagementId, ctx, after: { count: savedUseCases.length } });

    return {
      useCases: agentResult.output.use_cases,
      artifactId: agentResult.artifactId,
      assumptionsCount: agentResult.output.assumptions.length,
      evidenceRefs: savedUseCases.flatMap((uc) => uc.evidenceRefsJson),
    };
  },

  /**
   * Validate or reject an AI-generated use case.
   * CONSULTANT marks it as VALIDATED before it can be scored/prioritized.
   */
  async validateUseCase(
    useCaseId: string,
    status: 'VALIDATED' | 'REJECTED',
    ctx: AuthContext,
  ): Promise<void> {
    assertCan(ctx.role, 'update', 'useCase');
    await useCaseRepository.updateStatus(useCaseId, ctx.tenantId, status);
    await logAuditEvent({ action: 'USE_CASE_VALIDATED', entityType: 'useCase', entityId: useCaseId, ctx });
  },
};
```

## J1.4 Repository (`modules/use-case-discovery/repository/use-case-repository.ts`)

```typescript
import { getDb } from '@/lib/db';
import { useCases } from '@/db/schema';
import { and, eq, inArray } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import type { AuthContext } from '@/lib/auth';

export const useCaseRepository = {
  async create(data: Omit<typeof useCases.$inferInsert, 'id' | 'createdAt' | 'updatedAt'>) {
    const db = getDb();
    const [uc] = await db.insert(useCases).values({ id: nanoid(), ...data }).returning();
    return uc!;
  },

  async listForEngagement(engagementId: string, tenantId: string, filters?: { status?: string }) {
    const db = getDb();
    const conditions = [
      eq(useCases.engagementId, engagementId),
      eq(useCases.tenantId, tenantId),
    ];
    if (filters?.status) conditions.push(eq(useCases.status, filters.status as any));
    return db.select().from(useCases).where(and(...conditions));
  },

  async updateStatus(id: string, tenantId: string, status: 'VALIDATED' | 'REJECTED' | 'IN_BLUEPRINT') {
    const db = getDb();
    await db.update(useCases)
      .set({ status: status as any, updatedAt: new Date() })
      .where(and(eq(useCases.id, id), eq(useCases.tenantId, tenantId)));
  },

  async getByIds(ids: string[], tenantId: string) {
    const db = getDb();
    return db.select().from(useCases)
      .where(and(inArray(useCases.id, ids), eq(useCases.tenantId, tenantId)));
  },
};
```

## J1.5 UI Components

`modules/use-case-discovery/ui/value-chain-map.tsx` — Visual representation of the value chain map for the client's industry. Horizontal stage flow diagram built with CSS flexbox + Tailwind. Each stage is clickable to filter the use case list below.

`modules/use-case-discovery/ui/use-case-list.tsx` — Data table of all use cases for the engagement. Columns: title, business function, AI pattern badge, value driver, complexity badge, status badge. Filters: value chain stage, AI pattern, status. Row actions: validate, reject, view details.

## J1.6 Unit Tests

```typescript
describe('use-case-discovery-service', () => {
  it('generateUseCases requires maturity score to exist', async () => {
    mockMaturityScore(null);
    await expect(useCaseDiscoveryService.generateUseCases(id, {}, ctx)).rejects.toThrow('MATURITY_SCORE_REQUIRED');
  });

  it('generateUseCases saves use cases to DB', async () => {
    mockMaturityScore(sampleScore);
    mockAgentResponse(sampleUseCases);
    const result = await useCaseDiscoveryService.generateUseCases(id, {}, ctx);
    expect(result.useCases).toHaveLength(sampleUseCases.use_cases.length);
    expect(mockUseCaseCreate).toHaveBeenCalledTimes(sampleUseCases.use_cases.length);
  });

  it('validateUseCase updates status', async () => {
    await useCaseDiscoveryService.validateUseCase(ucId, 'VALIDATED', ctx);
    expect(mockUpdateStatus).toHaveBeenCalledWith(ucId, ctx.tenantId, 'VALIDATED');
  });

  it('generateUseCases requires CONSULTANT+ permission', async () => {
    const viewerCtx = mockAuthContext('VIEWER');
    await expect(useCaseDiscoveryService.generateUseCases(id, {}, viewerCtx)).rejects.toThrow('FORBIDDEN');
  });
});
```

---

# J2: Module 6 — Hotspots & Whitespaces Mapping

**Code area:** `modules/hotspots-whitespaces/`

## J2.1 Domain Types

```typescript
export type Hotspot = {
  name: string;
  valueLeak: string;
  severity: 'low' | 'medium' | 'high';
  businessFunctions: string[];
  evidenceRefs: string[];
};

export type Whitespace = {
  name: string;
  growthAngle: string;
  strategicRelevance: 'low' | 'medium' | 'high';
};

export type HeatmapPoint = {
  area: string;
  pain: number;           // 0–100: higher = more pain
  futureValue: number;    // 0–100: higher = more opportunity
};

export type HotspotsAnalysis = {
  hotspots: Hotspot[];
  whitespaces: Whitespace[];
  heatmap: HeatmapPoint[];
  artifactId: string;
};
```

## J2.2 Services

### `modules/hotspots-whitespaces/service/hotspot-service.ts`

```typescript
import { runHotspotsWhitespacesAgent } from '@/lib/agents/hotspots-whitespaces/run';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { aiArtifactRepository } from '@/modules/expert-audit/repository/review-repository';
import type { AuthContext } from '@/lib/auth';

export const hotspotService = {
  async generateHotspotsAnalysis(
    engagementId: string,
    ctx: AuthContext,
  ): Promise<HotspotsAnalysis> {
    assertCan(ctx.role, 'create', 'aiArtifact');

    const [useCases, maturityScore, painPoints] = await Promise.all([
      useCaseRepository.listForEngagement(engagementId, ctx.tenantId, { status: 'VALIDATED' }),
      maturityRepository.getLatestScore(engagementId, ctx.tenantId),
      painPointRepository.listForEngagement(engagementId, ctx.tenantId),
    ]);

    if (!maturityScore) throw new Error('MATURITY_SCORE_REQUIRED');
    if (useCases.length === 0) throw new Error('USE_CASES_REQUIRED: Validate at least 5 use cases first');

    const agentResult = await runHotspotsWhitespacesAgent(
      {
        use_cases: useCases.map((uc) => ({
          id: uc.id,
          value_chain_stage: uc.valueChainStage,
          value_driver: uc.valueDriver,
          complexity: uc.complexity,
        })),
        pain_points: painPoints.map((p) => ({
          business_function: p.businessFunction ?? '',
          severity: p.severity,
        })),
        maturity_scores: maturityScore.dimensionScoresJson as Record<string, number>,
        industry: ctx.tenantId,  // will be replaced with actual industry from engagement
      },
      { engagementId, tenantId: ctx.tenantId },
    );

    return {
      hotspots: agentResult.output.hotspots.map((h) => ({
        name: h.name,
        valueLeak: h.value_leakage,
        severity: h.severity,
        businessFunctions: [],
        evidenceRefs: [],
      })),
      whitespaces: agentResult.output.whitespaces.map((w) => ({
        name: w.name,
        growthAngle: w.growth_angle,
        strategicRelevance: w.strategic_relevance,
      })),
      heatmap: agentResult.output.heatmap,
      artifactId: agentResult.artifactId,
    };
  },

  async getLatestAnalysis(engagementId: string, ctx: AuthContext): Promise<HotspotsAnalysis | null> {
    // Returns latest APPROVED hotspots artifact, or null if none exists
    const artifact = await aiArtifactRepository.getLatestApproved(engagementId, 'HOTSPOTS_WHITESPACES', ctx.tenantId);
    if (!artifact) return null;
    const output = artifact.outputJson as Record<string, unknown>;
    return {
      hotspots: output.hotspots as Hotspot[],
      whitespaces: output.whitespaces as Whitespace[],
      heatmap: output.heatmap as HeatmapPoint[],
      artifactId: artifact.id,
    };
  },
};
```

## J2.3 UI Components

`modules/hotspots-whitespaces/ui/hotspot-heatmap.tsx` — Recharts `ScatterChart` with:
- X-axis: "Pain Level" (0–100)
- Y-axis: "Future Value" (0–100)
- Each data point plotted by area name
- Quadrants labeled: Q1 (Low pain, Low value) → "Monitor"; Q2 (Low pain, High value) → "Grow"; Q3 (High pain, Low value) → "Fix"; Q4 (High pain, High value) → "Transform"
- Color coding by severity

`modules/hotspots-whitespaces/ui/whitespace-map.tsx` — Card grid of whitespace opportunities with strategic relevance badges.

---

# J3: Module 7 — Prioritization & Portfolio Management

**Code area:** `modules/prioritization/`

## J3.1 Domain Types

```typescript
export type UseCaseScoringCriteria = {
  businessValue: number;       // 1–10
  revenueImpact: number;       // 1–10
  costReduction: number;       // 1–10
  marginImprovement: number;   // 1–10
  customerImpact: number;      // 1–10
  strategicImportance: number; // 1–10
  dataReadiness: number;       // 1–10
  techReadiness: number;       // 1–10
  executionComplexity: number; // 1–10
  risk: number;                // 1–10
  timeToValue: number;         // 1–10
};

export type ScoringWeights = {
  businessValue: number;
  revenueImpact: number;
  costReduction: number;
  marginImprovement: number;
  customerImpact: number;
  strategicImportance: number;
  dataReadiness: number;
  techReadiness: number;
  executionComplexity: number;
  risk: number;
  timeToValue: number;
};

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  businessValue: 0.15,
  revenueImpact: 0.12,
  costReduction: 0.10,
  marginImprovement: 0.08,
  customerImpact: 0.10,
  strategicImportance: 0.10,
  dataReadiness: 0.10,
  techReadiness: 0.08,
  executionComplexity: 0.08,  // inverted: higher complexity = lower score
  risk: 0.05,                 // inverted: higher risk = lower score
  timeToValue: 0.04,
};

export type PriorityBand = 'QUICK_WIN' | 'STRATEGIC_BET' | 'FOUNDATION' | 'DEFER';

export type ScoredUseCase = {
  useCaseId: string;
  title: string;
  weightedScore: number;
  priorityBand: PriorityBand;
  rationale: string;
  scores: UseCaseScoringCriteria;
};

export type PriorityPortfolio = {
  scoredUseCases: ScoredUseCase[];
  portfolioNarrative: string;
  artifactId: string;
  quickWins: ScoredUseCase[];
  strategicBets: ScoredUseCase[];
  foundations: ScoredUseCase[];
  deferred: ScoredUseCase[];
};
```

## J3.2 Services

### `modules/prioritization/service/prioritization-service.ts`

```typescript
import { runPrioritizationAgent } from '@/lib/agents/prioritization/run';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';
import { useCaseScoreRepository } from '../repository/prioritization-repository';
import { DEFAULT_SCORING_WEIGHTS } from '../domain/types';
import type { AuthContext } from '@/lib/auth';

export const prioritizationService = {
  /**
   * Scores a single use case deterministically.
   * Returns a weighted score (0–100) and priority band.
   * Called by the Use Case Score API.
   */
  async scoreUseCase(
    useCaseId: string,
    criteria: UseCaseScoringCriteria,
    ctx: AuthContext,
    weights: Partial<ScoringWeights> = {},
  ): Promise<ScoredUseCase> {
    assertCan(ctx.role, 'create', 'useCaseScore');

    const effectiveWeights = { ...DEFAULT_SCORING_WEIGHTS, ...weights };

    // Note: executionComplexity and risk are inverted (lower is better)
    const score =
      criteria.businessValue * effectiveWeights.businessValue +
      criteria.revenueImpact * effectiveWeights.revenueImpact +
      criteria.costReduction * effectiveWeights.costReduction +
      criteria.marginImprovement * effectiveWeights.marginImprovement +
      criteria.customerImpact * effectiveWeights.customerImpact +
      criteria.strategicImportance * effectiveWeights.strategicImportance +
      criteria.dataReadiness * effectiveWeights.dataReadiness +
      criteria.techReadiness * effectiveWeights.techReadiness +
      (11 - criteria.executionComplexity) * effectiveWeights.executionComplexity +  // inverted
      (11 - criteria.risk) * effectiveWeights.risk +                                  // inverted
      criteria.timeToValue * effectiveWeights.timeToValue;

    // Normalize to 0–100
    const weightedScore = Math.round(score * 10 * 100) / 100;
    const priorityBand = assignPriorityBand(weightedScore, criteria);

    // Persist to DB
    await useCaseScoreRepository.upsert({
      useCaseId,
      tenantId: ctx.tenantId,
      ...criteria,
      weightedScore,
      priorityBand,
    });

    const uc = await useCaseRepository.getById(useCaseId, ctx.tenantId);
    return { useCaseId, title: uc?.title ?? '', weightedScore, priorityBand, rationale: '', scores: criteria };
  },

  /**
   * Runs the Prioritization Agent for narrative rationale across the portfolio.
   * Called after all use cases have been scored.
   */
  async generatePortfolioNarrative(
    engagementId: string,
    ctx: AuthContext,
  ): Promise<PriorityPortfolio> {
    assertCan(ctx.role, 'create', 'aiArtifact');

    const scoredUseCases = await useCaseScoreRepository.listForEngagement(engagementId, ctx.tenantId);
    if (scoredUseCases.length === 0) throw new Error('USE_CASE_SCORES_REQUIRED');

    const engagement = await engagementRepository.getEngagement(engagementId, ctx.tenantId);

    const agentResult = await runPrioritizationAgent(
      {
        scored_use_cases: scoredUseCases.map((s) => ({
          use_case_id: s.useCaseId,
          title: s.title,
          weighted_score: s.weightedScore,
          priority_band: s.priorityBand,
          scores: s.scores,
        })),
        engagement_context: engagement?.scope ?? '',
        strategic_priorities: engagement?.objectivesJson ?? [],
      },
      { engagementId, tenantId: ctx.tenantId },
    );

    const rankedCases = agentResult.output.ranked_use_cases;
    const enriched = scoredUseCases.map((suc) => {
      const ranked = rankedCases.find((r) => r.use_case_id === suc.useCaseId);
      return { ...suc, rationale: ranked?.rationale ?? '' };
    }).sort((a, b) => b.weightedScore - a.weightedScore);

    return {
      scoredUseCases: enriched,
      portfolioNarrative: agentResult.output.portfolio_narrative,
      artifactId: agentResult.artifactId,
      quickWins: enriched.filter((uc) => uc.priorityBand === 'QUICK_WIN'),
      strategicBets: enriched.filter((uc) => uc.priorityBand === 'STRATEGIC_BET'),
      foundations: enriched.filter((uc) => uc.priorityBand === 'FOUNDATION'),
      deferred: enriched.filter((uc) => uc.priorityBand === 'DEFER'),
    };
  },
};

function assignPriorityBand(score: number, criteria: UseCaseScoringCriteria): PriorityBand {
  const complexityOk = criteria.executionComplexity <= 5;
  const dataReady = criteria.dataReadiness >= 6;
  const valueHigh = criteria.businessValue >= 7;

  if (score >= 70 && complexityOk && dataReady) return 'QUICK_WIN';
  if (score >= 60 && valueHigh) return 'STRATEGIC_BET';
  if (score >= 40 && !complexityOk) return 'FOUNDATION';
  return 'DEFER';
}
```

## J3.3 UI Components

`modules/prioritization/ui/priority-matrix.tsx` — Recharts `ScatterChart` (Value vs Complexity axis) with color-coded quadrant fills. Each bubble = one use case, sized by strategic importance score.

`modules/prioritization/ui/use-case-portfolio.tsx` — 4-column kanban view (Quick Wins, Strategic Bets, Foundations, Deferred). Each card shows: title, weighted score, key value driver badge, data readiness indicator. Drag-and-drop not required in MVP — status changes are explicit.

## J3.4 Unit Tests

```typescript
describe('prioritization-service', () => {
  it('scoreUseCase calculates correct weighted score', () => {
    const criteria = { businessValue: 9, revenueImpact: 8, costReduction: 7, marginImprovement: 6,
      customerImpact: 8, strategicImportance: 9, dataReadiness: 8, techReadiness: 7,
      executionComplexity: 3, risk: 2, timeToValue: 9 };
    const result = scoreUseCaseSync(criteria, DEFAULT_SCORING_WEIGHTS);
    expect(result.weightedScore).toBeGreaterThan(70);
    expect(result.priorityBand).toBe('QUICK_WIN');
  });

  it('high complexity use case becomes FOUNDATION even with high value', () => {
    const criteria = { ...highValueCriteria, executionComplexity: 9 };
    const result = scoreUseCaseSync(criteria, DEFAULT_SCORING_WEIGHTS);
    expect(result.priorityBand).toBe('FOUNDATION');
  });

  it('DEFER band for low-scoring use case', () => {
    const criteria = { businessValue: 3, revenueImpact: 2, costReduction: 2, marginImprovement: 2,
      customerImpact: 3, strategicImportance: 2, dataReadiness: 3, techReadiness: 3,
      executionComplexity: 8, risk: 7, timeToValue: 3 };
    const result = scoreUseCaseSync(criteria, DEFAULT_SCORING_WEIGHTS);
    expect(result.priorityBand).toBe('DEFER');
  });

  it('scoring weights sum to 1.0', () => {
    const sum = Object.values(DEFAULT_SCORING_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1.0, 5);
  });

  it('scoreUseCase requires CONSULTANT+ permission', async () => {
    const viewerCtx = mockAuthContext('VIEWER');
    await expect(prioritizationService.scoreUseCase(id, criteria, viewerCtx)).rejects.toThrow('FORBIDDEN');
  });
});
```
