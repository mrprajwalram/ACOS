# Section L — MVP 4: Transformation Simulator

**Code area:** `modules/simulator/`  
**Prerequisites:** Blueprint exists; roadmap items with `maturity_impact_json` populated  
**Core principle:** Deterministic uplift calculation first, AI narrative second.

---

## L.1 Domain Types (`modules/simulator/domain/types.ts`)

```typescript
export type SimulationInput = {
  scenarioName: string;
  selectedInitiativeIds: string[];
  timeHorizonMonths?: number;
};

export type SimulationUpliftResult = {
  maturityScoreBefore: number;
  maturityBandBefore: string;
  maturityScoreAfter: number;
  maturityBandAfter: string;
  dimensionUpliftJson: Record<string, { before: number; after: number; uplift: number }>;
  initiatives: SimulatedInitiative[];
};

export type SimulatedInitiative = {
  id: string;
  title: string;
  maturityImpact: Record<string, number>;
  estimatedBudgetLow: number;
  estimatedBudgetHigh: number;
  expectedBenefits: string[];
};

export type SimulationScenario = {
  id: string;
  engagementId: string;
  name: string;
  selectedInitiativesJson: string[];
  maturityScoreBefore: number;
  maturityScoreAfter: number;
  expectedOutcomesJson: SimulationOutcome[];
  operatingModelChangesJson: string[];
  risksReducedJson: string[];
  costBenefitSummaryJson?: Record<string, unknown>;
  narrative?: string;
  artifactId?: string;
  createdAt: Date;
};

export type SimulationOutcome = {
  metric: string;
  direction: 'increase' | 'decrease';
  estimatedRange: string;
};

export type BeforeAfterComparison = {
  before: MaturitySnapshot;
  after: MaturitySnapshot;
  dimensionChanges: DimensionChange[];
};

export type MaturitySnapshot = {
  overallScore: number;
  maturityBand: string;
  dimensionScores: Record<string, number>;
};

export type DimensionChange = {
  dimensionId: string;
  dimensionName: string;
  scoreBefore: number;
  scoreAfter: number;
  uplift: number;
};
```

## L.2 Zod Schemas (`modules/simulator/domain/schema.ts`)

```typescript
import { z } from 'zod';

export const CreateSimulationScenarioSchema = z.object({
  name: z.string().min(2).max(200),
  selectedInitiativeIds: z.array(z.string()).min(1).max(20),
  timeHorizonMonths: z.number().int().min(3).max(60).optional(),
});
```

## L.3 Repository (`modules/simulator/repository/simulation-repository.ts`)

```typescript
import { getDb } from '@/lib/db';
import { simulationScenarios, roadmapItems } from '@/db/schema';
import { and, eq, inArray } from 'drizzle-orm';
import { nanoid } from 'nanoid';

export const simulationRepository = {
  async createScenario(
    data: Omit<typeof simulationScenarios.$inferInsert, 'id' | 'createdAt'>,
  ) {
    const db = getDb();
    const [s] = await db.insert(simulationScenarios).values({ id: nanoid(), ...data }).returning();
    return s!;
  },

  async listScenariosForEngagement(engagementId: string, tenantId: string) {
    const db = getDb();
    return db.select().from(simulationScenarios)
      .where(and(
        eq(simulationScenarios.engagementId, engagementId),
        eq(simulationScenarios.tenantId, tenantId),
      ));
  },

  async getScenario(id: string, tenantId: string) {
    const db = getDb();
    return db.query.simulationScenarios.findFirst({
      where: and(eq(simulationScenarios.id, id), eq(simulationScenarios.tenantId, tenantId)),
    });
  },

  async getInitiativesByIds(ids: string[], tenantId: string) {
    const db = getDb();
    return db.select().from(roadmapItems)
      .where(and(inArray(roadmapItems.id, ids), eq(roadmapItems.tenantId, tenantId)));
  },
};
```

## L.4 `modules/simulator/service/simulation-service.ts` — Full Implementation

