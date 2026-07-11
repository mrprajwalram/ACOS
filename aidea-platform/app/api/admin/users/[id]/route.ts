import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { UpdateUserStatusSchema } from '@/modules/admin-governance/domain/schema';
import { userService } from '@/modules/admin-governance/service/user-service';

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('update', 'user');
    const { id } = await params;
    const body = UpdateUserStatusSchema.parse(await req.json());
    // `updateUserStatus` already logs USER_STATUS_CHANGED internally.
    const user = await userService.updateUserStatus(id, body, ctx);
    return apiSuccess({ user });
  } catch (err) {
    return handleApiError(err);
  }
}
