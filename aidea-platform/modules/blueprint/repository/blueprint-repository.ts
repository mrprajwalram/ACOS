import { and, desc, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { blueprints } from '@/db/schema';
import { getDb } from '@/lib/db';

export async function saveBlueprint(
  data: Omit<typeof blueprints.$inferInsert, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
) {
  const db = getDb();
  const [saved] = await db
    .insert(blueprints)
    .values({ id: data.id ?? nanoid(), ...data })
    .returning();
  return saved!;
}

export async function getLatestBlueprintForEngagement(engagementId: string, tenantId: string) {
  const db = getDb();
  const [latest] = await db
    .select()
    .from(blueprints)
    .where(and(eq(blueprints.engagementId, engagementId), eq(blueprints.tenantId, tenantId)))
    .orderBy(desc(blueprints.createdAt))
    .limit(1);
  return latest ?? null;
}

/**
 * `roadmap_items`/`blueprints` have no FK to `ai_artifacts`, and the review-task
 * system only ever knows an artifactId — so approval propagates to whichever
 * blueprint is latest for the engagement, matching the "latest wins" convention
 * `getLatestBlueprintForEngagement` already uses.
 */
export async function approveLatestBlueprint(engagementId: string, tenantId: string) {
  const db = getDb();
  const latest = await getLatestBlueprintForEngagement(engagementId, tenantId);
  if (!latest) return null;
  const [updated] = await db
    .update(blueprints)
    .set({ status: 'APPROVED', updatedAt: new Date() })
    .where(and(eq(blueprints.id, latest.id), eq(blueprints.tenantId, tenantId)))
    .returning();
  return updated ?? null;
}

export const blueprintRepository = {
  saveBlueprint,
  getLatestBlueprintForEngagement,
  approveLatestBlueprint,
};
