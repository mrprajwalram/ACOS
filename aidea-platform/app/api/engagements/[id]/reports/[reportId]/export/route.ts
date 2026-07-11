import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { isDemoMode } from '@/lib/auth/demo';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { inngest } from '@/lib/workflow/inngest';
import { reportRepository } from '@/modules/reporting/repository/report-repository';

type RouteParams = { params: Promise<{ id: string; reportId: string }> };

export async function POST(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('export', 'report');
    const { reportId } = await params;

    // In demo mode skip Inngest and Vercel Blob — just mark the report PUBLISHED
    // so the client-facing view unlocks. The HTML export is not needed for the demo.
    if (isDemoMode()) {
      await reportRepository.updateReportStatus(reportId, ctx.tenantId, 'PUBLISHED');
      return apiSuccess({ workflowRunId: null, message: 'Report published' });
    }

    const { ids } = await inngest.send({
      name: 'aidea/report.export',
      data: { reportId, format: 'html', tenantId: ctx.tenantId, requestedBy: ctx.userId },
    });

    return apiSuccess({ workflowRunId: ids[0] ?? null });
  } catch (err) {
    return handleApiError(err);
  }
}
