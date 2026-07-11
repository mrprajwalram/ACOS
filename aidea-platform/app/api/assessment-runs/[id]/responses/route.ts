import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { can } from '@/lib/auth/permissions';
import { isDemoMode } from '@/lib/auth/demo';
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
    const body = SaveResponsesSchema.parse(await req.json());

    const stakeholders = await engagementRepository.listStakeholders(run.engagementId, ctx.tenantId);
    const canFacilitate = can(ctx.role, 'create', 'assessmentRun');

    // Prefer the caller's linked stakeholder (client self-serve).
    let target = stakeholders.find((s) => s.userId === ctx.userId);

    // Consultants / managers may enter responses for a specific stakeholder (workshop mode).
    if (!target && body.stakeholderId) {
      if (!canFacilitate) {
        return apiError('FORBIDDEN', 'Only facilitators can submit on behalf of another stakeholder', 403);
      }
      target = stakeholders.find((s) => s.id === body.stakeholderId);
      if (!target) {
        return apiError('NOT_FOUND', 'Stakeholder not found on this engagement', 404);
      }
    }

    // Facilitator fallback: first assessment-required stakeholder (browser E2E / workshop).
    if (!target && canFacilitate) {
      target = stakeholders.find((s) => s.assessmentRequired) ?? stakeholders[0];
    }

    // Demo fallback: when the role switcher is active and the presenter is playing
    // a CLIENT_STAKEHOLDER persona, their real userId won't match any demo stakeholder.
    // Use the first assessment-required stakeholder so the demo flow works end-to-end.
    if (!target && isDemoMode()) {
      target = stakeholders.find((s) => s.assessmentRequired) ?? stakeholders[0];
    }

    if (!target) {
      return apiError('FORBIDDEN', 'No stakeholder record found for the current user on this engagement', 403);
    }

    // `saveResponses` already logs ASSESSMENT_SUBMITTED internally when `submit=true` —
    // logging again here would double-write the audit trail.
    const result = await saveResponses(id, target.id, body, ctx);
    return apiSuccess(result);
  } catch (err) {
    return handleApiError(err);
  }
}
