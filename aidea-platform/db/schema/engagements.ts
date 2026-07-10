import { pgTable, text, timestamp, pgEnum, index, json } from 'drizzle-orm/pg-core';
import { clients } from './clients';

export const engagementStatusEnum = pgEnum('engagement_status', [
  'DRAFT',
  'ACTIVE',
  'ASSESSMENT_IN_PROGRESS',
  'ANALYSIS_IN_PROGRESS',
  'REVIEW_IN_PROGRESS',
  'APPROVED',
  'CLOSED',
  'ARCHIVED',
]);

export const engagementTypeEnum = pgEnum('engagement_type', [
  'ASSESSMENT',
  'ADVISORY',
  'BLUEPRINT',
  'FULL_ENGAGEMENT',
]);

export const engagementPhaseEnum = pgEnum('engagement_phase', [
  'INTAKE',
  'ASSESSMENT',
  'DIAGNOSIS',
  'DISCOVERY',
  'PRIORITIZATION',
  'BUSINESS_CASE',
  'RISK',
  'SIMULATION',
  'BLUEPRINT',
  'REVIEW',
  'REPORT',
]);

export const engagements = pgTable(
  'engagements',
  {
    id:                   text('id').primaryKey(),
    tenantId:             text('tenant_id').notNull(),
    clientId:             text('client_id').notNull().references(() => clients.id, { onDelete: 'cascade' }),
    name:                 text('name').notNull(),
    engagementType:       engagementTypeEnum('engagement_type').notNull().default('FULL_ENGAGEMENT'),
    scope:                text('scope'),
    objectivesJson:       json('objectives_json').$type<string[]>().notNull().default([]),
    status:               engagementStatusEnum('status').notNull().default('DRAFT'),
    currentPhase:         engagementPhaseEnum('current_phase').notNull().default('INTAKE'),
    startDate:            timestamp('start_date', { withTimezone: true }),
    targetCompletionDate: timestamp('target_completion_date', { withTimezone: true }),
    leadConsultantId:     text('lead_consultant_id').notNull(),
    createdBy:            text('created_by').notNull(),
    createdAt:            timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt:            timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('engagements_tenant_status_idx').on(table.tenantId, table.status),
    index('engagements_client_idx').on(table.clientId),
    index('engagements_lead_idx').on(table.leadConsultantId),
  ],
);
