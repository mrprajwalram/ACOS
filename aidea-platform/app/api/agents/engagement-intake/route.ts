import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { checkAiRateLimit } from '@/lib/ai/rate-limit';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { runEngagementIntakeAgent } from '@/lib/agents/engagement-intake/run';
import { engagementService, NotFoundError } from '@/modules/engagement/service/engagement-service';

const IntakeRequestSchema = z.object({
  engagement_id: z.string().min(1),
  client_name: z.string(),
  industry: z.string(),
  company_profile: z.record(z.unknown()),
  engagement_objectives: z.string(),
  stakeholder_list: z.array(z.object({ name: z.string(), role: z.string() })).optional(),
  transformation_ambition: z.string().optional(),
  known_constraints: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ctx = await checkApiAuth('create', 'engagement');
    await checkAiRateLimit(ctx.userId);
    const { engagement_id, ...input } = IntakeRequestSchema.parse(await req.json());

    const engagement = await engagementService.getEngagement(engagement_id, ctx);
    if (!engagement) throw new NotFoundError('engagement', engagement_id);

    const { output } = await runEngagementIntakeAgent(input, {
      engagementId: engagement_id,
      tenantId: ctx.tenantId,
    });

    return apiSuccess({ result: output });
  } catch (err) {
    return handleApiError(err);
  }
}
