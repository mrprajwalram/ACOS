import { and, desc, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { riskAnalyses } from '@/db/schema';
import { getDb } from '@/lib/db';

export async function saveRiskAnalysis(
  data: Omit<typeof riskAnalyses.$inferInsert, 'id' | 'generatedAt'> & { id?: string },
) {
  const db = getDb();
  const [saved] = await db
    .insert(riskAnalyses)
    .values({ id: data.id ?? nanoid(), ...data })
    .returning();
  return saved!;
}

export async function getRiskAnalysesForEngagement(engagementId: string, tenantId: string) {
  const db = getDb();
  return db
    .select()
    .from(riskAnalyses)
    .where(and(eq(riskAnalyses.engagementId, engagementId), eq(riskAnalyses.tenantId, tenantId)));
}

export async function getLatestRiskAnalysis(engagementId: string, tenantId: string) {
  const db = getDb();
  const [latest] = await db
    .select()
    .from(riskAnalyses)
    .where(and(eq(riskAnalyses.engagementId, engagementId), eq(riskAnalyses.tenantId, tenantId)))
    .orderBy(desc(riskAnalyses.generatedAt))
    .limit(1);
  return latest ?? null;
}

export const riskRepository = { saveRiskAnalysis, getRiskAnalysesForEngagement, getLatestRiskAnalysis };
