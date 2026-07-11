import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { InviteUserSchema, UpdateUserRoleSchema } from '@/modules/admin-governance/domain/schema';
import { userService } from '@/modules/admin-governance/service/user-service';

export async function GET() {
  try {
    const ctx = await checkApiAuth('manage', 'user');
    const users = await userService.listUsers(ctx);
    return apiSuccess({ users });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await checkApiAuth('manage', 'user');
    const body = InviteUserSchema.parse(await req.json());
    // `inviteUser` already logs USER_CREATED internally.
    await userService.inviteUser(body, ctx);
    return apiSuccess({ invited: true }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const ctx = await checkApiAuth('update', 'user');
    const body = UpdateUserRoleSchema.parse(await req.json());
    // `updateUserRole` already logs USER_ROLE_CHANGED internally.
    const user = await userService.updateUserRole(body, ctx);
    return apiSuccess({ user });
  } catch (err) {
    return handleApiError(err);
  }
}