```typescript
import { simulationRepository } from '../repository/simulation-repository';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { runSimulationAgent } from '@/lib/agents/simulation/run';
import { logAuditEvent } from '@/lib/utils/audit';
import { assertCan } from '@/lib/auth/permissions';
import type { AuthContext } from '@/lib/auth';
import type { z } from 'zod';
import type { CreateSimulationScenarioSchema } from '../domain/schema';

export const simulationService = {
  /**
   * Deterministic uplift calculation.
   * Each selected roadmap item has maturity_impact_json = { dimensionId: upliftPoints }.
   * Score after = clamp(0, 100, score before + sum of uplifts for each dimension).
   * This is called BEFORE the AI narrative agent.
   */
  async calculateUplift(
    engagementId: string,
    selectedInitiativeIds: string[],
    tenantId: string,
  ): Promise<SimulationUpliftResult> {
    const maturityScore = await maturityRepository.getLatestScore(engagementId, tenantId);
    if (!maturityScore) throw new Error('MATURITY_SCORE_REQUIRED');

    const initiatives = await simulationRepository.getInitiativesByIds(selectedInitiativeIds, tenantId);
    const currentScores = maturityScore.dimensionScoresJson as Record<string, number>;

    // Accumulate all uplifts from selected initiatives
    const uplifts: Record<string, number> = {};
    for (const initiative of initiatives) {
      const impact = initiative.maturityImpactJson as Record<string, number> | null ?? {};
      for (const [dimId, uplift] of Object.entries(impact)) {
        uplifts[dimId] = (uplifts[dimId] ?? 0) + uplift;
      }
    }

    // Apply uplifts to current scores (clamped 0–100)
    const newDimScores: Record<string, number> = {};
    const dimensionUpliftJson: Record<string, { before: number; after: number; uplift: number }> = {};

    for (const [dimId, beforeScore] of Object.entries(currentScores)) {
      const uplift = uplifts[dimId] ?? 0;
      const afterScore = Math.min(100, Math.max(0, beforeScore + uplift));
      newDimScores[dimId] = afterScore;
      dimensionUpliftJson[dimId] = { before: beforeScore, after: afterScore, uplift };
    }

    // Recalculate overall score using same dimension weights
    const dimensions = await maturityDimensionRepository.getAll();
    const totalWeight = dimensions.reduce((sum, d) => sum + d.weight, 0);
    const maturityScoreAfter = Math.round(
      dimensions.reduce((sum, d) => sum + (newDimScores[d.id] ?? 0) * d.weight, 0)
      / totalWeight * 100
    ) / 100;

    return {
      maturityScoreBefore: maturityScore.overallScore,
      maturityBandBefore: maturityScore.maturityBand,
      maturityScoreAfter,
      maturityBandAfter: assignMaturityBand(maturityScoreAfter),
      dimensionUpliftJson,
      initiatives: initiatives.map((i) => ({
        id: i.id,
        title: i.title,
        maturityImpact: (i.maturityImpactJson as Record<string, number>) ?? {},
        estimatedBudgetLow: i.estimatedBudgetLow ?? 0,
        estimatedBudgetHigh: i.estimatedBudgetHigh ?? 0,
        expectedBenefits: i.expectedBenefitsJson ?? [],
      })),
    };
  },

  /**
   * Full scenario creation: deterministic calculation + AI narrative + persist.
   */
  async createScenario(
    engagementId: string,
    input: z.infer<typeof CreateSimulationScenarioSchema>,
    ctx: AuthContext,
  ): Promise<SimulationScenario> {
    assertCan(ctx.role, 'create', 'simulationScenario');

    // 1. Deterministic calculation
    const uplift = await this.calculateUplift(engagementId, input.selectedInitiativeIds, ctx.tenantId);

    // 2. AI narrative (does NOT change scores — receives pre-calculated results)
    const agentResult = await runSimulationAgent(
      {
        scenario_name: input.scenarioName,
        selected_initiatives: uplift.initiatives,
        maturity_score_before: uplift.maturityScoreBefore,
        maturity_score_after: uplift.maturityScoreAfter,
        engagement_context: '',  // populated from engagement record
      },
      { engagementId, tenantId: ctx.tenantId },
    );

    // 3. Persist scenario
    const scenario = await simulationRepository.createScenario({
      engagementId,
      tenantId: ctx.tenantId,
      name: input.scenarioName,
      selectedInitiativesJson: input.selectedInitiativeIds,
      maturityScoreBefore: uplift.maturityScoreBefore,
      maturityScoreAfter: uplift.maturityScoreAfter,
      expectedOutcomesJson: agentResult.output.expected_outcomes,
      operatingModelChangesJson: agentResult.output.operating_model_changes,
      risksReducedJson: agentResult.output.risks_reduced,
      createdBy: ctx.userId,
    });

    await logAuditEvent({ action: 'SIMULATION_CREATED', entityType: 'simulationScenario', entityId: scenario.id, ctx });
    return { ...scenario, narrative: agentResult.output.narrative, artifactId: agentResult.artifactId };
  },

  async listScenarios(engagementId: string, ctx: AuthContext): Promise<SimulationScenario[]> {
    assertCan(ctx.role, 'read', 'simulationScenario');
    return simulationRepository.listScenariosForEngagement(engagementId, ctx.tenantId);
  },

  async getBeforeAfterComparison(scenarioId: string, ctx: AuthContext): Promise<BeforeAfterComparison> {
    assertCan(ctx.role, 'read', 'simulationScenario');
    const scenario = await simulationRepository.getScenario(scenarioId, ctx.tenantId);
    if (!scenario) throw new Error('NOT_FOUND');

    // Re-derive dimension changes from uplift calculation
    const uplift = await this.calculateUplift(
      scenario.engagementId,
      scenario.selectedInitiativesJson,
      ctx.tenantId,
    );

    const dimensionChanges: DimensionChange[] = Object.entries(uplift.dimensionUpliftJson).map(
      ([dimId, { before, after, uplift: up }]) => ({
        dimensionId: dimId,
        dimensionName: getDimensionName(dimId),
        scoreBefore: before,
        scoreAfter: after,
        uplift: up,
      }),
    );

    const allDimScoresBefore = Object.fromEntries(
      Object.entries(uplift.dimensionUpliftJson).map(([d, v]) => [d, v.before]),
    );
    const allDimScoresAfter = Object.fromEntries(
      Object.entries(uplift.dimensionUpliftJson).map(([d, v]) => [d, v.after]),
    );

    return {
      before: {
        overallScore: scenario.maturityScoreBefore,
        maturityBand: assignMaturityBand(scenario.maturityScoreBefore),
        dimensionScores: allDimScoresBefore,
      },
      after: {
        overallScore: scenario.maturityScoreAfter,
        maturityBand: assignMaturityBand(scenario.maturityScoreAfter),
        dimensionScores: allDimScoresAfter,
      },
      dimensionChanges,
    };
  },
};

function assignMaturityBand(score: number): string {
  if (score <= 25) return 'Product 1.0';
  if (score <= 50) return 'Product 2.0';
  if (score <= 75) return 'Product 3.0';
  return 'Product 4.0';
}
```

