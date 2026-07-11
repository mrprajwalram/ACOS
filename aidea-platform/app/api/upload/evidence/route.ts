import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { uploadEvidence } from '@/lib/storage/blob';
import { apiError, apiSuccess, handleApiError } from '@/lib/utils/api-response';

export async function POST(req: NextRequest) {
  try {
    const ctx = await checkApiAuth('create', 'assessmentResponse');

    const formData = await req.formData();
    const file = formData.get('file');
    const engagementId = formData.get('engagementId');
    if (!(file instanceof File) || typeof engagementId !== 'string' || !engagementId) {
      return apiError('VALIDATION_FAILED', 'file and engagementId are required', 422);
    }

    const result = await uploadEvidence(file, ctx.tenantId, engagementId);

    return apiSuccess(result, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
