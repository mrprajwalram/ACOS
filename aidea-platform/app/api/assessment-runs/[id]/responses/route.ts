import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiError, apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { getAssessmentRun } from '@/modules/assessment/service/assessment-run-service';
import { SaveResponsesSchema } from '@/modules/assessment/domain/schema';
import { saveResponses } from '@/modules/assessment/service/response-service';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'assessmentResponse');
    const { id } = await params;
    const run = await getAssessmentRun(id, ctx.tenantId);

    const stakeholders = await engagementRepository.listStakeholders(run.engagementId, ctx.tenantId);
    const ownStakeholder = stakeholders.find((s) => s.userId === ctx.userId);
    if (!ownStakeholder) {
      return apiError('FORBIDDEN', 'No stakeholder record found for the current user on this engagement', 403);
    }

    const body = SaveResponsesSchema.parse(await req.json());
    // `saveResponses` already logs ASSESSMENT_SUBMITTED internally when `submit=true` —
    // logging again here would double-write the audit trail.
    const result = await saveResponses(id, ownStakeholder.id, body, ctx);
    return apiSuccess(result);
  } catch (err) {
    return handleApiError(err);
  }
}
