import type { AuthContext } from '@/lib/auth';
import { emitWorkflowEvent } from '@/lib/workflow/events';
import { inngest } from '@/lib/workflow/inngest';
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

    const systemCtx: AuthContext = { userId: createdBy, tenantId, role: 'CONSULTANT', clerkUserId: '', orgId: '' };

    const scenario = await step.run('create-scenario', async () => {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'create-scenario',
        message: 'Calculating maturity uplift and generating narrative...',
      });
      const result = await simulationService.createScenario(
        engagementId,
        tenantId,
        scenarioName,
        selectedInitiativeIds,
        createdBy,
        systemCtx,
      );
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'create-scenario',
        message: `Uplift: ${result.maturityScoreBefore} → ${result.maturityScoreAfter}`,
      });
      return result;
    });

    await emitWorkflowEvent(engagementId, {
      type: 'workflow_completed',
      workflowName: WORKFLOW_NAME,
      message: 'Simulation scenario ready',
      data: { resultId: scenario.id },
    });
    return { status: 'complete', scenarioId: scenario.id, artifactId: scenario.artifactId };
  },
);
