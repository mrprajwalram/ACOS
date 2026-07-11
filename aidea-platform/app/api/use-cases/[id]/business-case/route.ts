import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { inngest } from '@/lib/workflow/inngest';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';

const GenerateBusinessCaseSchema = z.object({
  calculatorTemplateId: z.string().min(1),
  assumptions: z.record(z.unknown()),
  currency: z.enum(['USD', 'INR']).default('USD'),
});

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'businessCase');
    await checkAiRateLimit(ctx.userId);
    const { id: useCaseId } = await params;
    const { calculatorTemplateId, assumptions } = GenerateBusinessCaseSchema.parse(await req.json());

    // Look up the use case's engagementId server-side rather than trusting a
    // client-supplied value, for tenant safety.
    const useCase = await useCaseRepository.getUseCaseById(useCaseId, ctx.tenantId);
    if (!useCase) throw new Error('NOT_FOUND: use case not found');

    const { ids } = await inngest.send({
      name: 'aidea/business-case.generate',
      data: {
        engagementId: useCase.engagementId,
        useCaseId,
        calculatorTemplateId,
        assumptions,
        tenantId: ctx.tenantId,
        triggeredBy: ctx.userId,
      },
    });

    return apiSuccess({ workflowRunId: ids[0] ?? null });
  } catch (err) {
    return handleApiError(err);
  }
}
