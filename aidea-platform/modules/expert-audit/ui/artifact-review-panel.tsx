'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { AiStreamText } from '@/components/ai-elements/ai-stream-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { ReviewDecision } from '@/modules/expert-audit/domain/types';

export type ArtifactReviewData = {
  taskId: string;
  artifactType: string;
  narrativeMarkdown: string | null;
  confidenceScore: number;
  evidenceRefs: string[];
  assumptions: string[];
};

export function ArtifactReviewPanel({ data }: { data: ArtifactReviewData }) {
  const router = useRouter();
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState<ReviewDecision | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submitDecision(decision: ReviewDecision) {
    setSubmitting(decision);
    setError(null);
    try {
      const response = await fetch(`/api/reviews/${data.taskId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, comments: comments || undefined }),
      });
      if (!response.ok) throw new Error('Failed to record decision');
      router.push('/reviews');
      router.refresh();
    } catch {
      setError('Unable to submit the decision. Please try again.');
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="col-span-2 space-y-4 rounded-lg border p-4">
        <div className="flex items-center justify-between">
          <Badge variant="outline">{data.artifactType.replaceAll('_', ' ')}</Badge>
          <span className="text-xs text-muted-foreground">
            Confidence: {(data.confidenceScore * 100).toFixed(0)}%
          </span>
        </div>
        <AiStreamText markdown={data.narrativeMarkdown ?? '_No narrative generated._'} />
        {data.assumptions.length > 0 ? (
          <div>
            <h4 className="text-sm font-semibold">Assumptions</h4>
            <ul className="list-inside list-disc text-sm text-muted-foreground">
              {data.assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      <div className="space-y-4">
        <div className="rounded-lg border p-4">
          <h4 className="mb-2 text-sm font-semibold">Evidence</h4>
          {data.evidenceRefs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No evidence references.</p>
          ) : (
            <ul className="list-inside list-disc text-sm text-muted-foreground">
              {data.evidenceRefs.map((ref) => (
                <li key={ref}>{ref}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-3 rounded-lg border p-4">
          <Textarea
            placeholder="Add review comments (required for reject / request changes)"
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            rows={4}
          />
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex flex-col gap-2">
            <Button disabled={submitting !== null} onClick={() => void submitDecision('APPROVED')}>
              {submitting === 'APPROVED' ? 'Approving…' : 'Approve'}
            </Button>
            <Button
              variant="outline"
              disabled={submitting !== null}
              onClick={() => void submitDecision('NEEDS_REVISION')}
            >
              {submitting === 'NEEDS_REVISION' ? 'Submitting…' : 'Request Changes'}
            </Button>
            <Button
              variant="destructive"
              disabled={submitting !== null}
              onClick={() => void submitDecision('REJECTED')}
            >
              {submitting === 'REJECTED' ? 'Rejecting…' : 'Reject'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
