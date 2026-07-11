import { and, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { useCases, useCaseScores } from '@/db/schema';
import { getDb } from '@/lib/db';

import type { PriorityBand, UseCaseScoringCriteria } from '../domain/types';

type UpsertInput = UseCaseScoringCriteria & {
  useCaseId: string;
  tenantId: string;
  weightedScore: number;
  priorityBand: PriorityBand;
  rationale?: string;
};

/**
 * `use_case_scores` has no unique constraint on `useCaseId` (only an index) — "upsert"
 * here means delete any existing row(s) for this use case + tenant, then insert fresh,
 * preserving one-current-score-per-use-case semantics without a schema migration.
 */
export async function upsertUseCaseScore(data: UpsertInput) {
  const db = getDb();
  await db.delete(useCaseScores).where(and(eq(useCaseScores.useCaseId, data.useCaseId), eq(useCaseScores.tenantId, data.tenantId)));
  const [saved] = await db
    .insert(useCaseScores)
    .values({
      id: nanoid(),
      useCaseId: data.useCaseId,
      tenantId: data.tenantId,
      businessValue: data.businessValue,
      revenueImpact: data.revenueImpact,
      costReduction: data.costReduction,
      marginImprovement: data.marginImprovement,
      customerImpact: data.customerImpact,
      strategicImportance: data.strategicImportance,
      dataReadiness: data.dataReadiness,
      techReadiness: data.techReadiness,
      executionComplexity: data.executionComplexity,
      risk: data.risk,
      timeToValue: data.timeToValue,
      weightedScore: data.weightedScore,
      priorityBand: data.priorityBand,
      rationale: data.rationale ?? null,
    })
    .returning();
  return saved!;
}

/**
 * `use_case_scores` has no `engagementId` column of its own — join through `use_cases`.
 */
export async function listForEngagement(engagementId: string, tenantId: string) {
  const db = getDb();
  const rows = await db
    .select({ score: useCaseScores, title: useCases.title })
    .from(useCaseScores)
    .innerJoin(useCases, eq(useCaseScores.useCaseId, useCases.id))
    .where(and(eq(useCases.engagementId, engagementId), eq(useCaseScores.tenantId, tenantId)));
  return rows.map((r) => ({ ...r.score, title: r.title }));
}

export async function getScoreForUseCase(useCaseId: string, tenantId: string) {
  const db = getDb();
  return db.query.useCaseScores.findFirst({
    where: and(eq(useCaseScores.useCaseId, useCaseId), eq(useCaseScores.tenantId, tenantId)),
  });
}

export const useCaseScoreRepository = { upsertUseCaseScore, listForEngagement, getScoreForUseCase };
