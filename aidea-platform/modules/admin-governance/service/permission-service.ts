import {
  assertCan,
  can,
  type Action,
  type ResourceType,
  type UserRole,
} from '@/lib/auth/permissions';

export { assertCan, can };
export type { Action, ResourceType, UserRole };

export function canAccessEngagement(
  role: UserRole,
  userId: string,
  engagement: { leadConsultantId: string; tenantId: string },
  userTenantId: string,
): boolean {
  if (userTenantId !== engagement.tenantId) return false;

  switch (role) {
    case 'PLATFORM_ADMIN':
    case 'ENGAGEMENT_MANAGER':
    case 'REVIEWER':
      return true;
    case 'CONSULTANT':
      return engagement.leadConsultantId === userId;
    default:
      return false;
  }
}
