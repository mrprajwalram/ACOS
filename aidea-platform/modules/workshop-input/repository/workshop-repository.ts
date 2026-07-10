import { and, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { painPoints, workshopInputs } from '@/db/schema';
import { getDb } from '@/lib/db';

export async function createWorkshopInput(
  data: Omit<typeof workshopInputs.$inferInsert, 'id' | 'capturedAt'> & { id?: string },
) {
  const db = getDb();
  const [saved] = await db
    .insert(workshopInputs)
    .values({ id: data.id ?? nanoid(), ...data })
    .returning();
  return saved!;
}

export async function listWorkshopInputsForEngagement(engagementId: string, tenantId: string) {
  const db = getDb();
  return db
    .select()
    .from(workshopInputs)
    .where(and(eq(workshopInputs.engagementId, engagementId), eq(workshopInputs.tenantId, tenantId)));
}

export async function savePainPoints(
  engagementId: string,
  tenantId: string,
  items: Array<{ title: string; severity: string; evidenceRefs: string[] }>,
  source: string,
) {
  if (items.length === 0) return [];
  const db = getDb();
  const rows = items.map((item) => ({
    id: nanoid(),
    engagementId,
    tenantId,
    title: item.title,
    severity: item.severity,
    evidenceRefsJson: item.evidenceRefs,
    source,
  }));
  return db.insert(painPoints).values(rows).returning();
}

export async function listPainPointsForEngagement(engagementId: string, tenantId: string) {
  const db = getDb();
  return db
    .select()
    .from(painPoints)
    .where(and(eq(painPoints.engagementId, engagementId), eq(painPoints.tenantId, tenantId)));
}

export const workshopRepository = {
  createWorkshopInput,
  listWorkshopInputsForEngagement,
  savePainPoints,
  listPainPointsForEngagement,
};
