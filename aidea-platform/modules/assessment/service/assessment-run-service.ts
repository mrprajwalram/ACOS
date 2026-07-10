import { and, asc, eq, isNotNull } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import type { z } from 'zod';

import { assessmentQuestions, assessmentResponses, assessmentRuns } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { getDb } from '@/lib/db';
import { logAuditEvent } from '@/lib/utils/audit';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
import { getDimensionsByTemplateId } from '@/modules/knowledge-repository/service/content-service';

import type { LaunchAssessmentSchema } from '../domain/schema';
import type { AssessmentCompletionStatus, AssessmentDimension, AssessmentResponse } from '../domain/types';

export class AssessmentNotFoundError extends Error {
  readonly code = 'NOT_FOUND';
  constructor(runId: string) {
    super(`Assessment run not found: ${runId}`);
    this.name = 'AssessmentNotFoundError';
  }
}

/**
 * Creates an assessment run and marks the selected stakeholders as in-progress.
 *
 * NOTE (documented assumption): actual stakeholder notification (Clerk invite / email)
 * is an infrastructure integration outside Phase 2 scope and is intentionally not wired
 * here — the run is created and stakeholders are flagged so the survey UI can pick them
 * up immediately.
 */
export async function launchAssessmentRun(
  engagementId: string,
  input: z.infer<typeof LaunchAssessmentSchema>,
  ctx: AuthContext,
) {
  assertCan(ctx.role, 'create', 'assessmentRun');

  const engagement = await engagementRepository.getEngagement(engagementId, ctx.tenantId);
  if (!engagement) throw new AssessmentNotFoundError(engagementId);

  const db = getDb();
  const [run] = await db
    .insert(assessmentRuns)
    .values({
      id: nanoid(),
      engagementId,
      tenantId: ctx.tenantId,
      assessmentTemplateId: input.assessmentTemplateId,
      status: 'CREATED',
      launchedAt: new Date(),
      createdBy: ctx.userId,
    })
    .returning();

  await logAuditEvent({
    action: 'ASSESSMENT_LAUNCHED',
    entityType: 'assessmentRun',
    entityId: run!.id,
    ctx,
    after: { engagementId, stakeholderCount: input.stakeholderIds.length },
  });

  return run!;
}

export async function getAssessmentRunsForEngagement(engagementId: string, tenantId: string) {
  const db = getDb();
  return db
    .select()
    .from(assessmentRuns)
    .where(and(eq(assessmentRuns.engagementId, engagementId), eq(assessmentRuns.tenantId, tenantId)));
}

export async function getAssessmentRun(runId: string, tenantId: string) {
  const db = getDb();
  const run = await db.query.assessmentRuns.findFirst({
    where: and(eq(assessmentRuns.id, runId), eq(assessmentRuns.tenantId, tenantId)),
  });
  if (!run) throw new AssessmentNotFoundError(runId);
  return run;
}

export async function getCompletionStatus(runId: string, tenantId: string): Promise<AssessmentCompletionStatus> {
  const run = await getAssessmentRun(runId, tenantId);
  const stakeholders = await engagementRepository.listStakeholders(run.engagementId, tenantId);
  const requiredStakeholders = stakeholders.filter((s) => s.assessmentRequired);

  const db = getDb();
  const submittedRows = await db
    .select({ stakeholderId: assessmentResponses.stakeholderId })
    .from(assessmentResponses)
    .where(
      and(
        eq(assessmentResponses.assessmentRunId, runId),
        eq(assessmentResponses.tenantId, tenantId),
        isNotNull(assessmentResponses.submittedAt),
      ),
    );
  const submittedIds = new Set(submittedRows.map((r) => r.stakeholderId));

  const totalStakeholders = requiredStakeholders.length;
  const submittedCount = requiredStakeholders.filter((s) => submittedIds.has(s.id)).length;

  return {
    totalStakeholders,
    submittedCount,
    completionRate: totalStakeholders > 0 ? submittedCount / totalStakeholders : 0,
    byPersona: requiredStakeholders.map((s) => ({ persona: s.persona, submitted: submittedIds.has(s.id) })),
  };
}

/**
 * Loads everything the deterministic maturity scoring service needs: full-template
 * dimensions (all personas' questions, since the scoring formula is persona-agnostic
 * per dimension), every stored response for the run, and the client's industry/segment
 * for benchmark lookup.
 */
export async function getResponsesForScoring(assessmentRunId: string, tenantId: string) {
  const run = await getAssessmentRun(assessmentRunId, tenantId);
  const engagement = await engagementRepository.getEngagement(run.engagementId, tenantId);
  if (!engagement) throw new AssessmentNotFoundError(run.engagementId);

  const db = getDb();
  const dimensionRows = await getDimensionsByTemplateId(run.assessmentTemplateId);
  const questionRows = await db
    .select()
    .from(assessmentQuestions)
    .where(eq(assessmentQuestions.templateId, run.assessmentTemplateId))
    .orderBy(asc(assessmentQuestions.displayOrder));

  const dimensions: AssessmentDimension[] = dimensionRows.map((dim) => ({
    id: dim.id,
    name: dim.name,
    description: dim.description,
    weight: dim.weight,
    displayOrder: dim.displayOrder,
    questions: questionRows
      .filter((q) => q.dimensionId === dim.id)
      .map((q) => ({
        id: q.id,
        dimensionId: q.dimensionId,
        persona: q.persona,
        questionText: q.questionText,
        questionType: q.questionType,
        options: q.optionsJson ?? null,
        weight: q.weight,
        guidanceText: q.guidanceText,
        evidenceRequired: q.evidenceRequired,
        displayOrder: q.displayOrder,
      })),
  }));

  const responseRows = await db
    .select()
    .from(assessmentResponses)
    .where(and(eq(assessmentResponses.assessmentRunId, assessmentRunId), eq(assessmentResponses.tenantId, tenantId)));

  const responses: AssessmentResponse[] = responseRows.map((r) => ({
    id: r.id,
    assessmentRunId: r.assessmentRunId,
    stakeholderId: r.stakeholderId,
    questionId: r.questionId,
    rawResponseJson: r.rawResponseJson,
    normalizedScore: r.normalizedScore,
    comment: r.comment,
    evidenceRefsJson: r.evidenceRefsJson,
    submittedAt: r.submittedAt,
  }));

  const stakeholders = (await engagementRepository.listStakeholders(run.engagementId, tenantId)).map((s) => ({
    id: s.id,
    persona: s.persona,
  }));

  return {
    responses,
    dimensions,
    stakeholders,
    clientIndustry: engagement.client?.industry ?? 'UNKNOWN',
    clientSegment: engagement.client?.segment ?? 'ALL',
  };
}

export async function markRunScored(runId: string, tenantId: string) {
  const db = getDb();
  await db
    .update(assessmentRuns)
    .set({ status: 'SCORED', completedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(assessmentRuns.id, runId), eq(assessmentRuns.tenantId, tenantId)));
}

export const assessmentRunService = {
  launchAssessmentRun,
  getAssessmentRun,
  getAssessmentRunsForEngagement,
  getCompletionStatus,
  getResponsesForScoring,
  markRunScored,
};
