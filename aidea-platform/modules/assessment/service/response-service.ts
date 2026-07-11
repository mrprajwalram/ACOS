import { and, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import type { z } from 'zod';

import { assessmentQuestions, assessmentResponses, assessmentRuns } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { isDemoMode } from '@/lib/auth/demo';
import { getDb } from '@/lib/db';
import { logAuditEvent } from '@/lib/utils/audit';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';

import type { SaveResponsesSchema } from '../domain/schema';
import { AssessmentNotFoundError, getAssessmentRun, getCompletionStatus } from './assessment-run-service';

/**
 * Upserts survey responses for one stakeholder on one run.
 *
 * NOTE (documented assumption): `assessment_responses` has no unique index on
 * (assessment_run_id, stakeholder_id, question_id) in the frozen Phase 1 schema, so the
 * upsert is implemented as an application-level find-then-write. This is safe for the
 * expected usage pattern (one respondent, one browser tab) but is not safe against
 * concurrent duplicate submissions from the same stakeholder — flagged here rather than
 * silently accepted.
 */
export async function saveResponses(
  runId: string,
  stakeholderId: string,
  input: z.infer<typeof SaveResponsesSchema>,
  ctx: AuthContext,
) {
  assertCan(ctx.role, 'create', 'assessmentResponse');

  const run = await getAssessmentRun(runId, ctx.tenantId);
  const stakeholder = await engagementRepository.getStakeholder(stakeholderId, ctx.tenantId);
  if (!stakeholder || stakeholder.engagementId !== run.engagementId) {
    throw new AssessmentNotFoundError(stakeholderId);
  }

  const db = getDb();
  const now = new Date();
  let saved = 0;

  for (const response of input.responses) {
    const question = await db.query.assessmentQuestions.findFirst({
      where: eq(assessmentQuestions.id, response.questionId),
    });

    const normalizedScore =
      question?.questionType === 'LIKERT_1_5' && response.rawResponse !== null && response.rawResponse !== undefined
        ? String(Number(response.rawResponse))
        : null;

    const existing = await db.query.assessmentResponses.findFirst({
      where: and(
        eq(assessmentResponses.assessmentRunId, runId),
        eq(assessmentResponses.tenantId, ctx.tenantId),
        eq(assessmentResponses.stakeholderId, stakeholderId),
        eq(assessmentResponses.questionId, response.questionId),
      ),
    });

    if (existing) {
      await db
        .update(assessmentResponses)
        .set({
          rawResponseJson: response.rawResponse,
          normalizedScore,
          comment: response.comment,
          evidenceRefsJson: response.evidenceRefs,
          submittedAt: input.submit ? now : existing.submittedAt,
        })
        .where(and(eq(assessmentResponses.id, existing.id), eq(assessmentResponses.tenantId, ctx.tenantId)));
    } else {
      await db.insert(assessmentResponses).values({
        id: nanoid(),
        assessmentRunId: runId,
        tenantId: ctx.tenantId,
        stakeholderId,
        questionId: response.questionId,
        rawResponseJson: response.rawResponse,
        normalizedScore,
        comment: response.comment,
        evidenceRefsJson: response.evidenceRefs,
        submittedAt: input.submit ? now : null,
      });
    }
    saved += 1;
  }

  if (run.status === 'CREATED') {
    await db.update(assessmentRuns).set({ status: 'IN_PROGRESS', updatedAt: now }).where(eq(assessmentRuns.id, runId));
  }

  if (input.submit) {
    await engagementRepository.updateStakeholderStatus(stakeholderId, ctx.tenantId, 'ASSESSMENT_SUBMITTED');
    await logAuditEvent({
      action: 'ASSESSMENT_SUBMITTED',
      entityType: 'assessmentRun',
      entityId: runId,
      ctx,
      after: { stakeholderId, responseCount: saved },
    });

    const completion = await getCompletionStatus(runId, ctx.tenantId);
    // In demo mode one submission is enough to advance — the presenter is
    // playing all stakeholder roles sequentially via the role switcher.
    if (completion.completionRate >= 1 || isDemoMode()) {
      await db.update(assessmentRuns).set({ status: 'SUBMITTED', updatedAt: now }).where(eq(assessmentRuns.id, runId));
    }
  }

  return { saved, submitted: input.submit };
}

export async function getResponsesForRun(runId: string, tenantId: string) {
  const run = await getAssessmentRun(runId, tenantId);
  const db = getDb();
  return db
    .select()
    .from(assessmentResponses)
    .where(and(eq(assessmentResponses.assessmentRunId, run.id), eq(assessmentResponses.tenantId, tenantId)));
}

export const responseService = { saveResponses, getResponsesForRun };
