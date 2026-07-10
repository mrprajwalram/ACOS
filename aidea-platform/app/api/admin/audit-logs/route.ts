import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { AuditLogFilterSchema } from '@/modules/admin-governance/domain/schema';
import { getAuditLogs } from '@/modules/admin-governance/service/audit-log-service';

export async function GET(req: NextRequest) {
  try {
    const ctx = await checkApiAuth('read', 'auditLog');
    const params = Object.fromEntries(req.nextUrl.searchParams.entries());
    const filter = AuditLogFilterSchema.parse({
      ...params,
      limit: params.limit ? Number(params.limit) : undefined,
      offset: params.offset ? Number(params.offset) : undefined,
    });
    const logs = await getAuditLogs(ctx.tenantId, filter, ctx);
    return apiSuccess({ logs, total: logs.length });
  } catch (err) {
    return handleApiError(err);
  }
}
