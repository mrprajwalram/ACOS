import type { z } from 'zod';

import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { assertTenantOwnership } from '@/lib/auth/tenant';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import { isDemoMode } from '@/lib/auth/demo';
import { runUseCaseDiscoveryAgent } from '@/lib/agents/use-case-discovery/run';
import { logAuditEvent } from '@/lib/utils/audit';
import { inngest } from '@/lib/workflow/inngest';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
import { reviewTaskService } from '@/modules/expert-audit/service/review-task-service';
import {
  getUseCaseTemplatesByIndustryAndStage,
  getValueChainMap,
} from '@/modules/knowledge-repository/service/content-service';
import { getAssessmentRun } from '@/modules/assessment/service/assessment-run-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { getDimensionsByTemplateId } from '@/modules/knowledge-repository/service/content-service';

import type { GenerateUseCasesSchema, ValidateUseCaseSchema } from '../domain/schema';
import { useCaseRepository } from '../repository/use-case-repository';

export class UseCaseNotFoundError extends Error {
  readonly code = 'NOT_FOUND';
  constructor(useCaseId: string) {
    super(`Use case not found: ${useCaseId}`);
    this.name = 'UseCaseNotFoundError';
  }
}

async function runSyncForDemo(
  engagementId: string,
  tenantId: string,
  triggeredBy: string,
  options: z.infer<typeof GenerateUseCasesSchema>,
): Promise<void> {
  const { prioritizeGaps = true, maxUseCases = 8 } = options;

  const engagement = await engagementRepository.getEngagement(engagementId, tenantId);
  if (!engagement) throw new Error(`Engagement not found: ${engagementId}`);
  const industry = engagement.client?.industry ?? 'OTHER';

  // Build maturity gaps from the latest score
  let maturityGaps: Array<{ dimensionId: string; dimensionName: string; score: number; significance: 'low' | 'medium' | 'high' }> = [];
  if (prioritizeGaps) {
    const maturityScoreRow = await maturityRepository.getLatestMaturityScore(engagementId, tenantId);
    if (maturityScoreRow) {
      const assessmentRun = await getAssessmentRun(maturityScoreRow.assessmentRunId, tenantId);
      const dimensions = await getDimensionsByTemplateId(assessmentRun.assessmentTemplateId);
      const scored = dimensions.map((dim) => {
        const score = maturityScoreRow.dimensionScoresJson[dim.id] ?? 0;
        const significance: 'low' | 'medium' | 'high' = score < 40 ? 'high' : score < 60 ? 'medium' : 'low';
        return { dimensionId: dim.id, dimensionName: dim.name, score, significance };
      });
      maturityGaps = scored.filter((s) => s.score < 70);
      if (maturityGaps.length === 0) maturityGaps = [...scored].sort((a, b) => a.score - b.score).slice(0, 3);
    }
  }

  const valueChainMap = await getValueChainMap(industry, industry);
  const valueChainStages = (valueChainMap?.stagesJson ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
  }));

  const useCaseTemplates = await getUseCaseTemplatesByIndustryAndStage(industry);
  const availableEnablers = Array.from(new Set(useCaseTemplates.flatMap((t) => t.recommendedEnablersJson ?? [])));

  const result = await runUseCaseDiscoveryAgent(
    {
      industry,
      value_chain_stages: valueChainStages,
      maturity_gaps: maturityGaps.map((g) => ({
        dimension_id: g.dimensionId,
        dimension_name: g.dimensionName,
        score: g.score,
        significance: g.significance,
      })),
      pain_points: [],
      business_objectives: engagement.objectivesJson,
      available_enablers: availableEnablers,
    },
    { engagementId, tenantId },
  );

  const saved = await useCaseRepository.saveUseCases(
    engagementId,
    tenantId,
    result.output.use_cases.slice(0, maxUseCases),
  );

  const systemCtx: AuthContext = { userId: triggeredBy, tenantId, role: 'CONSULTANT', clerkUserId: '', orgId: '' };
  await logAuditEvent({
    action: 'USE_CASE_CREATED',
    entityType: 'engagement',
    entityId: engagementId,
    ctx: systemCtx,
    after: { count: saved.length },
  });

  await reviewTaskService.createReviewTask({
    engagementId,
    tenantId,
    artifactId: result.artifactId,
    assignedTo: triggeredBy,
  });
}

export const useCaseDiscoveryService = {
  /**
   * Triggers the existing `generate-use-case-portfolio` workflow, which owns the actual
   * load-context → agent → persist → review-gate pipeline. This is a thin trigger only.
   */
  async generateUseCases(
    engagementId: string,
    ctx: AuthContext,
    options: z.infer<typeof GenerateUseCasesSchema>,
  ): Promise<{ workflowRunId: string | null }> {
    assertCan(ctx.role, 'create', 'useCase');
    await checkAiRateLimit(ctx.userId);

    // In demo mode bypass Inngest and run the pipeline synchronously.
    if (isDemoMode()) {
      await runSyncForDemo(engagementId, ctx.tenantId, ctx.userId, options);
      return { workflowRunId: null };
    }

    const { ids } = await inngest.send({
      name: 'aidea/use-case-portfolio.generate',
      data: {
        engagementId,
        tenantId: ctx.tenantId,
        triggeredBy: ctx.userId,
        ...options,
      },
    });

    return { workflowRunId: ids[0] ?? null };
  },

  /**
   * Validate or reject an AI-generated use case. CONSULTANT marks it as VALIDATED
   * before it can be scored/prioritized.
   */
  async validateUseCase(
    useCaseId: string,
    patch: z.infer<typeof ValidateUseCaseSchema>,
    ctx: AuthContext,
  ) {
    assertCan(ctx.role, 'update', 'useCase');

    const existing = await useCaseRepository.getUseCaseById(useCaseId, ctx.tenantId);
    if (!existing) throw new UseCaseNotFoundError(useCaseId);
    assertTenantOwnership(existing.tenantId, ctx, 'useCase', useCaseId);

    const updated = await useCaseRepository.updateUseCaseStatus(useCaseId, ctx.tenantId, patch.status);

    await logAuditEvent({
      action: 'USE_CASE_VALIDATED',
      entityType: 'useCase',
      entityId: useCaseId,
      ctx,
      after: { status: patch.status, ...(patch.reviewNotes ? { reviewNotes: patch.reviewNotes } : {}) },
    });

    return updated;
  },
};
