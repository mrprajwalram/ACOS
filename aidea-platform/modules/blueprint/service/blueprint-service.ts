import type { BlueprintOutput } from '@/lib/agents/blueprint/schema';
import { inngest } from '@/lib/workflow/inngest';
import { blueprintRepository } from '../repository/blueprint-repository';
import { roadmapItemRepository } from '../repository/roadmap-item-repository';
import { PHASE_TO_HORIZON } from '../domain/types';
import type { BlueprintPhase } from '../domain/types';

export const blueprintService = {
  /**
   * Thin trigger — the actual load-context → agent → save → review-gate pipeline lives
   * in `workflows/generate-blueprint.ts`.
   */
  async generateBlueprint(
    engagementId: string,
    tenantId: string,
    triggeredBy: string,
    selectedUseCaseIds: string[],
    selectedScenarioId: string | undefined,
    timeHorizonMonths: number,
  ): Promise<{ workflowRunId: string | null }> {
    const { ids } = await inngest.send({
      name: 'aidea/blueprint.generate',
      data: {
        engagementId,
        tenantId,
        triggeredBy,
        selectedUseCaseIds,
        selectedScenarioId,
        timeHorizonMonths,
      },
    });
    return { workflowRunId: ids[0] ?? null };
  },

  /**
   * Persists the blueprint's summary row (title-only initiatives, matching the existing
   * `blueprints.roadmapJson` shape) AND, per the fix for the previously-always-empty
   * `roadmap_items` table, one structured `roadmap_items` row per initiative across every
   * phase — this is what the Simulator reads from.
   */
  async saveBlueprintFromAgentOutput(engagementId: string, tenantId: string, output: BlueprintOutput) {
    const blueprint = await blueprintRepository.saveBlueprint({
      engagementId,
      tenantId,
      title: `${output.roadmap.length}-phase transformation blueprint`,
      executiveSummary: output.governance_model,
      roadmapJson: output.roadmap.map((r) => ({
        phase: r.phase,
        initiatives: r.initiatives.map((i) => i.title),
        dependencies: r.dependencies,
        successMetrics: r.success_metrics,
      })),
      budgetJson: output.budget_estimate,
      governanceJson: { governanceModel: output.governance_model, executionPods: output.execution_pods },
      kpisJson: output.kpis,
      status: 'GENERATED',
      version: '1',
    });

    const roadmapItemRows = output.roadmap.flatMap((section) =>
      section.initiatives.map((initiative) => ({
        engagementId,
        tenantId,
        title: initiative.title,
        description: initiative.description ?? null,
        horizon: PHASE_TO_HORIZON[section.phase as BlueprintPhase],
        relatedUseCaseIdsJson: initiative.related_use_case_ids,
        estimatedBudgetLow: initiative.estimated_budget_low,
        estimatedBudgetHigh: initiative.estimated_budget_high,
        currency: initiative.currency,
        expectedBenefitsJson: initiative.expected_benefits,
        maturityImpactJson: initiative.maturity_impact,
        dependenciesJson: initiative.dependencies,
        recommendedEnablersJson: initiative.recommended_enablers,
      })),
    );
    const savedRoadmapItems = await roadmapItemRepository.saveRoadmapItems(roadmapItemRows);

    return { blueprintId: blueprint.id, roadmapItemIds: savedRoadmapItems.map((i) => i.id) };
  },
};
