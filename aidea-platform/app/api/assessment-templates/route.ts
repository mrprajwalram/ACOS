import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { getTemplatesByIndustry } from '@/modules/assessment/service/template-service';

export async function GET(req: NextRequest) {
  try {
    await checkApiAuth('read', 'assessmentTemplate');
    const industry = req.nextUrl.searchParams.get('industry') ?? undefined;
    const templates = await getTemplatesByIndustry(industry);
    return apiSuccess({ templates });
  } catch (err) {
    return handleApiError(err);
  }
}
