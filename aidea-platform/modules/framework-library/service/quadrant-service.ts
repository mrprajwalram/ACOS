import { getFrameworkById } from '@/modules/knowledge-repository/service/content-service';
import type { FrameworkDefinition } from '@/modules/knowledge-repository/domain/types';
import type { MaturityScoreResult } from '@/modules/maturity-index/domain/types';

import type { QuadrantPlacement } from '../domain/types';

export class FrameworkNotFoundError extends Error {
  readonly code = 'NOT_FOUND';
  constructor(frameworkId: string) {
    super(`Framework not found: ${frameworkId}`);
    this.name = 'FrameworkNotFoundError';
  }
}

export class QuadrantGapError extends Error {
  readonly code = 'INTERNAL_ERROR';
  constructor(frameworkId: string, xScore: number, yScore: number) {
    super(`No quadrant matched for x=${xScore}, y=${yScore} in framework ${frameworkId}`);
    this.name = 'QuadrantGapError';
  }
}

/**
 * Deterministic — no AI involved. Maps two maturity dimension scores onto a
 * framework's 2x2 axes, then resolves the matching quadrant rule.
 */
export async function evaluateFramework(
  frameworkId: string,
  maturityScore: MaturityScoreResult,
): Promise<QuadrantPlacement> {
  const framework = await getFrameworkById(frameworkId);
  if (!framework) throw new FrameworkNotFoundError(frameworkId);
  return evaluateFrameworkSync(framework, maturityScore);
}

/**
 * Pure, synchronous core of the evaluation — split out so unit tests can exercise
 * boundary conditions without hitting the database.
 */
export function evaluateFrameworkSync(
  framework: FrameworkDefinition,
  maturityScore: Pick<MaturityScoreResult, 'dimensionScores'>,
): QuadrantPlacement {
  const xDim = maturityScore.dimensionScores.find((d) => d.dimensionId === framework.xAxisSourceMetric);
  const yDim = maturityScore.dimensionScores.find((d) => d.dimensionId === framework.yAxisSourceMetric);

  const xScore = xDim?.normalizedScore ?? 50;
  const yScore = yDim?.normalizedScore ?? 50;

  const quadrant = framework.quadrantRules.find(
    (q) => xScore >= q.xMin && xScore <= q.xMax && yScore >= q.yMin && yScore <= q.yMax,
  );

  if (!quadrant) {
    throw new QuadrantGapError(framework.id, xScore, yScore);
  }

  return {
    frameworkId: framework.id,
    frameworkName: framework.name,
    xAxisName: framework.xAxisName,
    yAxisName: framework.yAxisName,
    xScore,
    yScore,
    quadrantName: quadrant.name,
    interpretation: quadrant.interpretation,
    recommendedActions: quadrant.recommendedActions,
  };
}

export const quadrantService = { evaluateFramework, evaluateFrameworkSync };