## L.5 `modules/simulator/service/org-impact-service.ts`

```typescript
/**
 * Derives organizational impact narrative from a completed simulation scenario.
 * Operating model changes + risks reduced + outcome projections.
 */
export async function getOrgImpactSummary(
  scenarioId: string,
  ctx: AuthContext,
): Promise<{
  operatingModelChanges: string[];
  risksReduced: string[];
  expectedOutcomes: SimulationOutcome[];
  totalBudgetLow: number;
  totalBudgetHigh: number;
  currency: string;
}>;
```

## L.6 UI Components

### `modules/simulator/ui/simulator-workbench.tsx`

```tsx
'use client';

export function SimulatorWorkbench({ engagementId, roadmapItems }: {
  engagementId: string;
  roadmapItems: RoadmapItem[];
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [scenarioName, setScenarioName] = useState('Scenario 1');
  const [preview, setPreview] = useState<SimulationUpliftResult | null>(null);
  const [saving, setSaving] = useState(false);

  // Live preview: re-calculate on selection change using client-side preview API
  useEffect(() => {
    if (selectedIds.length === 0) { setPreview(null); return; }
    fetch(`/api/engagements/${engagementId}/simulation-scenarios/preview`, {
      method: 'POST',
      body: JSON.stringify({ selectedInitiativeIds: selectedIds }),
    }).then((r) => r.json()).then((d) => setPreview(d.data));
  }, [selectedIds, engagementId]);

  return (
    <div className="grid grid-cols-2 gap-6">
      {/* Left: Initiative selector */}
      <div className="space-y-4">
        <h2 className="font-semibold">Select Initiatives</h2>
        <RoadmapItemSelector
          items={roadmapItems}
          selectedIds={selectedIds}
          onToggle={(id) => setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
          )}
        />
        <div>
          <label className="text-sm font-medium">Scenario Name</label>
          <Input value={scenarioName} onChange={(e) => setScenarioName(e.target.value)} />
        </div>
        <Button
          onClick={async () => { setSaving(true); await saveScenario(engagementId, scenarioName, selectedIds); setSaving(false); }}
          disabled={selectedIds.length === 0 || saving}
        >
          {saving ? 'Saving...' : 'Save Scenario'}
        </Button>
      </div>

      {/* Right: Before/After view */}
      <div className="space-y-4">
        <h2 className="font-semibold">Projected Impact</h2>
        {preview ? (
          <BeforeAfterMaturity
            scoreBefore={preview.maturityScoreBefore}
            bandBefore={preview.maturityBandBefore}
            scoreAfter={preview.maturityScoreAfter}
            bandAfter={preview.maturityBandAfter}
            dimensionUplift={preview.dimensionUpliftJson}
          />
        ) : (
          <p className="text-muted-foreground">Select initiatives to see projected impact.</p>
        )}
      </div>
    </div>
  );
}
```

