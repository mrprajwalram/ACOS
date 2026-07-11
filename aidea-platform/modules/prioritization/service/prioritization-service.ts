import { and, desc, eq } from 'drizzle-orm';

import { aiArtifacts } from '@/db/schema';
import { runPrioritizationAgent } from '@/lib/agents/prioritization/run';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { getDb } from '@/lib/db';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';

import { DEFAULT_SCORING_WEIGHTS } from '../domain/types';
import type { PriorityBand, PriorityPortfolio, ScoredUseCase, ScoringWeights, UseCaseScoringCriteria } from '../domain/types';
import { useCaseScoreRepository } from '../repository/prioritization-repository';

export class NoScoresError extends Error {
  readonly code = 'USE_CASE_SCORES_REQUIRED';
  constructor() {
    super('USE_CASE_SCORES_REQUIRED: Score at least one use case first');
    this.name = 'NoScoresError';
  }
}

/**
 * Deterministic weighted score — pure, synchronous, no DB, no AI. `executionComplexity`
 * and `risk` are inverted (higher raw score = worse) so their weights apply to
 * `(11 - rawScore)`.
 */
export function scoreUseCaseSync(
  criteria: UseCaseScoringCriteria,
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS,
): { weightedScore: number; priorityBand: PriorityBand } {
  const rawScore =
    criteria.businessValue * weights.businessValue +
    criteria.revenueImpact * weights.revenueImpact +
    criteria.costReduction * weights.costReduction +
    criteria.marginImprovement * weights.marginImprovement +
    criteria.customerImpact * weights.customerImpact +
    criteria.strategicImportance * weights.strategicImportance +
    criteria.dataReadiness * weights.dataReadiness +
    criteria.techReadiness * weights.techReadiness +
    (11 - criteria.executionComplexity) * weights.executionComplexity +
    (11 - criteria.risk) * weights.risk +
    criteria.timeToValue * weights.timeToValue;

  const weightedScore = Math.round(rawScore * 10 * 100) / 100;
  const priorityBand = assignPriorityBand(weightedScore, criteria);
  return { weightedScore, priorityBand };
}

export function assignPriorityBand(score: number, criteria: UseCaseScoringCriteria): PriorityBand {
  const complexityOk = criteria.executionComplexity <= 5;
  const dataReady = criteria.dataReadiness >= 6;
  const valueHigh = criteria.businessValue >= 7;

  if (score >= 70 && complexityOk && dataReady) return 'QUICK_WIN';
  if (score >= 60 && valueHigh) return 'STRATEGIC_BET';
  if (score >= 40 && !complexityOk) return 'FOUNDATION';
  return 'DEFER';
}

export const prioritizationService = {
  scoreUseCaseSync,
  assignPriorityBand,

  /**
   * Scores a single use case deterministically and persists it. Called by the
   * Use Case Score API — synchronous, no workflow, no AI.
   */
  async scoreUseCase(
    useCaseId: string,
    criteria: UseCaseScoringCriteria,
    ctx: AuthContext,
    weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS,
  ): Promise<ScoredUseCase> {
    assertCan(ctx.role, 'create', 'useCaseScore');

    const { weightedScore, priorityBand } = scoreUseCaseSync(criteria, weights);

    await useCaseScoreRepository.upsertUseCaseScore({
      useCaseId,
      tenantId: ctx.tenantId,
      ...criteria,
      weightedScore,
      priorityBand,
    });

    const uc = await useCaseRepository.getUseCaseById(useCaseId, ctx.tenantId);
    return { useCaseId, title: uc?.title ?? '', weightedScore, priorityBand, rationale: '', scores: criteria };
  },

  /**
   * Manual-trigger narrative generation across the scored portfolio. The agent's
   * `priority_category` output is rationale-only — it must never override the
   * deterministic `priorityBand` already stored on each score row.
   */
  async generatePortfolioNarrative(engagementId: string, ctx: AuthContext): Promise<PriorityPortfolio> {
    assertCan(ctx.role, 'create', 'aiArtifact');
    await checkAiRateLimit(ctx.userId);

    const scoredRows = await useCaseScoreRepository.listForEngagement(engagementId, ctx.tenantId);
    if (scoredRows.length === 0) throw new NoScoresError();

    const engagement = await engagementRepository.getEngagement(engagementId, ctx.tenantId);

    const agentResult = await runPrioritizationAgent(
      {
        scored_use_cases: scoredRows.map((s) => ({
          use_case_id: s.useCaseId,
          title: s.title,
          weighted_score: s.weightedScore,
          priority_band: s.priorityBand,
          scores: {
            businessValue: s.businessValue,
            revenueImpact: s.revenueImpact,
            costReduction: s.costReduction,
            marginImprovement: s.marginImprovement,
            customerImpact: s.customerImpact,
            strategicImportance: s.strategicImportance,
            dataReadiness: s.dataReadiness,
            techReadiness: s.techReadiness,
            executionComplexity: s.executionComplexity,
            risk: s.risk,
            timeToValue: s.timeToValue,
          },
        })),
        engagement_context: engagement?.scope ?? '',
        strategic_priorities: engagement?.objectivesJson ?? [],
      },
      { engagementId, tenantId: ctx.tenantId },
    );

    const rationaleByUseCaseId = new Map(agentResult.output.ranked_use_cases.map((r) => [r.use_case_id, r.rationale]));

    const enriched: ScoredUseCase[] = scoredRows
      .map((s) => ({
        useCaseId: s.useCaseId,
        title: s.title,
        weightedScore: s.weightedScore,
        priorityBand: s.priorityBand,
        rationale: rationaleByUseCaseId.get(s.useCaseId) ?? '',
        scores: {
          businessValue: s.businessValue,
          revenueImpact: s.revenueImpact,
          costReduction: s.costReduction,
          marginImprovement: s.marginImprovement,
          customerImpact: s.customerImpact,
          strategicImportance: s.strategicImportance,
          dataReadiness: s.dataReadiness,
          techReadiness: s.techReadiness,
          executionComplexity: s.executionComplexity,
          risk: s.risk,
          timeToValue: s.timeToValue,
        },
      }))
      .sort((a, b) => b.weightedScore - a.weightedScore);

    return {
      scoredUseCases: enriched,
      portfolioNarrative: agentResult.output.portfolio_narrative,
      artifactId: agentResult.artifactId,
      quickWins: enriched.filter((uc) => uc.priorityBand === 'QUICK_WIN'),
      strategicBets: enriched.filter((uc) => uc.priorityBand === 'STRATEGIC_BET'),
      foundations: enriched.filter((uc) => uc.priorityBand === 'FOUNDATION'),
      deferred: enriched.filter((uc) => uc.priorityBand === 'DEFER'),
    };
  },

  /**
   * Returns the latest portfolio narrative text (if one has been generated), or null.
   * Follows the same ad-hoc `aiArtifacts` query precedent used by hotspots — no
   * dedicated persistence table exists for prioritization narratives.
   */
  async getLatestNarrative(engagementId: string, tenantId: string): Promise<string | null> {
    const db = getDb();
    const [row] = await db
      .select()
      .from(aiArtifacts)
      .where(
        and(
          eq(aiArtifacts.engagementId, engagementId),
          eq(aiArtifacts.tenantId, tenantId),
          eq(aiArtifacts.artifactType, 'PRIORITIZATION'),
        ),
      )
      .orderBy(desc(aiArtifacts.createdAt))
      .limit(1);
    if (!row) return null;
    return (row.outputJson as { portfolio_narrative: string }).portfolio_narrative;
  },
};
