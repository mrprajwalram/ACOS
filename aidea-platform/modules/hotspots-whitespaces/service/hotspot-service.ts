import { and, desc, eq } from 'drizzle-orm';

import { runHotspotsWhitespacesAgent } from '@/lib/agents/hotspots-whitespaces/run';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { getDb } from '@/lib/db';
import { logAuditEvent } from '@/lib/utils/audit';
import { aiArtifacts } from '@/db/schema';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';
import { workshopRepository } from '@/modules/workshop-input/repository/workshop-repository';

import type { HotspotsAnalysis } from '../domain/types';

export class UseCasesRequiredError extends Error {
  readonly code = 'USE_CASES_REQUIRED';
  constructor() {
    super('USE_CASES_REQUIRED: Validate at least one use case before generating hotspots');
    this.name = 'UseCasesRequiredError';
  }
}

export class MaturityScoreRequiredError extends Error {
  readonly code = 'MATURITY_SCORE_REQUIRED';
  constructor() {
    super('MATURITY_SCORE_REQUIRED: Calculate a maturity score first');
    this.name = 'MaturityScoreRequiredError';
  }
}

function toHotspotsAnalysis(row: {
  id: string;
  outputJson: unknown;
  assumptionsJson: string[];
  status: HotspotsAnalysis['artifactStatus'];
  createdAt: Date;
}): HotspotsAnalysis {
  const output = row.outputJson as {
    hotspots: Array<{ name: string; value_leakage: string; severity: 'low' | 'medium' | 'high' }>;
    whitespaces: Array<{ name: string; growth_angle: string; strategic_relevance: 'low' | 'medium' | 'high' }>;
    heatmap: Array<{ area: string; pain: number; future_value: number }>;
  };

  return {
    hotspots: output.hotspots.map((h) => ({ name: h.name, valueLeakage: h.value_leakage, severity: h.severity })),
    whitespaces: output.whitespaces.map((w) => ({
      name: w.name,
      growthAngle: w.growth_angle,
      strategicRelevance: w.strategic_relevance,
    })),
    heatmap: output.heatmap.map((h) => ({ area: h.area, pain: h.pain, futureValue: h.future_value })),
    assumptions: row.assumptionsJson,
    artifactId: row.id,
    artifactStatus: row.status,
    generatedAt: row.createdAt,
  };
}

export const hotspotService = {
  /**
   * Manually-triggered regenerate path — requires at least one VALIDATED use case (the
   * eager first pass runs automatically inside `generate-use-case-portfolio` before any
   * validation has happened; this call produces a fresher, validation-informed view).
   */
  async generateHotspotsAnalysis(engagementId: string, ctx: AuthContext): Promise<HotspotsAnalysis> {
    assertCan(ctx.role, 'create', 'aiArtifact');
    await checkAiRateLimit(ctx.userId);

    const [useCases, maturityScore, painPoints, engagement] = await Promise.all([
      useCaseRepository.getUseCasesForEngagement(engagementId, ctx.tenantId, { status: 'VALIDATED' }),
      maturityRepository.getLatestMaturityScore(engagementId, ctx.tenantId),
      workshopRepository.listPainPointsForEngagement(engagementId, ctx.tenantId),
      engagementRepository.getEngagement(engagementId, ctx.tenantId),
    ]);

    if (!maturityScore) throw new MaturityScoreRequiredError();
    if (useCases.length === 0) throw new UseCasesRequiredError();

    const agentResult = await runHotspotsWhitespacesAgent(
      {
        use_cases: useCases.map((uc) => ({
          id: uc.id,
          value_chain_stage: uc.valueChainStage,
          value_driver: uc.valueDriver,
          complexity: uc.complexity,
        })),
        pain_points: painPoints.map((p) => ({
          business_function: p.businessFunction ?? 'General',
          severity: p.severity,
        })),
        maturity_scores: maturityScore.dimensionScoresJson,
        industry: engagement?.client?.industry ?? 'OTHER',
      },
      { engagementId, tenantId: ctx.tenantId },
    );

    await logAuditEvent({
      action: 'AI_GENERATION_RUN',
      entityType: 'engagement',
      entityId: engagementId,
      ctx,
      after: { artifactType: 'HOTSPOTS_WHITESPACES', artifactId: agentResult.artifactId },
    });

    const db = getDb();
    const row = await db.query.aiArtifacts.findFirst({ where: eq(aiArtifacts.id, agentResult.artifactId) });
    if (!row) throw new Error('INTERNAL_ERROR: hotspots artifact not found after generation');

    return toHotspotsAnalysis(row);
  },

  /**
   * Returns the latest hotspots/whitespaces artifact regardless of approval status — no
   * dedicated review task is ever created for this artifact type (only the parent
   * USE_CASE_PORTFOLIO artifact from the discovery workflow is gated), so displaying only
   * `APPROVED` rows would mean this view never renders under current workflow behavior.
   */
  async getLatestAnalysis(engagementId: string, tenantId: string): Promise<HotspotsAnalysis | null> {
    const db = getDb();
    const [row] = await db
      .select()
      .from(aiArtifacts)
      .where(
        and(
          eq(aiArtifacts.engagementId, engagementId),
          eq(aiArtifacts.tenantId, tenantId),
          eq(aiArtifacts.artifactType, 'HOTSPOTS_WHITESPACES'),
        ),
      )
      .orderBy(desc(aiArtifacts.createdAt))
      .limit(1);
    if (!row) return null;
    return toHotspotsAnalysis(row);
  },
};
