import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { prioritizationService } from '@/modules/prioritization/service/prioritization-service';

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'aiArtifact');
    const { id: engagementId } = await params;

    const portfolio = await prioritizationService.generatePortfolioNarrative(engagementId, ctx);

    return apiSuccess({ portfolio });
  } catch (err) {
    return handleApiError(err);
  }
}
