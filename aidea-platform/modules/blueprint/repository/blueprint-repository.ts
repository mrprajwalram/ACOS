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

export const blueprintRepository = { saveBlueprint, getLatestBlueprintForEngagement };
