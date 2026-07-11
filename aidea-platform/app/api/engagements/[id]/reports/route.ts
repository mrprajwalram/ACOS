import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { reportService } from '@/modules/reporting/service/report-service';

const GenerateReportSchema = z.object({
  reportType: z.enum(['MATURITY', 'OPPORTUNITY', 'BLUEPRINT', 'EXECUTIVE', 'RISK']),
  artifactIds: z.array(z.string().min(1)).min(1),
});

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'report');
    await checkAiRateLimit(ctx.userId);
    const { id } = await params;
    const body = GenerateReportSchema.parse(await req.json());
    // `generateReport` asserts every artifact is APPROVED and logs REPORT_GENERATED internally.
    const report = await reportService.generateReport(id, body.reportType, body.artifactIds, ctx);
    return apiSuccess({ report }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
