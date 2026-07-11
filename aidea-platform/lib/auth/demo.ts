import { cookies } from 'next/headers';
import type { UserRole } from './permissions';
import { DEMO_COOKIE, DEMO_PERSONAS } from './demo-config';

export { DEMO_COOKIE, DEMO_PERSONAS } from './demo-config';

const VALID_DEMO_ROLES = new Set<UserRole>(DEMO_PERSONAS.map((p) => p.role));

export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === 'true';
}

export async function getDemoRole(): Promise<UserRole | null> {
  if (!isDemoMode()) return null;
  const cookieStore = await cookies();
  const value = cookieStore.get(DEMO_COOKIE)?.value;
  if (value && VALID_DEMO_ROLES.has(value as UserRole)) return value as UserRole;
  return 'CONSULTANT';
}
