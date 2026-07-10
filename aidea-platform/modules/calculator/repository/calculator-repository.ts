import { and, desc, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { businessCases } from '@/db/schema';
import { getDb } from '@/lib/db';

export async function createBusinessCase(
  data: Omit<typeof businessCases.$inferInsert, 'id' | 'generatedAt' | 'updatedAt'> & { id?: string },
) {
  const db = getDb();
  const [saved] = await db
    .insert(businessCases)
    .values({ id: data.id ?? nanoid(), ...data })
    .returning();
  return saved!;
}

export async function listBusinessCasesForEngagement(engagementId: string, tenantId: string) {
  const db = getDb();
  return db
    .select()
    .from(businessCases)
    .where(and(eq(businessCases.engagementId, engagementId), eq(businessCases.tenantId, tenantId)))
    .orderBy(desc(businessCases.generatedAt));
}

export const businessCaseRepository = { createBusinessCase, listBusinessCasesForEngagement };
