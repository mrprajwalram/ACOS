import { nanoid } from 'nanoid';
import { AuthError } from '@/lib/auth';
import { PermissionError } from '@/lib/auth/permissions';
import { TenantAccessError } from '@/lib/auth/tenant';
import { ZodError } from 'zod';

export function apiSuccess<T>(data: T, status = 200) {
  return Response.json(
    { ok: true, data, meta: { requestId: nanoid() } },
    { status },
  );
}

export function apiError(
  code: string,
  message: string,
  status: number,
  details?: unknown,
) {
  return Response.json(
    { ok: false, error: { code, message, details }, meta: { requestId: nanoid() } },
    { status },
  );
}

/**
 * Unified error handler for API routes.
 * Maps known error classes to appropriate HTTP status codes.
 */
export function handleApiError(err: unknown) {
  console.error('[API Error]', err);

  if (err instanceof AuthError) {
    const status = err.code === 'UNAUTHENTICATED' ? 401 : 403;
    return apiError(err.code, err.message, status);
  }
  if (err instanceof PermissionError) {
    return apiError('FORBIDDEN', err.message, 403);
  }
  if (err instanceof TenantAccessError) {
    return apiError('TENANT_ACCESS_DENIED', err.message, 403);
  }
  if (err instanceof ZodError) {
    return apiError('VALIDATION_FAILED', 'Invalid request data', 422, err.flatten());
  }
  return apiError('INTERNAL_ERROR', 'An unexpected error occurred', 500);
}
