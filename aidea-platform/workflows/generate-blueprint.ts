import { runBlueprintAgent } from '@/lib/agents/blueprint/run';
import { emitWorkflowEvent } from '@/lib/workflow/events';
import { inngest } from '@/lib/workflow/inngest';
import { blueprintRepository } from '@/modules/blueprint/repository/blueprint-repository';
import { businessCaseRepository } from '@/modules/calculator/repository/calculator-repository';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
import { reviewTaskService } from '@/modules/expert-audit/service/review-task-service';
import { simulationRepository } from '@/modules/simulator/repository/simulation-repository';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';

const WORKFLOW_NAME = 'generate-blueprint';

export const generateBlueprint = inngest.createFunction(
  { id: WORKFLOW_NAME, concurrency: { limit: 3 }, retries: 2 },
  { event: 'aidea/blueprint.generate' },
  async ({ event, step }) => {
    const { engagementId, tenantId, triggeredBy, selectedUseCaseIds, selectedScenarioId, timeHorizonMonths } =
      event.data as {
        engagementId: string;
        tenantId: string;
        triggeredBy: string;
        selectedUseCaseIds: string[];
        selectedScenarioId?: string;
        timeHorizonMonths: number;
      };

    const context = await step.run('load-context', async () => {
      const engagement = await engagementRepository.getEngagement(engagementId, tenantId);
      if (!engagement) throw new Error(`NOT_FOUND: engagement ${engagementId}`);

      const prioritizedUseCases = await useCaseRepository.getUseCasesWithPriorityBand(selectedUseCaseIds, tenantId);
      const businessCaseRows = await businessCaseRepository.listBusinessCasesForEngagement(engagementId, tenantId);
      const businessCasesByUseCase = new Map(businessCaseRows.map((bc) => [bc.useCaseId, bc]));

      const scenario = selectedScenarioId
        ? await simulationRepository.getScenario(selectedScenarioId, tenantId)
        : null;

      return {
        engagementScope: engagement.scope ?? '',
        prioritizedUseCases: prioritizedUseCases.map((uc) => ({
          id: uc.id,
          title: uc.title,
          priorityBand: uc.priorityBand,
          complexity: uc.complexity,
          dependencies: [] as string[],
        })),
        businessCases: selectedUseCaseIds
          .map((id) => businessCasesByUseCase.get(id))
          .filter((bc): bc is NonNullable<typeof bc> => Boolean(bc))
          .map((bc) => ({
            useCaseId: bc.useCaseId ?? '',
            investmentLow: bc.investmentLow ?? 0,
            investmentHigh: bc.investmentHigh ?? 0,
          })),
        maturityScoreAfter: scenario?.maturityScoreAfter,
      };
    });

    const { artifactId, output } = await step.run('run-blueprint-agent', async () => {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'run-blueprint-agent',
        message: 'Generating transformation blueprint...',
      });
      const result = await runBlueprintAgent(
        {
          prioritized_use_cases: context.prioritizedUseCases.map((uc) => ({
            id: uc.id,
            title: uc.title,
            priority_band: uc.priorityBand,
            complexity: uc.complexity,
            dependencies: uc.dependencies,
          })),
          business_cases: context.businessCases.map((bc) => ({
            use_case_id: bc.useCaseId,
            investment_low: bc.investmentLow,
            investment_high: bc.investmentHigh,
          })),
          ...(context.maturityScoreAfter !== undefined
            ? { simulation_scenario: { maturity_score_after: context.maturityScoreAfter } }
            : {}),
          time_horizon_months: timeHorizonMonths,
          engagement_context: context.engagementScope,
        },
        { engagementId, tenantId },
      );
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'run-blueprint-agent',
        message: 'Blueprint generated',
        data: { artifactType: 'BLUEPRINT', artifactId: result.artifactId },
      });
      return result;
    });

    const blueprintId = await step.run('save-blueprint', async () => {
      const saved = await blueprintRepository.saveBlueprint({
        engagementId,
        tenantId,
        title: `${output.roadmap.length}-phase transformation blueprint`,
        executiveSummary: output.governance_model,
        roadmapJson: output.roadmap.map((r) => ({
          phase: r.phase,
          initiatives: r.initiatives,
          dependencies: r.dependencies,
          successMetrics: r.success_metrics,
        })),
        budgetJson: output.budget_estimate,
        governanceJson: { governanceModel: output.governance_model, executionPods: output.execution_pods },
        kpisJson: output.kpis,
        status: 'GENERATED',
        version: '1',
      });
      return saved.id;
    });

    const reviewTaskId = await step.run('create-review-task', async () => {
      const task = await reviewTaskService.createReviewTask({
        engagementId,
        tenantId,
        artifactId,
        assignedTo: triggeredBy,
      });
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_waiting_review',
        workflowName: WORKFLOW_NAME,
        step: 'create-review-task',
        message: 'Waiting for expert approval',
        data: { artifactId, reviewTaskId: task.id },
      });
      return task.id;
    });

    const approvalEvent = await step.waitForEvent('wait-for-blueprint-approval', {
      event: 'aidea/artifact.approved',
      match: 'data.artifactId',
      timeout: '7d',
    });

    if (!approvalEvent) {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_failed',
        workflowName: WORKFLOW_NAME,
        message: 'Blueprint review timed out',
        data: { errorCode: 'APPROVAL_TIMEOUT' },
      });
      return { status: 'approval_timeout', artifactId, blueprintId };
    }

    await emitWorkflowEvent(engagementId, {
      type: 'workflow_completed',
      workflowName: WORKFLOW_NAME,
      message: 'Blueprint ready',
      data: { resultId: blueprintId },
    });
    return { status: 'complete', artifactId, blueprintId, reviewTaskId };
  },
);
