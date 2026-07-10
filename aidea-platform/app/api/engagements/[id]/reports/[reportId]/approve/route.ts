import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { reportService } from '@/modules/reporting/service/report-service';

type RouteParams = { params: Promise<{ id: string; reportId: string }> };

export async function POST(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('approve', 'report');
    const { reportId } = await params;
    // `approveReport` already logs ARTIFACT_APPROVED internally.
    const report = await reportService.approveReport(reportId, ctx);
    return apiSuccess({ report });
  } catch (err) {
    return handleApiError(err);
  }
}
