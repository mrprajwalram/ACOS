import { and, eq } from 'drizzle-orm';

import { aiArtifacts } from '@/db/schema';
import { getDb } from '@/lib/db';

/**
 * Gate for exposing AI-generated content to clients. Every client-facing
 * artifact MUST pass through this check before being rendered or exported —
 * no exceptions except simulation scenarios (exploratory, never client-facing).
 */
export async function assertArtifactApproved(artifactId: string, tenantId: string): Promise<void> {
  const db = getDb();
  const artifact = await db.query.aiArtifacts.findFirst({
    where: and(eq(aiArtifacts.id, artifactId), eq(aiArtifacts.tenantId, tenantId)),
  });

  if (!artifact || artifact.status !== 'APPROVED') {
    throw new Error('APPROVAL_REQUIRED');
  }
}

export async function isArtifactApproved(artifactId: string, tenantId: string): Promise<boolean> {
  const db = getDb();
  const artifact = await db.query.aiArtifacts.findFirst({
    where: and(eq(aiArtifacts.id, artifactId), eq(aiArtifacts.tenantId, tenantId)),
  });
  return artifact?.status === 'APPROVED';
}

export const approvalService = { assertArtifactApproved, isArtifactApproved };
