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
  // Generic fallback for the module-layer custom error classes (e.g.
  // `CalculatorValidationError`, `NotFoundError`, `UseCasesRequiredError`) that all follow
  // the `readonly code = '...'` convention — avoids a `lib/` → `modules/` import while
  // still surfacing their intended status code instead of a misleading 500.
  if (err instanceof Error && 'code' in err && typeof (err as { code: unknown }).code === 'string') {
    const status = CODE_STATUS[(err as { code: string }).code] ?? 500;
    return apiError((err as { code: string }).code, err.message, status);
  }
  return apiError('INTERNAL_ERROR', 'An unexpected error occurred', 500);
}

const CODE_STATUS: Record<string, number> = {
  NOT_FOUND: 404,
  VALIDATION_FAILED: 422,
  USE_CASES_REQUIRED: 422,
  MATURITY_SCORE_REQUIRED: 422,
  USE_CASE_SCORES_REQUIRED: 422,
  CONFLICT: 409,
  APPROVAL_REQUIRED: 409,
  ARTIFACT_NOT_APPROVED: 409,
  FORBIDDEN: 403,
  RATE_LIMITED: 429,
};
