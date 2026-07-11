import { nanoid } from 'nanoid';

import type { AuthContext } from '@/lib/auth';
import { logAuditEvent } from '@/lib/utils/audit';
import type { MaturityScoreResult } from '@/modules/maturity-index/domain/types';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { personaDivergenceFromRow } from '@/modules/maturity-index/service/scoring-service';
import { getFrameworks } from '@/modules/knowledge-repository/service/content-service';

import { frameworkRepository } from '../repository/framework-repository';
import { quadrantService } from './quadrant-service';

export class MaturityScoreRequiredError extends Error {
  readonly code = 'CONFLICT';
  constructor() {
    super('No maturity score exists yet for this engagement');
    this.name = 'MaturityScoreRequiredError';
  }
}

/**
 * Evaluates one framework and persists the result. Shared by the manual POST
 * route and auto-evaluation on page load — same behavior either way.
 */
export async function evaluateAndSaveFramework(engagementId: string, frameworkId: string, ctx: AuthContext) {
  const scoreRow = await maturityRepository.getLatestMaturityScore(engagementId, ctx.tenantId);
  if (!scoreRow) throw new MaturityScoreRequiredError();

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

  await logAuditEvent({
    action: 'FRAMEWORK_EVALUATED',
    entityType: 'frameworkResult',
    entityId: saved.id,
    ctx,
    after: { frameworkId, quadrant: placement.quadrantName },
  });

  return { saved, placement };
}

/**
 * Evaluates every active framework not yet scored for this engagement.
 * Safe to call repeatedly — only fills gaps, never re-evaluates existing results.
 */
export async function evaluateMissingFrameworks(engagementId: string, ctx: AuthContext) {
  const [allFrameworks, existingResults] = await Promise.all([
    getFrameworks('ACTIVE'),
    frameworkRepository.getFrameworkResultsForEngagement(engagementId, ctx.tenantId),
  ]);

  const evaluatedIds = new Set(existingResults.map((r) => r.frameworkId));
  const missing = allFrameworks.filter((f) => !evaluatedIds.has(f.id));

  for (const framework of missing) {
    await evaluateAndSaveFramework(engagementId, framework.id, ctx);
  }
}

export const frameworkResultService = { evaluateAndSaveFramework, evaluateMissingFrameworks };
