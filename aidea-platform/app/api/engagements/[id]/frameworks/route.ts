import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { evaluateAndSaveFramework } from '@/modules/framework-library/service/framework-result-service';

const EvaluateFrameworkSchema = z.object({ frameworkId: z.string().min(1) });

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'frameworkResult');
    const { id: engagementId } = await params;
    const { frameworkId } = EvaluateFrameworkSchema.parse(await req.json());

    const { saved, placement } = await evaluateAndSaveFramework(engagementId, frameworkId, ctx);

    return apiSuccess({ result: { ...saved, ...placement } }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
