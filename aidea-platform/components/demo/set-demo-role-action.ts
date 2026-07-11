'use server';

import { cookies } from 'next/headers';
import { DEMO_COOKIE, DEMO_PERSONAS } from '@/lib/auth/demo-config';
import { isDemoMode } from '@/lib/auth/demo';
import type { UserRole } from '@/lib/auth/permissions';

const VALID_DEMO_ROLES = new Set<UserRole>(DEMO_PERSONAS.map((p) => p.role));

export async function setDemoRoleAction(role: UserRole): Promise<void> {
  if (!isDemoMode()) {
    throw new Error('Demo mode is not enabled');
  }
  if (!VALID_DEMO_ROLES.has(role)) {
    throw new Error(`Invalid demo role: ${role}`);
  }
  const cookieStore = await cookies();
  cookieStore.set(DEMO_COOKIE, role, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    // Session cookie — expires when browser closes
    maxAge: 60 * 60 * 8, // 8 hours max
  });
}
