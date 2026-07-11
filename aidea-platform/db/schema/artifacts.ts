import { pgTable, text, timestamp, real, json, pgEnum, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';

export const artifactStatusEnum = pgEnum('artifact_status', [
  'GENERATED',
  'NEEDS_MORE_EVIDENCE',
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED',
  'SUPERSEDED',
]);

export const artifactTypeEnum = pgEnum('artifact_type', [
  'MATURITY_INTERPRETATION',
  'WORKSHOP_SYNTHESIS',
  'USE_CASE_PORTFOLIO',
  'HOTSPOTS_WHITESPACES',
  'PRIORITIZATION',
  'BUSINESS_CASE',
  'RISK_ANALYSIS',
  'SIMULATION',
  'BLUEPRINT',
  'REPORT',
  'ORCHESTRATION',
  'ENGAGEMENT_INTAKE',
  'ASSESSMENT_GUIDANCE',
]);

export const aiArtifacts = pgTable(
  'ai_artifacts',
  {
    id:               text('id').primaryKey(),
    engagementId:     text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:         text('tenant_id').notNull(),
    agentId:          text('agent_id').notNull(),
    artifactType:     artifactTypeEnum('artifact_type').notNull(),
    inputHash:        text('input_hash').notNull(),
    outputJson:       json('output_json').$type<Record<string, unknown>>().notNull(),
    narrativeMarkdown: text('narrative_markdown'),
    confidenceScore:  real('confidence_score').notNull(),
    evidenceRefsJson: json('evidence_refs_json').$type<string[]>().notNull().default([]),
    assumptionsJson:  json('assumptions_json').$type<string[]>().notNull().default([]),
    status:           artifactStatusEnum('status').notNull().default('GENERATED'),
    version:          text('version').notNull().default('1'),
    createdAt:        timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('ai_artifacts_engagement_type_idx').on(table.engagementId, table.artifactType),
    index('ai_artifacts_tenant_status_idx').on(table.tenantId, table.status),
    index('ai_artifacts_agent_idx').on(table.agentId),
  ],
);

export const workshopInputs = pgTable(
  'workshop_inputs',
  {
    id:             text('id').primaryKey(),
    engagementId:   text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:       text('tenant_id').notNull(),
    title:          text('title').notNull(),
    inputType:      text('input_type').notNull(),
    content:        text('content'),
    uploadedFileId: text('uploaded_file_id'),
    capturedBy:     text('captured_by').notNull(),
    capturedAt:     timestamp('captured_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('workshop_inputs_engagement_idx').on(table.engagementId),
  ],
);

export const painPoints = pgTable(
  'pain_points',
  {
    id:               text('id').primaryKey(),
    engagementId:     text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:         text('tenant_id').notNull(),
    title:            text('title').notNull(),
    description:      text('description'),
    businessFunction: text('business_function'),
    severity:         text('severity').notNull().default('medium'),
    evidenceRefsJson: json('evidence_refs_json').$type<string[]>().notNull().default([]),
    source:           text('source').notNull(),
    createdAt:        timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('pain_points_engagement_idx').on(table.engagementId),
  ],
);
