import { and, desc, eq, inArray } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { aiArtifacts, reviews } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { assertTenantOwnership } from '@/lib/auth/tenant';
import { getDb } from '@/lib/db';
import { logAuditEvent } from '@/lib/utils/audit';
import { inngest } from '@/lib/workflow/inngest';
import { blueprintRepository } from '@/modules/blueprint/repository/blueprint-repository';

import type { ReviewDecision, ReviewTaskWithArtifact } from '../domain/types';

export class ReviewTaskNotFoundError extends Error {
  readonly code = 'NOT_FOUND';
  constructor(taskId: string) {
    super(`Review task not found: ${taskId}`);
    this.name = 'ReviewTaskNotFoundError';
  }
}

export async function createReviewTask({
  engagementId,
  tenantId,
  artifactId,
  assignedTo,
}: {
  engagementId: string;
  tenantId: string;
  artifactId: string;
  assignedTo: string;
}) {
  const db = getDb();
  const [task] = await db
    .insert(reviews)
    .values({
      id: nanoid(),
      engagementId,
      tenantId,
      artifactId,
      reviewerId: assignedTo,
      status: 'PENDING',
    })
    .returning();
  return task!;
}

export async function getReviewQueue(reviewerId: string, tenantId: string) {
  const db = getDb();
  return db
    .select()
    .from(reviews)
    .where(
      and(
        eq(reviews.tenantId, tenantId),
        eq(reviews.reviewerId, reviewerId),
        inArray(reviews.status, ['PENDING', 'IN_REVIEW']),
      ),
    )
    .orderBy(desc(reviews.createdAt));
}

export async function getReviewTask(taskId: string, ctx: AuthContext): Promise<ReviewTaskWithArtifact> {
  assertCan(ctx.role, 'read', 'review');
  const db = getDb();
  const task = await db.query.reviews.findFirst({ where: eq(reviews.id, taskId) });
  if (!task) throw new ReviewTaskNotFoundError(taskId);
  assertTenantOwnership(task.tenantId, ctx, 'review', taskId);

  const artifact = await db.query.aiArtifacts.findFirst({ where: eq(aiArtifacts.id, task.artifactId) });
  if (!artifact) throw new ReviewTaskNotFoundError(taskId);

  return {
    ...task,
    artifact: {
      id: artifact.id,
      artifactType: artifact.artifactType,
      narrativeMarkdown: artifact.narrativeMarkdown,
      outputJson: artifact.outputJson,
      evidenceRefsJson: artifact.evidenceRefsJson,
      assumptionsJson: artifact.assumptionsJson,
      confidenceScore: artifact.confidenceScore,
      status: artifact.status,
    },
  };
}

export async function updateReviewTask(
  taskId: string,
  patch: { comments?: string; requiredEdits?: string[] },
  ctx: AuthContext,
) {
  assertCan(ctx.role, 'update', 'review');
  if (ctx.role !== 'REVIEWER' && ctx.role !== 'PLATFORM_ADMIN') {
    throw new Error('FORBIDDEN: only reviewers or platform admins may update a review task');
  }

  const db = getDb();
  const task = await db.query.reviews.findFirst({ where: eq(reviews.id, taskId) });
  if (!task) throw new ReviewTaskNotFoundError(taskId);
  assertTenantOwnership(task.tenantId, ctx, 'review', taskId);

  const [updated] = await db
    .update(reviews)
    .set({
      comments: patch.comments ?? task.comments,
      requiredEditsJson: patch.requiredEdits ?? task.requiredEditsJson,
      status: task.status === 'PENDING' ? 'IN_REVIEW' : task.status,
      updatedAt: new Date(),
    })
    .where(and(eq(reviews.id, taskId), eq(reviews.tenantId, ctx.tenantId)))
    .returning();
  return updated!;
}

export async function completeReview(
  taskId: string,
  decision: { decision: ReviewDecision; comments?: string; requiredEdits?: string[] },
  ctx: AuthContext,
) {
  assertCan(ctx.role, 'approve', 'aiArtifact');

  const db = getDb();
  const task = await db.query.reviews.findFirst({ where: eq(reviews.id, taskId) });
  if (!task) throw new ReviewTaskNotFoundError(taskId);
  assertTenantOwnership(task.tenantId, ctx, 'review', taskId);

  const artifactStatus =
    decision.decision === 'APPROVED'
      ? 'APPROVED'
      : decision.decision === 'REJECTED'
        ? 'REJECTED'
        : 'NEEDS_MORE_EVIDENCE';

  const reviewStatus = decision.decision === 'NEEDS_REVISION' ? 'NEEDS_REVISION' : decision.decision;

  const [updatedTask] = await db
    .update(reviews)
    .set({
      status: reviewStatus,
      comments: decision.comments ?? task.comments,
      requiredEditsJson: decision.requiredEdits ?? task.requiredEditsJson,
      approvedAt: decision.decision === 'APPROVED' ? new Date() : task.approvedAt,
      updatedAt: new Date(),
    })
    .where(and(eq(reviews.id, taskId), eq(reviews.tenantId, ctx.tenantId)))
    .returning();

  const [updatedArtifact] = await db
    .update(aiArtifacts)
    .set({ status: artifactStatus })
    .where(and(eq(aiArtifacts.id, task.artifactId), eq(aiArtifacts.tenantId, ctx.tenantId)))
    .returning();

  if (decision.decision === 'APPROVED') {
    // The review + artifact status are already committed above — a transient failure to
    // notify Inngest (network blip, misconfigured event key) must not undo that decision
    // or block the audit log. Same best-effort philosophy as `logAuditEvent` itself.
    try {
      await inngest.send({
        name: 'aidea/artifact.approved',
        data: { artifactId: task.artifactId, reviewTaskId: taskId, approvedBy: ctx.userId },
      });
    } catch (err) {
      console.error('[completeReview] Failed to send aidea/artifact.approved event:', err);
    }
    await logAuditEvent({
      action: 'ARTIFACT_APPROVED',
      entityType: 'aiArtifact',
      entityId: task.artifactId,
      ctx,
      after: { reviewTaskId: taskId },
    });
    // `BLUEPRINT_APPROVED` already exists in `AuditAction` specifically for this case —
    // fire it in addition to the generic `ARTIFACT_APPROVED` above so it's not dead code.
    if (updatedArtifact?.artifactType === 'BLUEPRINT') {
      // `blueprints.status` has no FK to `ai_artifacts` — approving the artifact must
      // explicitly propagate to the sibling blueprint row, or it stays 'GENERATED' forever
      // and the Simulator's approval gate can never open.
      await blueprintRepository.approveLatestBlueprint(updatedArtifact.engagementId, ctx.tenantId);
      await logAuditEvent({
        action: 'BLUEPRINT_APPROVED',
        entityType: 'aiArtifact',
        entityId: task.artifactId,
        ctx,
        after: { reviewTaskId: taskId },
      });
    }
  } else if (decision.decision === 'REJECTED') {
    await logAuditEvent({
      action: 'ARTIFACT_REJECTED',
      entityType: 'aiArtifact',
      entityId: task.artifactId,
      ctx,
      after: { reviewTaskId: taskId, comments: decision.comments },
    });
  } else {
    await logAuditEvent({
      action: 'ARTIFACT_REVISED',
      entityType: 'aiArtifact',
      entityId: task.artifactId,
      ctx,
      after: { reviewTaskId: taskId, requiredEdits: decision.requiredEdits },
    });
  }

  return updatedTask!;
}

export const reviewTaskService = {
  createReviewTask,
  getReviewQueue,
  getReviewTask,
  updateReviewTask,
  completeReview,
};
