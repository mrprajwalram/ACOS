import { and, desc, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { maturityScores } from '@/db/schema';
import { getDb } from '@/lib/db';

export async function saveMaturityScore(
  data: Omit<typeof maturityScores.$inferInsert, 'id' | 'calculatedAt'> & { id?: string },
) {
  const db = getDb();
  const [saved] = await db
    .insert(maturityScores)
    .values({ id: data.id ?? nanoid(), ...data })
    .returning();
  return saved!;
}

export async function getLatestMaturityScore(engagementId: string, tenantId: string) {
  const db = getDb();
  const [latest] = await db
    .select()
    .from(maturityScores)
    .where(and(eq(maturityScores.engagementId, engagementId), eq(maturityScores.tenantId, tenantId)))
    .orderBy(desc(maturityScores.calculatedAt))
    .limit(1);
  return latest ?? null;
}

export async function getMaturityScoreById(id: string, tenantId: string) {
  const db = getDb();
  return db.query.maturityScores.findFirst({
    where: and(eq(maturityScores.id, id), eq(maturityScores.tenantId, tenantId)),
  });
}

export const maturityRepository = { saveMaturityScore, getLatestMaturityScore, getMaturityScoreById };
