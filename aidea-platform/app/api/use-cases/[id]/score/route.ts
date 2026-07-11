import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { ScoreUseCaseSchema } from '@/modules/prioritization/domain/schema';
import { prioritizationService } from '@/modules/prioritization/service/prioritization-service';

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'useCaseScore');
    const { id } = await params;
    const criteria = ScoreUseCaseSchema.parse(await req.json());

    const score = await prioritizationService.scoreUseCase(id, criteria, ctx);

    return apiSuccess({ score });
  } catch (err) {
    return handleApiError(err);
  }
}
