import { runBusinessCaseAgent } from '@/lib/agents/business-case/run';
import { emitWorkflowEvent } from '@/lib/workflow/events';
import { inngest } from '@/lib/workflow/inngest';
import { businessCaseService } from '@/modules/calculator/service/business-case-service';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
import { reviewTaskService } from '@/modules/expert-audit/service/review-task-service';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';

const WORKFLOW_NAME = 'generate-business-case';

export const generateBusinessCase = inngest.createFunction(
  { id: WORKFLOW_NAME, concurrency: { limit: 5 }, retries: 2 },
  { event: 'aidea/business-case.generate' },
  async ({ event, step }) => {
    const { engagementId, useCaseId, calculatorTemplateId, assumptions, tenantId, triggeredBy } = event.data as {
      engagementId: string;
      useCaseId: string;
      calculatorTemplateId: string;
      assumptions: Record<string, unknown>;
      tenantId: string;
      triggeredBy: string;
    };

    const calculatorOutput = await step.run('run-calculator', async () => {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'run-calculator',
        message: 'Running business case calculator...',
      });
      const result = await businessCaseService.runCalculator(calculatorTemplateId, assumptions);
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'run-calculator',
        message: 'Calculator outputs ready',
      });
      return result;
    });

    const { artifactId, output } = await step.run('run-business-case-agent', async () => {
      const [useCase, engagement] = await Promise.all([
        useCaseRepository.getUseCaseById(useCaseId, tenantId),
        engagementRepository.getEngagement(engagementId, tenantId),
      ]);
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'run-business-case-agent',
        message: 'Generating business case narrative...',
      });
      const result = await runBusinessCaseAgent(
        {
          use_case: {
            id: useCaseId,
            title: useCase?.title ?? 'General Use Case',
            description: useCase?.description ?? '',
            value_driver: useCase?.valueDriver ?? 'COST',
          },
          calculator_outputs: {
            investment_low: calculatorOutput.investmentLow,
            investment_high: calculatorOutput.investmentHigh,
            benefit_low: calculatorOutput.benefitLow,
            benefit_high: calculatorOutput.benefitHigh,
            payback_low_months: calculatorOutput.paybackLowMonths,
            payback_high_months: calculatorOutput.paybackHighMonths,
            currency: calculatorOutput.currency,
          },
          client_context: engagement?.scope ?? '',
        },
        { engagementId, tenantId },
      );
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'run-business-case-agent',
        message: 'Business case narrative ready',
        data: { artifactType: 'BUSINESS_CASE', artifactId: result.artifactId },
      });
      return result;
    });

    await step.run('save-business-case', async () => {
      return businessCaseService.save({
        engagementId,
        tenantId,
        useCaseId,
        calculatorTemplateId,
        calculatorOutput,
        agentOutput: output,
        artifactId,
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

    const approvalEvent = await step.waitForEvent('wait-for-bc-approval', {
      event: 'aidea/artifact.approved',
      match: 'data.artifactId',
      timeout: '7d',
    });

    if (!approvalEvent) {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_failed',
        workflowName: WORKFLOW_NAME,
        message: 'Business case review timed out',
        data: { errorCode: 'APPROVAL_TIMEOUT' },
      });
      return { status: 'approval_timeout', artifactId };
    }

    await emitWorkflowEvent(engagementId, {
      type: 'workflow_completed',
      workflowName: WORKFLOW_NAME,
      message: 'Business case ready',
      data: { resultId: artifactId },
    });
    return { status: 'complete', artifactId, reviewTaskId };
  },
);
