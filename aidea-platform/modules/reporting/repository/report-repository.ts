import { and, desc, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { reports } from '@/db/schema';
import { getDb } from '@/lib/db';

export async function saveReport(data: Omit<typeof reports.$inferInsert, 'id' | 'generatedAt' | 'updatedAt'> & { id?: string }) {
  const db = getDb();
  const [saved] = await db
    .insert(reports)
    .values({ id: data.id ?? nanoid(), ...data })
    .returning();
  return saved!;
}

export async function getReportById(id: string, tenantId: string) {
  const db = getDb();
  return db.query.reports.findFirst({ where: and(eq(reports.id, id), eq(reports.tenantId, tenantId)) });
}

export async function getLatestReportForEngagement(engagementId: string, tenantId: string) {
  const db = getDb();
  const [latest] = await db
    .select()
    .from(reports)
    .where(and(eq(reports.engagementId, engagementId), eq(reports.tenantId, tenantId)))
    .orderBy(desc(reports.generatedAt))
    .limit(1);
  return latest ?? null;
}

export async function updateReportExportUrl(id: string, tenantId: string, exportUrl: string) {
  const db = getDb();
  const [updated] = await db
    .update(reports)
    .set({ exportUrl, updatedAt: new Date() })
    .where(and(eq(reports.id, id), eq(reports.tenantId, tenantId)))
    .returning();
  return updated;
}

export async function updateReportStatus(
  id: string,
  tenantId: string,
  status: (typeof reports.$inferSelect)['status'],
) {
  const db = getDb();
  const [updated] = await db
    .update(reports)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(reports.id, id), eq(reports.tenantId, tenantId)))
    .returning();
  return updated;
}

export const reportRepository = {
  saveReport,
  getReportById,
  getLatestReportForEngagement,
  updateReportExportUrl,
  updateReportStatus,
};
