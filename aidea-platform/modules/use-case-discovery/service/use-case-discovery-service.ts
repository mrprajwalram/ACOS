import type { z } from 'zod';

import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { assertTenantOwnership } from '@/lib/auth/tenant';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import { logAuditEvent } from '@/lib/utils/audit';
import { inngest } from '@/lib/workflow/inngest';

import type { GenerateUseCasesSchema, ValidateUseCaseSchema } from '../domain/schema';
import { useCaseRepository } from '../repository/use-case-repository';

export class UseCaseNotFoundError extends Error {
  readonly code = 'NOT_FOUND';
  constructor(useCaseId: string) {
    super(`Use case not found: ${useCaseId}`);
    this.name = 'UseCaseNotFoundError';
  }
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
