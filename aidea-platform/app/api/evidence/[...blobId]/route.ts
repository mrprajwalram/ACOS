import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { getEvidenceUrl } from '@/lib/storage/blob';
import { apiError, apiSuccess, handleApiError } from '@/lib/utils/api-response';

type RouteParams = { params: Promise<{ blobId: string[] }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('read', 'assessmentResponse');
    const { blobId: blobIdSegments } = await params;
    const blobId = blobIdSegments.join('/');

    // The blob path is namespaced by tenantId as its first segment — enforce that the
    // caller's own tenant matches before resolving a URL, so one tenant can never fetch
    // another tenant's evidence by guessing/enumerating blob paths.
    const [tenantId] = blobId.split('/');
    if (tenantId !== ctx.tenantId) {
      return apiError('TENANT_ACCESS_DENIED', 'Access denied to this evidence file', 403);
    }

    const url = await getEvidenceUrl(blobId);
    return apiSuccess({ url });
  } catch (err) {
    return handleApiError(err);
  }
}
