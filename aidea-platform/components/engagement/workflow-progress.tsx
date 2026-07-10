'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';

type WorkflowEvent = {
  type:
    | 'workflow_started'
    | 'workflow_step_started'
    | 'workflow_step_completed'
    | 'workflow_waiting_review'
    | 'workflow_completed'
    | 'workflow_failed';
  step?: string;
  message?: string;
  timestamp: string;
};

/**
 * Subscribes to `/api/engagements/[id]/workflow-events` (Server-Sent Events backed by
 * the Redis `workflow:{engagementId}` channel) and renders a live step log. Purely
 * additive UI — if no workflow is running, no events arrive and nothing renders beyond
 * the idle state.
 */
export function WorkflowProgress({ engagementId }: { engagementId: string }) {
  const [events, setEvents] = useState<WorkflowEvent[]>([]);
  const [status, setStatus] = useState<'idle' | 'running' | 'completed' | 'failed'>('idle');

  useEffect(() => {
    const es = new EventSource(`/api/engagements/${engagementId}/workflow-events`);
    es.onmessage = (e) => {
      try {
        const event = JSON.parse(e.data) as WorkflowEvent;
        setEvents((prev) => [...prev, event]);
        if (event.type === 'workflow_completed') setStatus('completed');
        else if (event.type === 'workflow_failed') setStatus('failed');
        else setStatus('running');
      } catch {
        // ignore malformed events
      }
    };
    es.onerror = () => es.close();
    return () => es.close();
  }, [engagementId]);

  if (status === 'idle' && events.length === 0) return null;

  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        {status === 'running' && <Loader2 className="h-4 w-4 animate-spin text-brand" />}
        {status === 'completed' && <CheckCircle2 className="h-4 w-4 text-green-600" />}
        {status === 'failed' && <XCircle className="h-4 w-4 text-destructive" />}
        <span>
          {status === 'running' && 'Workflow running...'}
          {status === 'completed' && 'Workflow completed'}
          {status === 'failed' && 'Workflow failed'}
        </span>
      </div>
      <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
        {events.slice(-6).map((event, idx) => (
          <li key={idx}>{event.message ?? event.type}</li>
        ))}
      </ul>
    </div>
  );
}
