import { emitWorkflowEvent } from '@/lib/workflow/events';
import { inngest } from '@/lib/workflow/inngest';
import type { AuthContext } from '@/lib/auth';
import { exportService } from '@/modules/reporting/service/export-service';
import { ArtifactNotApprovedError, reportService } from '@/modules/reporting/service/report-service';

const WORKFLOW_NAME = 'export-report';

export const exportReport = inngest.createFunction(
  { id: WORKFLOW_NAME, concurrency: { limit: 10 }, retries: 2 },
  { event: 'aidea/report.export' },
  async ({ event, step }) => {
    const { reportId, tenantId, requestedBy } = event.data as {
      reportId: string;
      format: 'html';
      tenantId: string;
      requestedBy: string;
    };

    // System-level context for the workflow step — the triggering API route already
    // performed its own `checkApiAuth('export', 'report')` before sending this event.
    const systemCtx: AuthContext = { userId: requestedBy, tenantId, role: 'CONSULTANT', clerkUserId: '', orgId: '' };

    const report = await step.run('verify-approval', async () => {
      const r = await reportService.getReport(reportId, tenantId);
      if (!r) throw new Error(`NOT_FOUND: report ${reportId}`);
      if (r.status !== 'APPROVED') throw new ArtifactNotApprovedError(reportId);
      return r;
    });

    const { url } = await step.run('generate-html', async () => {
      await emitWorkflowEvent(report.engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'generate-html',
        message: 'Generating HTML report...',
      });
      const result = await exportService.exportReportHtml(reportId, systemCtx);
      await emitWorkflowEvent(report.engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'generate-html',
        message: 'HTML report ready',
      });
      return result;
    });

    // `exportReportHtml` already logs REPORT_EXPORTED internally — no separate log step
    // here to avoid a duplicate audit entry per export.

    await emitWorkflowEvent(report.engagementId, {
      type: 'workflow_completed',
      workflowName: WORKFLOW_NAME,
      message: 'Report export ready',
      data: { resultId: url },
    });
    return { status: 'complete', url };
  },
);
