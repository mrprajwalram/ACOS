import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiError, apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { getReport } from '@/modules/reporting/service/report-service';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('read', 'report');
    const { id } = await params;

    const report = await getReport(id, ctx.tenantId);
    if (!report) return apiError('NOT_FOUND', `Report not found: ${id}`, 404);

    return apiSuccess({ report });
  } catch (err) {
    return handleApiError(err);
  }
}