### `modules/simulator/ui/roadmap-item-selector.tsx`

Checklist component. Each item shows: title, horizon badge, estimated budget range, selected dimension impacts (e.g., "+8 AI Adoption", "+5 Engineering Productivity"). Items grouped by horizon.

### `modules/simulator/ui/before-after-maturity.tsx`

Side-by-side comparison:
- Left: "Current" — score, band badge, radar chart
- Right: "Projected" — score, band badge, radar chart
- Center: Arrow with delta score (e.g., "+12.4 points")
- Below: Dimension change table with uplift arrows

### `modules/simulator/ui/org-impact-panel.tsx`

Three sections:
1. Operating Model Changes (bullet list)
2. Risks Reduced (bullet list with severity badges)
3. Expected Outcomes (metric + direction + range table)

### `modules/simulator/ui/outcome-projection-panel.tsx`

Recharts `BarChart` showing metric before/after projections. Each bar group = one metric. Two bars: before (gray), after (brand color). Uses mock data until scenario is saved and agent narrative is available.

## L.7 Preview API Endpoint

```typescript
// app/api/engagements/[id]/simulation-scenarios/preview/route.ts
// Light-weight endpoint: does NOT call AI agent, does NOT persist
// Just runs the deterministic calculateUplift() calculation server-side
// Returns: SimulationUpliftResult
```

This keeps the live preview snappy (< 200ms) since there's no AI call involved.

## L.8 Unit Tests

```typescript
describe('simulation-service', () => {
  it('calculateUplift correctly accumulates dimension uplifts', async () => {
    // Initiative 1: dim_ai_adoption + 10
    // Initiative 2: dim_ai_adoption + 5, dim_eng_productivity + 8
    // Expected: dim_ai_adoption + 15, dim_eng_productivity + 8
    const result = await simulationService.calculateUplift(engagementId, [i1Id, i2Id], tenantId);
    expect(result.dimensionUpliftJson['dim_ai_adoption'].uplift).toBe(15);
    expect(result.dimensionUpliftJson['dim_eng_productivity'].uplift).toBe(8);
  });

  it('calculateUplift clamps scores at 100', async () => {
    // Initiative gives +50 to a dimension already at 80
    const result = await simulationService.calculateUplift(engagementId, [hugeUpliftId], tenantId);
    expect(result.dimensionUpliftJson['dim_ai_adoption'].after).toBeLessThanOrEqual(100);
  });

  it('calculateUplift throws MATURITY_SCORE_REQUIRED when no score exists', async () => {
    mockMaturityScore(null);
    await expect(simulationService.calculateUplift(engagementId, [i1Id], tenantId)).rejects.toThrow('MATURITY_SCORE_REQUIRED');
  });

  it('createScenario does not alter maturity scores from calculateUplift', async () => {
    const uplift = await simulationService.calculateUplift(engagementId, [i1Id], tenantId);
    mockSimulationAgent(mockAgentOutput);
    const scenario = await simulationService.createScenario(engagementId, { scenarioName: 'Test', selectedInitiativeIds: [i1Id] }, ctx);
    // Scenario scores must match deterministic calculation exactly
    expect(scenario.maturityScoreBefore).toBe(uplift.maturityScoreBefore);
    expect(scenario.maturityScoreAfter).toBe(uplift.maturityScoreAfter);
  });

  it('multiple scenarios can exist for same engagement', async () => {
    await simulationService.createScenario(engagementId, { scenarioName: 'S1', selectedInitiativeIds: [i1Id] }, ctx);
    await simulationService.createScenario(engagementId, { scenarioName: 'S2', selectedInitiativeIds: [i2Id] }, ctx);
    const scenarios = await simulationService.listScenarios(engagementId, ctx);
    expect(scenarios).toHaveLength(2);
  });

  it('getBeforeAfterComparison returns correct dimension changes', async () => {
    const scenario = await createTestScenario([i1Id, i2Id]);
    const comparison = await simulationService.getBeforeAfterComparison(scenario.id, ctx);
    expect(comparison.dimensionChanges.every((d) => d.scoreAfter >= d.scoreBefore)).toBe(true);
  });
});
```
