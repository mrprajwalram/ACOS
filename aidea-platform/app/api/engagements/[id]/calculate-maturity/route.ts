import { nanoid } from 'nanoid';
import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import { isDemoMode } from '@/lib/auth/demo';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { logAuditEvent } from '@/lib/utils/audit';
import { inngest } from '@/lib/workflow/inngest';
import { assessmentRunService } from '@/modules/assessment/service/assessment-run-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { scoringService } from '@/modules/maturity-index/service/scoring-service';

const CalculateMaturitySchema = z.object({ assessmentRunId: z.string().min(1) });

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'maturityScore');
    // Skip Redis-backed rate limiting in demo mode (Redis may not be configured locally).
    if (!isDemoMode()) await checkAiRateLimit(ctx.userId);
    const { id: engagementId } = await params;
    const { assessmentRunId } = CalculateMaturitySchema.parse(await req.json());

    const requestId = req.headers.get('x-request-id');

    // In demo mode run the scoring pipeline synchronously so there is no
    // dependency on a running Inngest worker. The AI interpretation agent
    // (Bedrock) is still called — it just runs inline instead of in a job.
    if (isDemoMode()) {
      const data = await assessmentRunService.getResponsesForScoring(assessmentRunId, ctx.tenantId);
      const result = await scoringService.calculateMaturityScore(
        assessmentRunId,
        data.responses,
        data.dimensions,
        data.stakeholders,
        data.clientIndustry,
        data.clientSegment,
        false,
      );
      await maturityRepository.saveMaturityScore({
        id: nanoid(),
        engagementId,
        tenantId: ctx.tenantId,
        assessmentRunId,
        overallScore: result.overallScore,
        maturityBand: result.maturityBand,
        dimensionScoresJson: Object.fromEntries(
          result.dimensionScores.map((d) => [d.dimensionId, d.normalizedScore]),
        ),
        personaScoresJson: result.personaScores,
        benchmarkComparisonJson: result.benchmarkComparison ?? null,
        confidenceScore: result.confidenceScore,
        calculationVersion: result.calculationVersion,
      });
      await assessmentRunService.markRunScored(assessmentRunId, ctx.tenantId);
      await logAuditEvent({
        action: 'MATURITY_SCORED',
        entityType: 'engagement',
        entityId: engagementId,
        ctx,
        after: { assessmentRunId, mode: 'demo-sync' },
        ...(requestId ? { requestId } : {}),
      });
      return apiSuccess({ message: 'Maturity score calculated', score: result.overallScore, band: result.maturityBand });
    }

    const { ids } = await inngest.send({
      name: 'aidea/maturity-report.generate',
      data: { engagementId, assessmentRunId, tenantId: ctx.tenantId, triggeredBy: ctx.userId },
    });

    await logAuditEvent({
      action: 'MATURITY_SCORED',
      entityType: 'engagement',
      entityId: engagementId,
      ctx,
      after: { assessmentRunId },
      ...(requestId ? { requestId } : {}),
    });

    return apiSuccess({ workflowRunId: ids[0] ?? null, message: 'Maturity calculation started' });
  } catch (err) {
    return handleApiError(err);
  }
}
