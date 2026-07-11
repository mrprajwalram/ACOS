import { and, eq, inArray } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { useCaseScores, useCases } from '@/db/schema';
import { getDb } from '@/lib/db';

import type { UseCaseDiscoveryOutput } from '@/lib/agents/use-case-discovery/schema';

import type { UseCaseStatus } from '../domain/types';

/**
 * Persistence for use cases discovered by the AI use-case-discovery agent. This is the
 * minimal slice `workflows/generate-use-case-portfolio.ts` needs today — the full
 * `modules/use-case-discovery/` module (domain types, scoring, UI) is MVP 2 scope
 * (Section J) and will extend this repository rather than replace it.
 */
export async function saveUseCases(
  engagementId: string,
  tenantId: string,
  items: UseCaseDiscoveryOutput['use_cases'],
) {
  if (items.length === 0) return [];
  const db = getDb();
  const rows = items.map((item) => ({
    id: nanoid(),
    engagementId,
    tenantId,
    title: item.title,
    description: item.problem_solved,
    businessFunction: item.business_function,
    valueChainStage: item.value_chain_stage,
    aiPattern: item.ai_pattern,
    valueDriver: item.value_driver,
    complexity: item.complexity,
    dataRequirementsJson: item.data_requirements,
    recommendedEnablersJson: item.recommended_enablers,
    evidenceRefsJson: item.evidence_refs,
    status: 'GENERATED' as const,
    source: 'AI_GENERATED',
  }));
  return db.insert(useCases).values(rows).returning();
}

export async function getUseCasesForEngagement(
  engagementId: string,
  tenantId: string,
  filters?: { status?: UseCaseStatus },
) {
  const db = getDb();
  const conditions = [eq(useCases.engagementId, engagementId), eq(useCases.tenantId, tenantId)];
  if (filters?.status) conditions.push(eq(useCases.status, filters.status));
  return db
    .select()
    .from(useCases)
    .where(and(...conditions));
}

export async function getUseCaseById(id: string, tenantId: string) {
  const db = getDb();
  return db.query.useCases.findFirst({ where: and(eq(useCases.id, id), eq(useCases.tenantId, tenantId)) });
}

/**
 * Returns the given use cases joined with their latest score's `priorityBand`, if one
 * has been computed (prioritization scoring itself is MVP 2 / Section J scope). Use
 * cases with no score yet default to `FOUNDATION` so the blueprint agent always has a
 * band to reason about.
 */
export async function getUseCasesWithPriorityBand(ids: string[], tenantId: string) {
  if (ids.length === 0) return [];
  const db = getDb();
  const rows = await db
    .select()
    .from(useCases)
    .where(and(inArray(useCases.id, ids), eq(useCases.tenantId, tenantId)));
  const scores = await db
    .select()
    .from(useCaseScores)
    .where(and(inArray(useCaseScores.useCaseId, ids), eq(useCaseScores.tenantId, tenantId)));
  const bandByUseCaseId = new Map(scores.map((s) => [s.useCaseId, s.priorityBand]));
  return rows.map((row) => ({ ...row, priorityBand: bandByUseCaseId.get(row.id) ?? ('FOUNDATION' as const) }));
}

export async function updateUseCaseStatus(id: string, tenantId: string, status: UseCaseStatus) {
  const db = getDb();
  const [updated] = await db
    .update(useCases)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(useCases.id, id), eq(useCases.tenantId, tenantId)))
    .returning();
  return updated ?? null;
}

export const useCaseRepository = {
  saveUseCases,
  getUseCasesForEngagement,
  getUseCaseById,
  getUseCasesWithPriorityBand,
  updateUseCaseStatus,
};
