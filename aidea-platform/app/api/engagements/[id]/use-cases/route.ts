import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('read', 'useCase');
    const { id } = await params;
    const use_cases = await useCaseRepository.getUseCasesForEngagement(id, ctx.tenantId);
    return apiSuccess({ use_cases, total: use_cases.length });
  } catch (err) {
    return handleApiError(err);
  }
}
