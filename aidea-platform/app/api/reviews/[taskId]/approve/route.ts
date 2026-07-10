import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { reviewTaskService } from '@/modules/expert-audit/service/review-task-service';

const ApproveReviewSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED', 'NEEDS_REVISION']),
  comments: z.string().max(4000).optional(),
  requiredEdits: z.array(z.string()).optional(),
});

type RouteParams = { params: Promise<{ taskId: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('approve', 'aiArtifact');
    const { taskId } = await params;
    const body = ApproveReviewSchema.parse(await req.json());
    // `exactOptionalPropertyTypes` forbids passing `T | undefined` for Zod's `.optional()`
    // fields into `completeReview`'s plain-optional (`T?`) parameter type — omit absent keys.
    const decision = {
      decision: body.decision,
      ...(body.comments !== undefined ? { comments: body.comments } : {}),
      ...(body.requiredEdits !== undefined ? { requiredEdits: body.requiredEdits } : {}),
    };
    // `completeReview` already logs ARTIFACT_APPROVED / ARTIFACT_REJECTED / ARTIFACT_REVISED
    // internally and sends the `aidea/artifact.approved` Inngest event on approval.
    const review = await reviewTaskService.completeReview(taskId, decision, ctx);
    return apiSuccess({ review });
  } catch (err) {
    return handleApiError(err);
  }
}
