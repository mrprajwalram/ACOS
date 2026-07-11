import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { logAuditEvent } from '@/lib/utils/audit';
import { CreateClientSchema } from '@/modules/engagement/domain/schema';
import { engagementService } from '@/modules/engagement/service/engagement-service';

export async function GET() {
  try {
    const ctx = await checkApiAuth('read', 'client');
    const clients = await engagementService.listClients(ctx);
    return apiSuccess({ clients });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await checkApiAuth('create', 'client');
    const body = CreateClientSchema.parse(await req.json());
    const client = await engagementService.createClient(body, ctx);
    const requestId = req.headers.get('x-request-id');
    await logAuditEvent({
      action: 'CLIENT_CREATED',
      entityType: 'client',
      entityId: client.id,
      ctx,
      after: { name: client.name },
      ...(requestId ? { requestId } : {}),
    });
    return apiSuccess({ client_id: client.id, client }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
