import { z } from 'zod';
import type { NextRequest } from 'next/server';

import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { inngest } from '@/lib/workflow/inngest';
import { workshopRepository } from '@/modules/workshop-input/repository/workshop-repository';

const WorkshopInputSchema = z.object({
  notes: z.string().min(1),
  transcriptSnippets: z.array(z.string()).optional(),
});

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const ctx = await checkApiAuth('create', 'workshopInput');
    const { id: engagementId } = await params;
    const body = WorkshopInputSchema.parse(await req.json());

    const content = [body.notes, ...(body.transcriptSnippets ?? [])].join('\n\n');
    const input = await workshopRepository.createWorkshopInput({
      engagementId,
      tenantId: ctx.tenantId,
      title: 'Workshop notes',
      inputType: 'notes',
      content,
      capturedBy: ctx.userId,
    });

    // NOTE: the frozen `AuditAction` union (lib/utils/audit.ts, Phase 1, not modifiable)
    // has no dedicated "workshop input saved" action — reusing an unrelated one would
    // misrepresent the audit trail, so this route intentionally does not call
    // `logAuditEvent`. The use-case-portfolio workflow it triggers below has its own
    // fully audited artifact/review trail.
    await inngest.send({
      name: 'aidea/use-case-portfolio.generate',
      data: { engagementId, tenantId: ctx.tenantId, triggeredBy: ctx.userId },
    });

    return apiSuccess({ input }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
