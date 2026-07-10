import { and, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { frameworkResults } from '@/db/schema';
import { getDb } from '@/lib/db';

export async function saveFrameworkResult(
  data: Omit<typeof frameworkResults.$inferInsert, 'id' | 'createdAt'> & { id?: string },
) {
  const db = getDb();
  const [saved] = await db
    .insert(frameworkResults)
    .values({ id: data.id ?? nanoid(), ...data })
    .returning();
  return saved!;
}

export async function getFrameworkResultsForEngagement(engagementId: string, tenantId: string) {
  const db = getDb();
  return db
    .select()
    .from(frameworkResults)
    .where(and(eq(frameworkResults.engagementId, engagementId), eq(frameworkResults.tenantId, tenantId)));
}

export const frameworkRepository = { saveFrameworkResult, getFrameworkResultsForEngagement };
