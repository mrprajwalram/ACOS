import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { GenerateUseCasesSchema } from '@/modules/use-case-discovery/domain/schema';
import { useCaseDiscoveryService } from '@/modules/use-case-discovery/service/use-case-discovery-service';

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'useCase');
    const { id: engagementId } = await params;
    const body = await req.json().catch(() => ({}));
    const options = GenerateUseCasesSchema.parse(body);

    const { workflowRunId } = await useCaseDiscoveryService.generateUseCases(engagementId, ctx, options);

    return apiSuccess({ workflowRunId, message: 'Use case discovery started' });
  } catch (err) {
    return handleApiError(err);
  }
}
