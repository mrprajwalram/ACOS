import { nanoid } from 'nanoid';

import { runMaturityInterpretationAgent } from '@/lib/agents/maturity-interpretation/run';
import { emitWorkflowEvent } from '@/lib/workflow/events';
import { inngest } from '@/lib/workflow/inngest';
import { assessmentRunService } from '@/modules/assessment/service/assessment-run-service';
import { reviewTaskService } from '@/modules/expert-audit/service/review-task-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { scoringService } from '@/modules/maturity-index/service/scoring-service';

const WORKFLOW_NAME = 'generate-maturity-report';

export const generateMaturityReport = inngest.createFunction(
  { id: WORKFLOW_NAME, concurrency: { limit: 5 }, retries: 2 },
  { event: 'aidea/maturity-report.generate' },
  async ({ event, step }) => {
    const { engagementId, assessmentRunId, tenantId, triggeredBy } = event.data as {
      engagementId: string;
      assessmentRunId: string;
      tenantId: string;
      triggeredBy: string;
    };

    const responses = await step.run('load-responses', async () => {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'load-responses',
        message: 'Loading assessment responses...',
      });
      const result = await assessmentRunService.getResponsesForScoring(assessmentRunId, tenantId);
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'load-responses',
        message: `Loaded ${result.responses.length} responses`,
      });
      return result;
    });

    const maturityScoreResult = await step.run('calculate-maturity-score', async () => {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'calculate-maturity-score',
        message: 'Calculating maturity score...',
      });
      // `step.run` results round-trip through JSON (Inngest step memoization), so
      // `submittedAt: Date` comes back as a `string` here — `calculateMaturityScore`
      // only checks its truthiness, so the cast is safe.
      const result = await scoringService.calculateMaturityScore(
        assessmentRunId,
        responses.responses as unknown as Parameters<typeof scoringService.calculateMaturityScore>[1],
        responses.dimensions,
        responses.stakeholders,
        responses.clientIndustry,
        responses.clientSegment,
        false,
      );
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'calculate-maturity-score',
        message: `Score: ${result.overallScore} — ${result.maturityBand}`,
      });
      return result;
    });

    const maturityScoreId = await step.run('save-maturity-score', async () => {
      const saved = await maturityRepository.saveMaturityScore({
        id: nanoid(),
        engagementId,
        tenantId,
        assessmentRunId,
        overallScore: maturityScoreResult.overallScore,
        maturityBand: maturityScoreResult.maturityBand,
        dimensionScoresJson: Object.fromEntries(
          maturityScoreResult.dimensionScores.map((d) => [d.dimensionId, d.normalizedScore]),
        ),
        personaScoresJson: maturityScoreResult.personaScores,
        benchmarkComparisonJson: maturityScoreResult.benchmarkComparison ?? null,
        confidenceScore: maturityScoreResult.confidenceScore,
        calculationVersion: maturityScoreResult.calculationVersion,
      });
      await assessmentRunService.markRunScored(assessmentRunId, tenantId);
      return saved.id;
    });

    const { artifactId } = await step.run('run-interpretation-agent', async () => {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'run-interpretation-agent',
        message: 'Generating AI interpretation...',
      });
      const result = await runMaturityInterpretationAgent(
        {
          overall_score: maturityScoreResult.overallScore,
          maturity_band: maturityScoreResult.maturityBand,
          dimension_scores: Object.fromEntries(
            maturityScoreResult.dimensionScores.map((d) => [d.dimensionId, d.normalizedScore]),
          ),
          persona_divergence: maturityScoreResult.personaDivergence.map((pd) => ({
            dimension_id: pd.dimensionId,
            divergence_level: pd.divergenceLevel,
            scores: pd.scores,
          })),
          ...(maturityScoreResult.benchmarkComparison
            ? {
                benchmark_comparison: {
                  median_score: maturityScoreResult.benchmarkComparison.medianScore,
                  position_narrative: maturityScoreResult.benchmarkComparison.positionNarrative,
                },
              }
            : {}),
          evidence_refs: responses.responses.flatMap((r) => r.evidenceRefsJson),
        },
        { engagementId, tenantId },
      );
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'run-interpretation-agent',
        message: 'AI interpretation generated',
        data: { artifactType: 'MATURITY_INTERPRETATION', artifactId: result.artifactId },
      });
      return result;
    });

    const reviewTaskId = await step.run('create-review-task', async () => {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'create-review-task',
        message: 'Routing to expert review...',
      });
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

    const approvalEvent = await step.waitForEvent('wait-for-expert-approval', {
      event: 'aidea/artifact.approved',
      match: 'data.artifactId',
      timeout: '7d',
    });

    if (!approvalEvent) {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_failed',
        workflowName: WORKFLOW_NAME,
        message: 'Expert approval timed out after 7 days',
        data: { errorCode: 'APPROVAL_TIMEOUT' },
      });
      return { status: 'approval_timeout', artifactId, maturityScoreId };
    }

    await emitWorkflowEvent(engagementId, {
      type: 'workflow_completed',
      workflowName: WORKFLOW_NAME,
      message: 'Maturity report ready',
      data: { resultId: maturityScoreId },
    });
    return { status: 'complete', artifactId, maturityScoreId, reviewTaskId };
  },
);
