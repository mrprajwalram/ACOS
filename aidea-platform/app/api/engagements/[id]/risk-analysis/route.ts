import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { logAuditEvent } from '@/lib/utils/audit';
import { riskAssessmentService } from '@/modules/risk-of-inaction/service/risk-assessment-service';

const RiskAnalysisSchema = z.object({ time_horizon_years: z.number().int().positive().max(10).optional() });

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'riskAnalysis');
    await checkAiRateLimit(ctx.userId);
    const { id: engagementId } = await params;
    const { time_horizon_years } = RiskAnalysisSchema.parse(await req.json().catch(() => ({})));

    const { workflowRunId } = await riskAssessmentService.triggerRiskAnalysis(
      engagementId,
      ctx.tenantId,
      ctx.userId,
      time_horizon_years,
    );

    await logAuditEvent({
      action: 'RISK_ANALYSIS_RUN',
      entityType: 'engagement',
      entityId: engagementId,
      ctx,
      after: { timeHorizonYears: time_horizon_years },
    });

    return apiSuccess({ workflowRunId });
  } catch (err) {
    return handleApiError(err);
  }
}
