import { getDb } from '@/db/index';
import { auditLogs } from '@/db/schema';
import { nanoid } from 'nanoid';
import type { AuthContext } from '@/lib/auth';

export type AuditAction =
  | 'ENGAGEMENT_CREATED'    | 'ENGAGEMENT_UPDATED'    | 'ENGAGEMENT_DELETED'
  | 'CLIENT_CREATED'        | 'CLIENT_UPDATED'
  | 'STAKEHOLDER_ADDED'     | 'STAKEHOLDER_REMOVED'
  | 'ASSESSMENT_LAUNCHED'   | 'ASSESSMENT_SUBMITTED'
  | 'MATURITY_SCORED'
  | 'FRAMEWORK_EVALUATED'
  | 'AI_GENERATION_RUN'
  | 'ARTIFACT_APPROVED'     | 'ARTIFACT_REJECTED'     | 'ARTIFACT_REVISED'
  | 'REPORT_GENERATED'      | 'REPORT_EXPORTED'
  | 'BLUEPRINT_APPROVED'
  | 'USE_CASE_CREATED'      | 'USE_CASE_VALIDATED'
  | 'BUSINESS_CASE_CREATED'
  | 'RISK_ANALYSIS_RUN'
  | 'SIMULATION_CREATED'
  | 'USER_ROLE_CHANGED'      | 'USER_CREATED'          | 'USER_STATUS_CHANGED'
  | 'TEMPLATE_UPDATED'
  | 'USER_LOGIN'
  | 'PERMISSION_DENIED';

export async function logAuditEvent({
  action,
  entityType,
  entityId,
  ctx,
  before,
  after,
  requestId,
  ipAddress,
}: {
  action: AuditAction;
  entityType: string;
  entityId: string;
  ctx: AuthContext;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  requestId?: string;
  ipAddress?: string;
}) {
  try {
    const db = getDb();
    await db.insert(auditLogs).values({
      id: nanoid(),
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      entityType,
      entityId,
      action,
      beforeJson: before,
      afterJson: after,
      requestId,
      ipAddress,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to write audit event:', err);
  }
}
