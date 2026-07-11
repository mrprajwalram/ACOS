import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import { isDemoMode } from '@/lib/auth/demo';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { inngest } from '@/lib/workflow/inngest';
import { CreateSimulationScenarioSchema } from '@/modules/simulator/domain/schema';
import { simulationService } from '@/modules/simulator/service/simulation-service';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('read', 'simulationScenario');
    const { id: engagementId } = await params;

    const scenarios = await simulationService.listScenarios(engagementId, ctx);

    return apiSuccess({ scenarios });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'simulationScenario');
    const { id: engagementId } = await params;
    const body = CreateSimulationScenarioSchema.parse(await req.json());

    // In demo mode skip Inngest — createScenario already runs the full pipeline synchronously.
    if (isDemoMode()) {
      const scenario = await simulationService.createScenario(
        engagementId,
        ctx.tenantId,
        body.name,
        body.selectedInitiativeIds,
        ctx.userId,
        ctx,
      );
      return apiSuccess({ workflowRunId: null, scenario });
    }

    await checkAiRateLimit(ctx.userId);

    const { ids } = await inngest.send({
      name: 'aidea/simulation.run',
      data: {
        engagementId,
        tenantId: ctx.tenantId,
        scenarioName: body.name,
        selectedInitiativeIds: body.selectedInitiativeIds,
        createdBy: ctx.userId,
      },
    });

    return apiSuccess({ workflowRunId: ids[0] ?? null });
  } catch (err) {
    return handleApiError(err);
  }
}
