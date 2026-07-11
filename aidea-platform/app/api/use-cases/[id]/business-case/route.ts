import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import { isDemoMode } from '@/lib/auth/demo';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { inngest } from '@/lib/workflow/inngest';
import { runBusinessCaseAgent } from '@/lib/agents/business-case/run';
import { businessCaseService } from '@/modules/calculator/service/business-case-service';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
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
    const { id: useCaseId } = await params;
    const { calculatorTemplateId, assumptions } = GenerateBusinessCaseSchema.parse(await req.json());

    const useCase = await useCaseRepository.getUseCaseById(useCaseId, ctx.tenantId);
    if (!useCase) throw new Error('NOT_FOUND: use case not found');

    // In demo mode skip Inngest — run the full pipeline synchronously.
    if (isDemoMode()) {
      const calculatorOutput = await businessCaseService.runCalculator(calculatorTemplateId, assumptions);

      const engagement = await engagementRepository.getEngagement(useCase.engagementId, ctx.tenantId);

      const { artifactId, output } = await runBusinessCaseAgent(
        {
          use_case: {
            id: useCaseId,
            title: useCase.title ?? 'General Use Case',
            description: useCase.description ?? '',
            value_driver: (useCase.valueDriver as 'COST' | 'REVENUE' | 'RISK' | 'EXPERIENCE') ?? 'COST',
          },
          calculator_outputs: {
            investment_low: calculatorOutput.investmentLow,
            investment_high: calculatorOutput.investmentHigh,
            benefit_low: calculatorOutput.benefitLow,
            benefit_high: calculatorOutput.benefitHigh,
            payback_low_months: calculatorOutput.paybackLowMonths,
            payback_high_months: calculatorOutput.paybackHighMonths,
            currency: calculatorOutput.currency,
          },
          client_context: engagement?.scope ?? '',
        },
        { engagementId: useCase.engagementId, tenantId: ctx.tenantId },
      );

      const saved = await businessCaseService.save({
        engagementId: useCase.engagementId,
        tenantId: ctx.tenantId,
        useCaseId,
        calculatorTemplateId,
        calculatorOutput,
        agentOutput: output,
        artifactId,
      });

      return apiSuccess({ workflowRunId: null, businessCase: saved });
    }

    await checkAiRateLimit(ctx.userId);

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
