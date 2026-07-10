import { pgTable, text, timestamp, pgEnum, json, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';
import { assessmentTemplates } from './assessment-templates';

export const assessmentRunStatusEnum = pgEnum('assessment_run_status', [
  'CREATED',
  'IN_PROGRESS',
  'SUBMITTED',
  'SCORED',
  'ARCHIVED',
]);

export const assessmentRuns = pgTable(
  'assessment_runs',
  {
    id:                   text('id').primaryKey(),
    engagementId:         text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:             text('tenant_id').notNull(),
    assessmentTemplateId: text('assessment_template_id').notNull().references(() => assessmentTemplates.id),
    status:               assessmentRunStatusEnum('status').notNull().default('CREATED'),
    launchedAt:           timestamp('launched_at', { withTimezone: true }),
    completedAt:          timestamp('completed_at', { withTimezone: true }),
    createdBy:            text('created_by').notNull(),
    createdAt:            timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt:            timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('runs_engagement_idx').on(table.engagementId),
    index('runs_tenant_status_idx').on(table.tenantId, table.status),
  ],
);

export const assessmentResponses = pgTable(
  'assessment_responses',
  {
    id:               text('id').primaryKey(),
    assessmentRunId:  text('assessment_run_id').notNull().references(() => assessmentRuns.id, { onDelete: 'cascade' }),
    tenantId:         text('tenant_id').notNull(),
    stakeholderId:    text('stakeholder_id').notNull(),
    questionId:       text('question_id').notNull(),
    rawResponseJson:  json('raw_response_json').$type<unknown>().notNull(),
    normalizedScore:  text('normalized_score'),
    comment:          text('comment'),
    evidenceRefsJson: json('evidence_refs_json').$type<string[]>().notNull().default([]),
    submittedAt:      timestamp('submitted_at', { withTimezone: true }),
    createdAt:        timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('responses_run_stakeholder_idx').on(table.assessmentRunId, table.stakeholderId),
    index('responses_tenant_idx').on(table.tenantId),
  ],
);
