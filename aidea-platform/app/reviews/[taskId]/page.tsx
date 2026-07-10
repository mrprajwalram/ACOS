import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { ArtifactReviewPanel, type ArtifactReviewData } from '@/modules/expert-audit/ui/artifact-review-panel';
import { CommentThread, type ReviewComment } from '@/modules/expert-audit/ui/comment-thread';
import { ReviewTaskNotFoundError, getReviewTask } from '@/modules/expert-audit/service/review-task-service';

type PageProps = { params: Promise<{ taskId: string }> };

export default async function ReviewDetailPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { taskId } = await params;

  const task = await getReviewTask(taskId, ctx).catch((err) => {
    if (err instanceof ReviewTaskNotFoundError) return null;
    throw err;
  });
  if (!task) notFound();

  const data: ArtifactReviewData = {
    taskId: task.id,
    artifactType: task.artifact.artifactType,
    narrativeMarkdown: task.artifact.narrativeMarkdown,
    confidenceScore: task.artifact.confidenceScore,
    evidenceRefs: task.artifact.evidenceRefsJson,
    assumptions: task.artifact.assumptionsJson,
  };

  const comments: ReviewComment[] = task.comments
    ? [{ id: task.id, author: 'Reviewer', createdAt: task.updatedAt.toISOString(), body: task.comments }]
    : [];

  return (
    <div className="space-y-6">
      <ArtifactReviewPanel data={data} />
      <CommentThread comments={comments} />
    </div>
  );
}
