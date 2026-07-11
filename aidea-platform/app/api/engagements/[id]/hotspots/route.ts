import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { hotspotService } from '@/modules/hotspots-whitespaces/service/hotspot-service';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('read', 'aiArtifact');
    const { id: engagementId } = await params;

    const analysis = await hotspotService.getLatestAnalysis(engagementId, ctx.tenantId);

    return apiSuccess({ analysis });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'aiArtifact');
    const { id: engagementId } = await params;

    const analysis = await hotspotService.generateHotspotsAnalysis(engagementId, ctx);

    return apiSuccess({ analysis });
  } catch (err) {
    return handleApiError(err);
  }
}
