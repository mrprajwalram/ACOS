import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { PreviewSimulationSchema } from '@/modules/simulator/domain/schema';
import { simulationService } from '@/modules/simulator/service/simulation-service';

type RouteParams = { params: Promise<{ id: string }> };

/**
 * Deterministic-only endpoint — no AI call, no persistence. Calls `calculateUplift`
 * directly and synchronously so the live preview in `SimulatorWorkbench` stays snappy
 * (target < 200ms) as the consultant toggles initiative selections.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('read', 'simulationScenario');
    const { id: engagementId } = await params;
    const { selectedInitiativeIds } = PreviewSimulationSchema.parse(await req.json());

    const upliftResult = await simulationService.calculateUplift(engagementId, selectedInitiativeIds, ctx.tenantId);

    return apiSuccess({ upliftResult });
  } catch (err) {
    return handleApiError(err);
  }
}
