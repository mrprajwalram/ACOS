import { pgTable, text, timestamp, json, pgEnum, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';

export const reportStatusEnum = pgEnum('report_status', [
  'DRAFT',
  'GENERATED',
  'APPROVED',
  'PUBLISHED',
  'ARCHIVED',
]);

export const reportTypeEnum = pgEnum('report_type', [
  'MATURITY',
  'OPPORTUNITY',
  'BLUEPRINT',
  'EXECUTIVE',
  'RISK',
]);

type ReportSection = {
  id: string;
  title: string;
  content: string;
  artifactId?: string;
  order: number;
};

export const reports = pgTable(
  'reports',
  {
    id:           text('id').primaryKey(),
    engagementId: text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:     text('tenant_id').notNull(),
    reportType:   reportTypeEnum('report_type').notNull(),
    title:        text('title').notNull(),
    sectionsJson: json('sections_json').$type<ReportSection[]>().notNull().default([]),
    exportUrl:    text('export_url'),
    status:       reportStatusEnum('status').notNull().default('DRAFT'),
    version:      text('version').notNull().default('1'),
    generatedAt:  timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt:    timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('reports_engagement_idx').on(table.engagementId),
    index('reports_tenant_status_idx').on(table.tenantId, table.status),
  ],
);
