import { pgTable, text, timestamp, real, json, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';
import { assessmentRuns } from './assessment-runs';

export const maturityBands = pgTable('maturity_bands', {
  id:                  text('id').primaryKey(),
  name:                text('name').notNull(),
  minScore:            real('min_score').notNull(),
  maxScore:            real('max_score').notNull(),
  description:         text('description').notNull(),
  recommendedNarrative: text('recommended_narrative'),
  version:             text('version').notNull().default('1.0.0'),
  createdAt:           timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const maturityScores = pgTable(
  'maturity_scores',
  {
    id:                    text('id').primaryKey(),
    engagementId:          text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:              text('tenant_id').notNull(),
    assessmentRunId:       text('assessment_run_id').notNull().references(() => assessmentRuns.id),
    overallScore:          real('overall_score').notNull(),
    maturityBand:          text('maturity_band').notNull(),
    dimensionScoresJson:   json('dimension_scores_json').$type<Record<string, number>>().notNull(),
    personaScoresJson:     json('persona_scores_json').$type<Record<string, Record<string, number>>>().notNull().default({}),
    benchmarkComparisonJson: json('benchmark_comparison_json').$type<Record<string, unknown>>(),
    confidenceScore:       real('confidence_score').notNull(),
    calculationVersion:    text('calculation_version').notNull().default('1.0.0'),
    calculatedAt:          timestamp('calculated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('maturity_scores_engagement_idx').on(table.engagementId),
    index('maturity_scores_tenant_idx').on(table.tenantId),
  ],
);
