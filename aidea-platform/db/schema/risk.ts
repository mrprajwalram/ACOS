import { pgTable, text, timestamp, real, json, pgEnum, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';

export const riskAnalysisStatusEnum = pgEnum('risk_analysis_status', [
  'DRAFT',
  'GENERATED',
  'APPROVED',
  'ARCHIVED',
]);

type RiskFactor = {
  id: string;
  name: string;
  category: 'revenue' | 'margin' | 'customer' | 'technology' | 'talent' | 'competitive' | 'security';
  description: string;
  defaultWeight: number;
};

export const riskModels = pgTable('risk_models', {
  id:               text('id').primaryKey(),
  name:             text('name').notNull(),
  version:          text('version').notNull().default('1.0.0'),
  riskFactorsJson:  json('risk_factors_json').$type<RiskFactor[]>().notNull(),
  createdAt:        timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

type RiskCategoryResult = {
  category: string;
  severity: 'low' | 'medium' | 'high';
  rationale: string;
};

export const riskAnalyses = pgTable(
  'risk_analyses',
  {
    id:                          text('id').primaryKey(),
    engagementId:                text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:                    text('tenant_id').notNull(),
    riskModelId:                 text('risk_model_id').references(() => riskModels.id),
    riskSummary:                 text('risk_summary'),
    valueAtRiskLow:              real('value_at_risk_low'),
    valueAtRiskHigh:             real('value_at_risk_high'),
    currency:                    text('currency').notNull().default('USD'),
    riskScore:                   real('risk_score'),
    riskCategoriesJson:          json('risk_categories_json').$type<RiskCategoryResult[]>().notNull().default([]),
    partialTransformationRisksJson: json('partial_transformation_risks_json').$type<string[]>().notNull().default([]),
    status:                      riskAnalysisStatusEnum('status').notNull().default('DRAFT'),
    version:                     text('version').notNull().default('1'),
    generatedAt:                 timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('risk_analyses_engagement_idx').on(table.engagementId),
  ],
);
