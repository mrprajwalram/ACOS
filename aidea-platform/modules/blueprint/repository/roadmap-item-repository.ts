import { and, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { roadmapItems } from '@/db/schema';
import { getDb } from '@/lib/db';

import type { Horizon } from '../domain/types';

export async function saveRoadmapItems(items: Array<Omit<typeof roadmapItems.$inferInsert, 'id' | 'createdAt'>>) {
  if (items.length === 0) return [];
  const db = getDb();
  return db.insert(roadmapItems).values(items.map((item) => ({ id: nanoid(), ...item }))).returning();
}

export async function getRoadmapItemsForEngagement(engagementId: string, tenantId: string) {
  const db = getDb();
  return db
    .select()
    .from(roadmapItems)
    .where(and(eq(roadmapItems.engagementId, engagementId), eq(roadmapItems.tenantId, tenantId)));
}

export async function updateRoadmapItemHorizon(id: string, tenantId: string, horizon: Horizon) {
  const db = getDb();
  const [updated] = await db
    .update(roadmapItems)
    .set({ horizon })
    .where(and(eq(roadmapItems.id, id), eq(roadmapItems.tenantId, tenantId)))
    .returning();
  return updated ?? null;
}

export const roadmapItemRepository = { saveRoadmapItems, getRoadmapItemsForEngagement, updateRoadmapItemHorizon };
