import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { logAuditEvent } from '@/lib/utils/audit';
import { inngest } from '@/lib/workflow/inngest';

const CalculateMaturitySchema = z.object({ assessmentRunId: z.string().min(1) });

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'maturityScore');
    const { id: engagementId } = await params;
    const { assessmentRunId } = CalculateMaturitySchema.parse(await req.json());

    const { ids } = await inngest.send({
      name: 'aidea/maturity-report.generate',
      data: { engagementId, assessmentRunId, tenantId: ctx.tenantId, triggeredBy: ctx.userId },
    });

    const requestId = req.headers.get('x-request-id');
    await logAuditEvent({
      action: 'MATURITY_SCORED',
      entityType: 'engagement',
      entityId: engagementId,
      ctx,
      after: { assessmentRunId },
      ...(requestId ? { requestId } : {}),
    });

    return apiSuccess({ workflowRunId: ids[0] ?? null, message: 'Maturity calculation started' });
  } catch (err) {
    return handleApiError(err);
  }
}
