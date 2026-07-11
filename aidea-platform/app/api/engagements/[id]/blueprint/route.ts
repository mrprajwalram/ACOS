import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { blueprintService } from '@/modules/blueprint/service/blueprint-service';

const GenerateBlueprintSchema = z.object({
  selectedUseCaseIds: z.array(z.string().min(1)).min(1),
  selectedScenarioId: z.string().optional(),
  timeHorizonMonths: z.number().int().positive().max(60).default(36),
});

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'blueprint');
    await checkAiRateLimit(ctx.userId);
    const { id: engagementId } = await params;
    const { selectedUseCaseIds, selectedScenarioId, timeHorizonMonths } = GenerateBlueprintSchema.parse(
      await req.json(),
    );

    const { workflowRunId } = await blueprintService.generateBlueprint(
      engagementId,
      ctx.tenantId,
      ctx.userId,
      selectedUseCaseIds,
      selectedScenarioId,
      timeHorizonMonths,
    );

    return apiSuccess({ workflowRunId });
  } catch (err) {
    return handleApiError(err);
  }
}
