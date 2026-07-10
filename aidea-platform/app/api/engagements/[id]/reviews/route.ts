import { and, eq } from 'drizzle-orm';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { getDb } from '@/lib/db';
import { reviews } from '@/db/schema';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('read', 'review');
    const { id } = await params;
    const db = getDb();
    const tasks = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.engagementId, id), eq(reviews.tenantId, ctx.tenantId)));
    return apiSuccess({ tasks });
  } catch (err) {
    return handleApiError(err);
  }
}
