import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { inngest } from '@/lib/workflow/inngest';

type RouteParams = { params: Promise<{ id: string; reportId: string }> };

export async function POST(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('export', 'report');
    const { reportId } = await params;

    const { ids } = await inngest.send({
      name: 'aidea/report.export',
      data: { reportId, format: 'html', tenantId: ctx.tenantId, requestedBy: ctx.userId },
    });

    return apiSuccess({ workflowRunId: ids[0] ?? null });
  } catch (err) {
    return handleApiError(err);
  }
}
