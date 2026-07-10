import { and, desc, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { clients, engagements, stakeholders } from '@/db/schema';
import { getDb } from '@/lib/db';

export const engagementRepository = {
  async createClient(data: Omit<typeof clients.$inferInsert, 'id' | 'createdAt' | 'updatedAt'>) {
    const db = getDb();
    const [client] = await db.insert(clients).values({ id: nanoid(), ...data }).returning();
    return client!;
  },

  async listClients(tenantId: string, status: (typeof clients.$inferSelect)['status'] = 'ACTIVE') {
    const db = getDb();
    return db
      .select()
      .from(clients)
      .where(and(eq(clients.tenantId, tenantId), eq(clients.status, status)))
      .orderBy(desc(clients.createdAt));
  },

  async getClient(id: string, tenantId: string) {
    const db = getDb();
    return db.query.clients.findFirst({
      where: and(eq(clients.id, id), eq(clients.tenantId, tenantId)),
    });
  },

  async createEngagement(data: Omit<typeof engagements.$inferInsert, 'id' | 'createdAt' | 'updatedAt'>) {
    const db = getDb();
    const [engagement] = await db.insert(engagements).values({ id: nanoid(), ...data }).returning();
    return engagement!;
  },

  async getEngagement(id: string, tenantId: string) {
    // NOTE: `db/schema/relations.ts` is never re-exported from `db/schema/index.ts` (a
    // Phase 1 file we cannot modify), so Drizzle's relational `with: { client: true }`
    // query API has no relation config to resolve. We fetch the client with a plain
    // join instead, which needs no relation metadata.
    const db = getDb();
    const [row] = await db
      .select({ engagement: engagements, client: clients })
      .from(engagements)
      .leftJoin(clients, eq(engagements.clientId, clients.id))
      .where(and(eq(engagements.id, id), eq(engagements.tenantId, tenantId)))
      .limit(1);
    if (!row) return undefined;
    return { ...row.engagement, client: row.client };
  },

  async listEngagements(tenantId: string) {
    const db = getDb();
    return db.select().from(engagements).where(eq(engagements.tenantId, tenantId)).orderBy(desc(engagements.createdAt));
  },

  async updateEngagement(
    id: string,
    tenantId: string,
    data: Partial<Omit<typeof engagements.$inferInsert, 'id' | 'tenantId' | 'createdAt'>>,
  ) {
    const db = getDb();
    const [updated] = await db
      .update(engagements)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(engagements.id, id), eq(engagements.tenantId, tenantId)))
      .returning();
    return updated;
  },

  async createStakeholders(
    engagementId: string,
    tenantId: string,
    data: Array<Omit<typeof stakeholders.$inferInsert, 'id' | 'engagementId' | 'tenantId' | 'createdAt'>>,
  ) {
    const db = getDb();
    const rows = data.map((s) => ({ id: nanoid(), engagementId, tenantId, ...s }));
    return db.insert(stakeholders).values(rows).returning();
  },

  async listStakeholders(engagementId: string, tenantId: string) {
    const db = getDb();
    return db
      .select()
      .from(stakeholders)
      .where(and(eq(stakeholders.engagementId, engagementId), eq(stakeholders.tenantId, tenantId)));
  },

  async getStakeholder(id: string, tenantId: string) {
    const db = getDb();
    return db.query.stakeholders.findFirst({
      where: and(eq(stakeholders.id, id), eq(stakeholders.tenantId, tenantId)),
    });
  },

  async updateStakeholderStatus(
    id: string,
    tenantId: string,
    status: (typeof stakeholders.$inferSelect)['status'],
  ) {
    const db = getDb();
    const [updated] = await db
      .update(stakeholders)
      .set({ status })
      .where(and(eq(stakeholders.id, id), eq(stakeholders.tenantId, tenantId)))
      .returning();
    return updated;
  },
};
