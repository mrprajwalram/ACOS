import { runSimulationAgent } from '@/lib/agents/simulation/run';
import { emitWorkflowEvent } from '@/lib/workflow/events';
import { inngest } from '@/lib/workflow/inngest';
import { simulationRepository } from '@/modules/simulator/repository/simulation-repository';
import { simulationService } from '@/modules/simulator/service/simulation-service';

const WORKFLOW_NAME = 'run-simulation';

/**
 * Simulation does NOT require an expert approval gate — scenarios are an exploratory
 * consultant tool, never client-facing on their own (per the non-negotiable rule that
 * simulation is the one artifact type exempt from the review gate).
 */
export const runSimulation = inngest.createFunction(
  { id: WORKFLOW_NAME, concurrency: { limit: 10 }, retries: 1 },
  { event: 'aidea/simulation.run' },
  async ({ event, step }) => {
    const { engagementId, tenantId, scenarioName, selectedInitiativeIds, createdBy } = event.data as {
      engagementId: string;
      tenantId: string;
      scenarioName: string;
      selectedInitiativeIds: string[];
      createdBy: string;
    };

    const calculationResult = await step.run('calculate-uplift', async () => {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'calculate-uplift',
        message: 'Calculating maturity uplift...',
      });
      const result = await simulationService.calculateUplift(engagementId, selectedInitiativeIds, tenantId);
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'calculate-uplift',
        message: `Uplift: ${result.maturityScoreBefore} → ${result.maturityScoreAfter}`,
      });
      return result;
    });

    const { artifactId, output } = await step.run('run-simulation-agent', async () => {
      return runSimulationAgent(
        {
          scenario_name: scenarioName,
          selected_initiatives: calculationResult.initiatives.map((i) => ({
            id: i.id,
            title: i.title,
            maturity_impact: i.maturityImpact,
          })),
          maturity_score_before: calculationResult.maturityScoreBefore,
          maturity_score_after: calculationResult.maturityScoreAfter,
          engagement_context: '',
        },
        { engagementId, tenantId },
      );
    });

    const scenarioId = await step.run('save-scenario', async () => {
      const saved = await simulationRepository.createScenario({
        engagementId,
        tenantId,
        name: scenarioName,
        selectedInitiativesJson: selectedInitiativeIds,
        maturityScoreBefore: calculationResult.maturityScoreBefore,
        maturityScoreAfter: calculationResult.maturityScoreAfter,
        expectedOutcomesJson: output.expected_outcomes.map((o) => ({
          metric: o.metric,
          direction: o.direction,
          estimatedRange: o.estimated_range,
        })),
        operatingModelChangesJson: output.operating_model_changes,
        risksReducedJson: output.risks_reduced,
        createdBy,
      });
      return saved.id;
    });

    await emitWorkflowEvent(engagementId, {
      type: 'workflow_completed',
      workflowName: WORKFLOW_NAME,
      message: 'Simulation scenario ready',
      data: { resultId: scenarioId },
    });
    return { status: 'complete', scenarioId, artifactId };
  },
);
