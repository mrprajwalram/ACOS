import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiError, apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { logAuditEvent } from '@/lib/utils/audit';
import type { MaturityScoreResult } from '@/modules/maturity-index/domain/types';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { frameworkRepository } from '@/modules/framework-library/repository/framework-repository';
import { quadrantService } from '@/modules/framework-library/service/quadrant-service';
import { nanoid } from 'nanoid';

const EvaluateFrameworkSchema = z.object({ frameworkId: z.string().min(1) });

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'frameworkResult');
    const { id: engagementId } = await params;
    const { frameworkId } = EvaluateFrameworkSchema.parse(await req.json());

    const scoreRow = await maturityRepository.getLatestMaturityScore(engagementId, ctx.tenantId);
    if (!scoreRow) {
      return apiError('CONFLICT', 'No maturity score exists yet for this engagement', 409);
    }

    const maturityScore: MaturityScoreResult = {
      overallScore: scoreRow.overallScore,
      maturityBand: scoreRow.maturityBand,
      dimensionScores: Object.entries(scoreRow.dimensionScoresJson).map(([dimensionId, normalizedScore]) => ({
        dimensionId,
        dimensionName: dimensionId,
        dimensionWeight: 0,
        rawScore: normalizedScore / 20,
        normalizedScore,
      })),
      personaScores: scoreRow.personaScoresJson,
      confidenceScore: scoreRow.confidenceScore,
      personaDivergence: [],
      calculationVersion: scoreRow.calculationVersion,
    };

    const placement = await quadrantService.evaluateFramework(frameworkId, maturityScore);

    const saved = await frameworkRepository.saveFrameworkResult({
      id: nanoid(),
      engagementId,
      tenantId: ctx.tenantId,
      frameworkId,
      xScore: placement.xScore,
      yScore: placement.yScore,
      quadrant: placement.quadrantName,
      interpretation: placement.interpretation,
    });

    const requestId = req.headers.get('x-request-id');
    await logAuditEvent({
      action: 'FRAMEWORK_EVALUATED',
      entityType: 'frameworkResult',
      entityId: saved.id,
      ctx,
      after: { frameworkId, quadrant: placement.quadrantName },
      ...(requestId ? { requestId } : {}),
    });

    return apiSuccess({ result: { ...saved, ...placement } }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
