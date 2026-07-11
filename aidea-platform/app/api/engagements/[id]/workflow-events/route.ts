import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { getRedis } from '@/lib/redis';
import { apiError, handleApiError } from '@/lib/utils/api-response';
import { workflowChannel, type WorkflowEvent } from '@/lib/workflow/events';

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    await checkApiAuth('read', 'engagement');
    const { id } = await params;

    // Redis is required for real-time workflow events. Return a graceful
    // empty response so the UI doesn't show an error when Redis is not
    // configured (demo / local dev without Upstash).
    let redis: ReturnType<typeof getRedis>;
    try {
      redis = getRedis();
    } catch {
      return apiError('SERVICE_UNAVAILABLE', 'Workflow events require Redis — not configured in this environment', 503);
    }

    const subscriber = redis.subscribe<WorkflowEvent>(workflowChannel(id));
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      start(controller) {
        subscriber.on('message', ({ message }) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(message)}\n\n`));
          if (message.type === 'workflow_completed' || message.type === 'workflow_failed') {
            void subscriber.unsubscribe();
            controller.close();
          }
        });
        req.signal.addEventListener('abort', () => {
          void subscriber.unsubscribe();
          controller.close();
        });
      },
      cancel() {
        void subscriber.unsubscribe();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
