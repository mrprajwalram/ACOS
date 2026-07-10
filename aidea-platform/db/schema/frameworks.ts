import { pgTable, text, timestamp, pgEnum, json, real, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';

export const frameworkStatusEnum = pgEnum('framework_status', [
  'ACTIVE',
  'DEPRECATED',
]);

type QuadrantRule = {
  name: string;
  xMin: number; xMax: number;
  yMin: number; yMax: number;
  interpretation: string;
  recommendedActions: string[];
};

export const frameworks = pgTable('frameworks', {
  id:               text('id').primaryKey(),
  name:             text('name').notNull(),
  description:      text('description'),
  xAxisName:        text('x_axis_name').notNull(),
  yAxisName:        text('y_axis_name').notNull(),
  xAxisSourceMetric: text('x_axis_source_metric').notNull(),
  yAxisSourceMetric: text('y_axis_source_metric').notNull(),
  quadrantRulesJson: json('quadrant_rules_json').$type<QuadrantRule[]>().notNull(),
  version:          text('version').notNull().default('1.0.0'),
  status:           frameworkStatusEnum('status').notNull().default('ACTIVE'),
  createdAt:        timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const frameworkResults = pgTable(
  'framework_results',
  {
    id:              text('id').primaryKey(),
    engagementId:    text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:        text('tenant_id').notNull(),
    frameworkId:     text('framework_id').notNull().references(() => frameworks.id),
    xScore:          real('x_score').notNull(),
    yScore:          real('y_score').notNull(),
    quadrant:        text('quadrant').notNull(),
    interpretation:  text('interpretation').notNull(),
    evidenceRefsJson: json('evidence_refs_json').$type<string[]>().notNull().default([]),
    createdAt:       timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('framework_results_engagement_idx').on(table.engagementId),
  ],
);
