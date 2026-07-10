import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { logAuditEvent } from '@/lib/utils/audit';
import { LaunchAssessmentSchema } from '@/modules/assessment/domain/schema';
import { launchAssessmentRun } from '@/modules/assessment/service/assessment-run-service';

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'assessmentRun');
    const { id } = await params;
    const body = LaunchAssessmentSchema.parse(await req.json());
    const run = await launchAssessmentRun(id, body, ctx);
    const requestId = req.headers.get('x-request-id');
    await logAuditEvent({
      action: 'ASSESSMENT_LAUNCHED',
      entityType: 'assessmentRun',
      entityId: run.id,
      ctx,
      after: { engagementId: id, stakeholderCount: body.stakeholderIds.length },
      ...(requestId ? { requestId } : {}),
    });
    return apiSuccess({ run }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
