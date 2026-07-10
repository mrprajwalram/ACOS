import { and, eq, inArray } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { roadmapItems, simulationScenarios } from '@/db/schema';
import { getDb } from '@/lib/db';

export async function createScenario(
  data: Omit<typeof simulationScenarios.$inferInsert, 'id' | 'createdAt'> & { id?: string },
) {
  const db = getDb();
  const [saved] = await db
    .insert(simulationScenarios)
    .values({ id: data.id ?? nanoid(), ...data })
    .returning();
  return saved!;
}

export async function listScenariosForEngagement(engagementId: string, tenantId: string) {
  const db = getDb();
  return db
    .select()
    .from(simulationScenarios)
    .where(and(eq(simulationScenarios.engagementId, engagementId), eq(simulationScenarios.tenantId, tenantId)));
}

export async function getInitiativesByIds(ids: string[], tenantId: string) {
  if (ids.length === 0) return [];
  const db = getDb();
  return db
    .select()
    .from(roadmapItems)
    .where(and(inArray(roadmapItems.id, ids), eq(roadmapItems.tenantId, tenantId)));
}

export async function getScenario(id: string, tenantId: string) {
  const db = getDb();
  return db.query.simulationScenarios.findFirst({
    where: and(eq(simulationScenarios.id, id), eq(simulationScenarios.tenantId, tenantId)),
  });
}

export const simulationRepository = {
  createScenario,
  listScenariosForEngagement,
  getInitiativesByIds,
  getScenario,
};
