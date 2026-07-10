import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { logAuditEvent } from '@/lib/utils/audit';
import { CreateEngagementSchema } from '@/modules/engagement/domain/schema';
import { engagementService } from '@/modules/engagement/service/engagement-service';

export async function GET() {
  try {
    const ctx = await checkApiAuth('read', 'engagement');
    const engagements = await engagementService.listEngagements(ctx);
    return apiSuccess({ engagements });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await checkApiAuth('create', 'engagement');
    const body = CreateEngagementSchema.parse(await req.json());
    const engagement = await engagementService.createEngagement(body, ctx);
    const requestId = req.headers.get('x-request-id');
    await logAuditEvent({
      action: 'ENGAGEMENT_CREATED',
      entityType: 'engagement',
      entityId: engagement.id,
      ctx,
      after: { name: engagement.name },
      ...(requestId ? { requestId } : {}),
    });
    return apiSuccess({ engagement }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
