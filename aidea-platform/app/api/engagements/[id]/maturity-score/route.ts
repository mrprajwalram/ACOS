import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import type { MaturityScoreResult } from '@/modules/maturity-index/domain/types';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { personaDivergenceFromRow } from '@/modules/maturity-index/service/scoring-service';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('read', 'maturityScore');
    const { id: engagementId } = await params;

    const scoreRow = await maturityRepository.getLatestMaturityScore(engagementId, ctx.tenantId);
    if (!scoreRow) return apiSuccess({ maturityScore: null });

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
      personaDivergence: personaDivergenceFromRow(scoreRow.dimensionScoresJson, scoreRow.personaScoresJson),
      ...(scoreRow.benchmarkComparisonJson
        ? {
            benchmarkComparison: scoreRow.benchmarkComparisonJson as NonNullable<
              MaturityScoreResult['benchmarkComparison']
            >,
          }
        : {}),
      calculationVersion: scoreRow.calculationVersion,
    };

    return apiSuccess({ maturityScore });
  } catch (err) {
    return handleApiError(err);
  }
}
