import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiError, apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { getAssessmentRun } from '@/modules/assessment/service/assessment-run-service';
import { getTemplateWithQuestions } from '@/modules/assessment/service/template-service';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';

const QUESTIONS_PER_PAGE = 5;

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('read', 'assessmentRun');
    const { id } = await params;
    const run = await getAssessmentRun(id, ctx.tenantId);

    const stakeholders = await engagementRepository.listStakeholders(run.engagementId, ctx.tenantId);
    const ownStakeholder = stakeholders.find((s) => s.userId === ctx.userId);
    const persona = ownStakeholder?.persona ?? null;

    const template = await getTemplateWithQuestions(run.assessmentTemplateId, persona);
    if (!template) return apiError('NOT_FOUND', `Assessment template not found: ${run.assessmentTemplateId}`, 404);

    const allQuestions = template.dimensions.flatMap((dim) =>
      dim.questions.map((q) => ({ ...q, dimensionName: dim.name })),
    );

    const page = Math.max(1, Number(req.nextUrl.searchParams.get('page') ?? '1') || 1);
    const totalPages = Math.max(1, Math.ceil(allQuestions.length / QUESTIONS_PER_PAGE));
    const start = (page - 1) * QUESTIONS_PER_PAGE;
    const questions = allQuestions.slice(start, start + QUESTIONS_PER_PAGE);

    return apiSuccess({ questions, totalPages, currentPage: page });
  } catch (err) {
    return handleApiError(err);
  }
}
