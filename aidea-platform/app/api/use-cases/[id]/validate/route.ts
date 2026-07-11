import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { ValidateUseCaseSchema } from '@/modules/use-case-discovery/domain/schema';
import { useCaseDiscoveryService } from '@/modules/use-case-discovery/service/use-case-discovery-service';

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('update', 'useCase');
    const { id } = await params;
    const patch = ValidateUseCaseSchema.parse(await req.json());

    const useCase = await useCaseDiscoveryService.validateUseCase(id, patch, ctx);

    return apiSuccess({ useCase });
  } catch (err) {
    return handleApiError(err);
  }
}
