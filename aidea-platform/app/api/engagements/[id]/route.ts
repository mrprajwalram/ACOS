import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiError, apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { logAuditEvent } from '@/lib/utils/audit';
import { UpdateEngagementSchema } from '@/modules/engagement/domain/schema';
import { engagementService } from '@/modules/engagement/service/engagement-service';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('read', 'engagement');
    const { id } = await params;
    const engagement = await engagementService.getEngagement(id, ctx);
    if (!engagement) return apiError('NOT_FOUND', `Engagement not found: ${id}`, 404);
    return apiSuccess({ engagement });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('update', 'engagement');
    const { id } = await params;
    const body = UpdateEngagementSchema.parse(await req.json());
    const engagement = await engagementService.updateEngagement(id, body, ctx);
    const requestId = req.headers.get('x-request-id');
    await logAuditEvent({
      action: 'ENGAGEMENT_UPDATED',
      entityType: 'engagement',
      entityId: id,
      ctx,
      after: body,
      ...(requestId ? { requestId } : {}),
    });
    return apiSuccess({ engagement });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('delete', 'engagement');
    const { id } = await params;
    const result = await engagementService.deleteEngagement(id, ctx);
    const requestId = req.headers.get('x-request-id');
    await logAuditEvent({
      action: 'ENGAGEMENT_DELETED',
      entityType: 'engagement',
      entityId: id,
      ctx,
      ...(requestId ? { requestId } : {}),
    });
    return apiSuccess(result);
  } catch (err) {
    return handleApiError(err);
  }
}
