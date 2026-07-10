import { getRedis } from '@/lib/redis';

export type WorkflowEventType =
  | 'workflow_started'
  | 'workflow_step_started'
  | 'workflow_step_completed'
  | 'workflow_waiting_review'
  | 'workflow_completed'
  | 'workflow_failed';

export type WorkflowEvent = {
  type: WorkflowEventType;
  engagementId: string;
  workflowName: string;
  step?: string;
  message?: string;
  data?: Record<string, unknown>;
  timestamp: string;
};

export function workflowChannel(engagementId: string): string {
  return `workflow:${engagementId}`;
}

export async function emitWorkflowEvent(
  engagementId: string,
  event: Omit<WorkflowEvent, 'engagementId' | 'timestamp'>,
): Promise<void> {
  const redis = getRedis();
  const payload: WorkflowEvent = {
    ...event,
    engagementId,
    timestamp: new Date().toISOString(),
  };
  await redis.publish(workflowChannel(engagementId), JSON.stringify(payload));
}
