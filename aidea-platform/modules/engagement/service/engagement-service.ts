import type { z } from 'zod';

import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { inviteOrgMember } from '@/lib/auth/invite';
import { logAuditEvent } from '@/lib/utils/audit';

import type {
  CreateClientSchema,
  CreateEngagementSchema,
  CreateStakeholdersBulkSchema,
} from '../domain/schema';
import { ENGAGEMENT_TRANSITIONS, type EngagementStatus } from '../domain/types';
import { engagementRepository } from '../repository/engagement-repository';
import { getDashboardSummary } from './getDashboardSummary';

export class NotFoundError extends Error {
  readonly code = 'NOT_FOUND';
  constructor(entityType: string, entityId: string) {
    super(`${entityType} not found: ${entityId}`);
    this.name = 'NotFoundError';
  }
}

export class InvalidTransitionError extends Error {
  readonly code = 'CONFLICT';
  constructor(from: string, to: string) {
    super(`INVALID_TRANSITION: ${from} → ${to}`);
    this.name = 'InvalidTransitionError';
  }
}

export const engagementService = {
  async createClient(input: z.infer<typeof CreateClientSchema>, ctx: AuthContext) {
    assertCan(ctx.role, 'create', 'client');
    const client = await engagementRepository.createClient({
      tenantId: ctx.tenantId,
      name: input.name,
      industry: input.industry,
      segment: input.segment,
      companySize: input.companySize,
      region: input.region,
      createdBy: ctx.userId,
      status: 'ACTIVE',
    });
    await logAuditEvent({
      action: 'CLIENT_CREATED',
      entityType: 'client',
      entityId: client.id,
      ctx,
      after: { name: client.name, industry: client.industry },
    });
    return client;
  },

  async listClients(ctx: AuthContext) {
    assertCan(ctx.role, 'read', 'client');
    return engagementRepository.listClients(ctx.tenantId);
  },

  async createEngagement(input: z.infer<typeof CreateEngagementSchema>, ctx: AuthContext) {
    assertCan(ctx.role, 'create', 'engagement');
    const client = await engagementRepository.getClient(input.clientId, ctx.tenantId);
    if (!client) throw new NotFoundError('client', input.clientId);

    const engagement = await engagementRepository.createEngagement({
      tenantId: ctx.tenantId,
      clientId: input.clientId,
      name: input.name,
      engagementType: input.engagementType,
      scope: input.scope,
      objectivesJson: input.objectives,
      startDate: input.startDate ? new Date(input.startDate) : undefined,
      targetCompletionDate: input.targetCompletionDate ? new Date(input.targetCompletionDate) : undefined,
      leadConsultantId: input.leadConsultantId,
      createdBy: ctx.userId,
      status: 'DRAFT',
      currentPhase: 'INTAKE',
    });
    await logAuditEvent({
      action: 'ENGAGEMENT_CREATED',
      entityType: 'engagement',
      entityId: engagement.id,
      ctx,
      after: { name: engagement.name, clientId: engagement.clientId },
    });
    return engagement;
  },

  async listEngagements(ctx: AuthContext) {
    assertCan(ctx.role, 'read', 'engagement');
    return engagementRepository.listEngagements(ctx.tenantId);
  },

  async getEngagement(id: string, ctx: AuthContext) {
    assertCan(ctx.role, 'read', 'engagement');
    return engagementRepository.getEngagement(id, ctx.tenantId);
  },

  async updateEngagement(
    id: string,
    input: Record<string, unknown>,
    ctx: AuthContext,
  ) {
    assertCan(ctx.role, 'update', 'engagement');
    const engagement = await engagementRepository.getEngagement(id, ctx.tenantId);
    if (!engagement) throw new NotFoundError('engagement', id);

    const patch: Record<string, unknown> = { ...input };
    if (typeof input.objectives !== 'undefined') {
      patch.objectivesJson = input.objectives;
      delete patch.objectives;
    }
    if (typeof input.startDate === 'string') patch.startDate = new Date(input.startDate);
    if (typeof input.targetCompletionDate === 'string') {
      patch.targetCompletionDate = new Date(input.targetCompletionDate);
    }

    const updated = await engagementRepository.updateEngagement(id, ctx.tenantId, patch);
    await logAuditEvent({
      action: 'ENGAGEMENT_UPDATED',
      entityType: 'engagement',
      entityId: id,
      ctx,
      before: { name: engagement.name },
      after: { name: updated?.name },
    });
    return updated;
  },

  async deleteEngagement(id: string, ctx: AuthContext) {
    assertCan(ctx.role, 'delete', 'engagement');
    const engagement = await engagementRepository.getEngagement(id, ctx.tenantId);
    if (!engagement) throw new NotFoundError('engagement', id);
    await engagementRepository.updateEngagement(id, ctx.tenantId, { status: 'ARCHIVED' });
    await logAuditEvent({
      action: 'ENGAGEMENT_DELETED',
      entityType: 'engagement',
      entityId: id,
      ctx,
      before: { status: engagement.status },
    });
    return { deleted: true };
  },

  async addStakeholders(
    engagementId: string,
    input: z.infer<typeof CreateStakeholdersBulkSchema>,
    ctx: AuthContext,
  ) {
    assertCan(ctx.role, 'create', 'stakeholder');
    const engagement = await engagementRepository.getEngagement(engagementId, ctx.tenantId);
    if (!engagement) throw new NotFoundError('engagement', engagementId);

    const created = await engagementRepository.createStakeholders(
      engagementId,
      ctx.tenantId,
      input.stakeholders.map((s) => ({ ...s, status: 'INVITED' as const })),
    );

    // Clerk delivers the invite email itself. Best-effort — a failed invite
    // (duplicate, rate limit) should not block stakeholder creation.
    await Promise.all(
      created.map((s) =>
        inviteOrgMember(ctx.tenantId, s.email, 'CLIENT_STAKEHOLDER', ctx.userId).catch((err) => {
          console.error(`[Stakeholder Invite] Failed to invite ${s.email}:`, err);
        }),
      ),
    );

    await logAuditEvent({
      action: 'STAKEHOLDER_ADDED',
      entityType: 'engagement',
      entityId: engagementId,
      ctx,
      after: { count: created.length },
    });
    return created;
  },

  async listStakeholders(engagementId: string, ctx: AuthContext) {
    assertCan(ctx.role, 'read', 'stakeholder');
    return engagementRepository.listStakeholders(engagementId, ctx.tenantId);
  },

  async transitionStatus(engagementId: string, toStatus: EngagementStatus, ctx: AuthContext) {
    assertCan(ctx.role, 'update', 'engagement');
    const engagement = await engagementRepository.getEngagement(engagementId, ctx.tenantId);
    if (!engagement) throw new NotFoundError('engagement', engagementId);

    const allowed = ENGAGEMENT_TRANSITIONS[engagement.status as EngagementStatus] ?? [];
    if (!allowed.includes(toStatus)) {
      throw new InvalidTransitionError(engagement.status, toStatus);
    }

    const updated = await engagementRepository.updateEngagement(engagementId, ctx.tenantId, { status: toStatus });
    await logAuditEvent({
      action: 'ENGAGEMENT_UPDATED',
      entityType: 'engagement',
      entityId: engagementId,
      ctx,
      before: { status: engagement.status },
      after: { status: toStatus },
    });
    return updated;
  },

  getDashboardSummary,
};
