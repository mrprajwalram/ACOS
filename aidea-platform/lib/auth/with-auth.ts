import { resolveAuthContext } from './index';
import { assertCan } from './permissions';
import type { Action, ResourceType } from './permissions';
import type { AuthContext } from './index';

type ServerActionFn<TInput, TOutput> = (
  input: TInput,
  ctx: AuthContext,
) => Promise<TOutput>;

/**
 * Wraps a server action with authentication and permission check.
 */
export function withAuth<TInput, TOutput>(
  action: Action,
  resource: ResourceType,
  fn: ServerActionFn<TInput, TOutput>,
) {
  return async (input: TInput): Promise<TOutput> => {
    const ctx = await resolveAuthContext();
    assertCan(ctx.role, action, resource);
    return fn(input, ctx);
  };
}

/**
 * API Route auth check helper — returns AuthContext or throws.
 */
export async function checkApiAuth(action: Action, resource: ResourceType) {
  const ctx = await resolveAuthContext();
  assertCan(ctx.role, action, resource);
  return ctx;
}
