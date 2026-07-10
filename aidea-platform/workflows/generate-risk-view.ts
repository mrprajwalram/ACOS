import { runRiskOfInactionAgent } from '@/lib/agents/risk-of-inaction/run';
import { emitWorkflowEvent } from '@/lib/workflow/events';
import { inngest } from '@/lib/workflow/inngest';
import { getAssessmentRun } from '@/modules/assessment/service/assessment-run-service';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
import { reviewTaskService } from '@/modules/expert-audit/service/review-task-service';
import { getDimensionsByTemplateId } from '@/modules/knowledge-repository/service/content-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { riskRepository } from '@/modules/risk-of-inaction/repository/risk-repository';

const WORKFLOW_NAME = 'generate-risk-view';

export const generateRiskView = inngest.createFunction(
  { id: WORKFLOW_NAME, concurrency: { limit: 5 }, retries: 2 },
  { event: 'aidea/risk-view.generate' },
  async ({ event, step }) => {
    const { engagementId, tenantId, triggeredBy, timeHorizonYears } = event.data as {
      engagementId: string;
      tenantId: string;
      triggeredBy: string;
      timeHorizonYears?: number;
    };

    const context = await step.run('load-context', async () => {
      const engagement = await engagementRepository.getEngagement(engagementId, tenantId);
      if (!engagement) throw new Error(`NOT_FOUND: engagement ${engagementId}`);

      const maturityScoreRow = await maturityRepository.getLatestMaturityScore(engagementId, tenantId);
      if (!maturityScoreRow) throw new Error('MATURITY_SCORE_REQUIRED');

      const assessmentRun = await getAssessmentRun(maturityScoreRow.assessmentRunId, tenantId);
      const dimensions = await getDimensionsByTemplateId(assessmentRun.assessmentTemplateId);
      const topGaps = [...dimensions]
        .map((d) => ({ name: d.name, score: maturityScoreRow.dimensionScoresJson[d.id] ?? 0 }))
        .sort((a, b) => a.score - b.score)
        .slice(0, 3)
        .map((d) => d.name);

      return {
        overallScore: maturityScoreRow.overallScore,
        maturityBand: maturityScoreRow.maturityBand,
        topGaps,
        industry: engagement.client?.industry ?? 'OTHER',
        companySize: engagement.client?.companySize ?? 'MID_MARKET',
      };
    });

    const { artifactId, output } = await step.run('run-risk-agent', async () => {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'run-risk-agent',
        message: 'Analyzing risk of inaction...',
      });
      const result = await runRiskOfInactionAgent(
        {
          overall_maturity_score: context.overallScore,
          maturity_band: context.maturityBand,
          top_gaps: context.topGaps,
          business_context: { industry: context.industry, company_size: context.companySize },
          time_horizon_years: timeHorizonYears ?? 3,
        },
        { engagementId, tenantId },
      );
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'run-risk-agent',
        message: 'Risk analysis ready',
        data: { artifactType: 'RISK_ANALYSIS', artifactId: result.artifactId },
      });
      return result;
    });

    await step.run('save-risk-analysis', async () => {
      return riskRepository.saveRiskAnalysis({
        engagementId,
        tenantId,
        riskSummary: output.risk_summary,
        valueAtRiskLow: output.value_at_risk.low,
        valueAtRiskHigh: output.value_at_risk.high,
        currency: output.value_at_risk.currency,
        riskCategoriesJson: output.risk_categories,
        partialTransformationRisksJson: output.partial_transformation_risks,
        status: 'GENERATED',
        version: '1',
      });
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

    const approvalEvent = await step.waitForEvent('wait-for-risk-approval', {
      event: 'aidea/artifact.approved',
      match: 'data.artifactId',
      timeout: '7d',
    });

    if (!approvalEvent) {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_failed',
        workflowName: WORKFLOW_NAME,
        message: 'Risk analysis review timed out',
        data: { errorCode: 'APPROVAL_TIMEOUT' },
      });
      return { status: 'approval_timeout', artifactId };
    }

    await emitWorkflowEvent(engagementId, {
      type: 'workflow_completed',
      workflowName: WORKFLOW_NAME,
      message: 'Risk analysis ready',
      data: { resultId: artifactId },
    });
    return { status: 'complete', artifactId, reviewTaskId };
  },
);
