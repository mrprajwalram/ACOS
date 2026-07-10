import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { logAuditEvent } from '@/lib/utils/audit';
import { CreateStakeholdersBulkSchema } from '@/modules/engagement/domain/schema';
import { engagementService } from '@/modules/engagement/service/engagement-service';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('read', 'stakeholder');
    const { id } = await params;
    const stakeholders = await engagementService.listStakeholders(id, ctx);
    return apiSuccess({ stakeholders });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'stakeholder');
    const { id } = await params;
    const body = CreateStakeholdersBulkSchema.parse(await req.json());
    const stakeholders = await engagementService.addStakeholders(id, body, ctx);
    const requestId = req.headers.get('x-request-id');
    await logAuditEvent({
      action: 'STAKEHOLDER_ADDED',
      entityType: 'engagement',
      entityId: id,
      ctx,
      after: { count: stakeholders.length },
      ...(requestId ? { requestId } : {}),
    });
    return apiSuccess({ stakeholders }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
