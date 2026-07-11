import type { BlueprintOutput } from '@/lib/agents/blueprint/schema';
import { runBlueprintAgent } from '@/lib/agents/blueprint/run';
import { isDemoMode } from '@/lib/auth/demo';
import { inngest } from '@/lib/workflow/inngest';
import { businessCaseRepository } from '@/modules/calculator/repository/calculator-repository';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
import { reviewTaskService } from '@/modules/expert-audit/service/review-task-service';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';
import { blueprintRepository } from '../repository/blueprint-repository';
import { roadmapItemRepository } from '../repository/roadmap-item-repository';
import { PHASE_TO_HORIZON } from '../domain/types';
import type { BlueprintPhase } from '../domain/types';

async function runBlueprintSyncForDemo(
  engagementId: string,
  tenantId: string,
  triggeredBy: string,
  selectedUseCaseIds: string[],
  timeHorizonMonths: number,
): Promise<void> {
  const engagement = await engagementRepository.getEngagement(engagementId, tenantId);
  if (!engagement) throw new Error(`Engagement not found: ${engagementId}`);

  const prioritizedUseCases = await useCaseRepository.getUseCasesWithPriorityBand(selectedUseCaseIds, tenantId);
  const businessCaseRows = await businessCaseRepository.listBusinessCasesForEngagement(engagementId, tenantId);
  const businessCasesByUseCase = new Map(businessCaseRows.map((bc) => [bc.useCaseId, bc]));

  const { artifactId, output } = await runBlueprintAgent(
    {
      prioritized_use_cases: prioritizedUseCases.map((uc) => ({
        id: uc.id,
        title: uc.title,
        priority_band: uc.priorityBand,
        complexity: uc.complexity,
        dependencies: [],
      })),
      business_cases: selectedUseCaseIds
        .map((id) => businessCasesByUseCase.get(id))
        .filter((bc): bc is NonNullable<typeof bc> => Boolean(bc))
        .map((bc) => ({
          use_case_id: bc.useCaseId ?? '',
          investment_low: bc.investmentLow ?? 0,
          investment_high: bc.investmentHigh ?? 0,
        })),
      time_horizon_months: timeHorizonMonths,
      engagement_context: engagement.scope ?? '',
    },
    { engagementId, tenantId },
  );

  await blueprintService.saveBlueprintFromAgentOutput(engagementId, tenantId, output);

  await reviewTaskService.createReviewTask({
    engagementId,
    tenantId,
    artifactId,
    assignedTo: triggeredBy,
  });
}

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
    if (isDemoMode()) {
      await runBlueprintSyncForDemo(engagementId, tenantId, triggeredBy, selectedUseCaseIds, timeHorizonMonths);
      return { workflowRunId: null };
    }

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
