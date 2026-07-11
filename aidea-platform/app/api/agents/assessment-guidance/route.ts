import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { runAssessmentGuidanceAgent } from '@/lib/agents/assessment-guidance/run';
import { getAssessmentRun } from '@/modules/assessment/service/assessment-run-service';

const GuidanceRequestSchema = z.object({
  run_id: z.string().min(1),
  persona: z.string(),
  question_text: z.string(),
  question_type: z.string(),
  guidance_text: z.string().optional(),
  previous_response: z.unknown().optional(),
  engagement_context: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ctx = await checkApiAuth('read', 'assessmentRun');
    await checkAiRateLimit(ctx.userId);
    const { run_id, ...input } = GuidanceRequestSchema.parse(await req.json());

    const run = await getAssessmentRun(run_id, ctx.tenantId);

    const { output } = await runAssessmentGuidanceAgent(input, {
      engagementId: run.engagementId,
      tenantId: ctx.tenantId,
    });

    return apiSuccess({ result: output });
  } catch (err) {
    return handleApiError(err);
  }
}
