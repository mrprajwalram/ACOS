import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { runOrchestratorAgent } from '@/lib/agents/orchestrator/run';
import { engagementService, NotFoundError } from '@/modules/engagement/service/engagement-service';

const OrchestrateRequestSchema = z.object({
  engagement_id: z.string().min(1),
  current_phase: z.enum([
    'intake', 'assessment', 'diagnosis', 'discovery', 'prioritization',
    'business_case', 'risk', 'simulation', 'blueprint', 'review', 'report',
  ]),
  user_action: z.string(),
  available_artifacts: z.array(z.string()),
});

export async function POST(req: NextRequest) {
  try {
    const ctx = await checkApiAuth('read', 'engagement');
    await checkAiRateLimit(ctx.userId);
    const input = OrchestrateRequestSchema.parse(await req.json());

    const engagement = await engagementService.getEngagement(input.engagement_id, ctx);
    if (!engagement) throw new NotFoundError('engagement', input.engagement_id);

    const { output } = await runOrchestratorAgent(input, {
      engagementId: input.engagement_id,
      tenantId: ctx.tenantId,
    });

    return apiSuccess({ result: output });
  } catch (err) {
    return handleApiError(err);
  }
}
