import { pgTable, text, timestamp, real, json, pgEnum, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';
import { useCases } from './use-cases';

export const businessCaseStatusEnum = pgEnum('business_case_status', [
  'DRAFT',
  'GENERATED',
  'CONSULTANT_REVIEWED',
  'APPROVED',
  'ARCHIVED',
]);

export const calculatorTemplates = pgTable('calculator_templates', {
  id:               text('id').primaryKey(),
  name:             text('name').notNull(),
  type:             text('type').notNull(),
  inputsSchemaJson: json('inputs_schema_json').$type<Record<string, unknown>>().notNull(),
  formulaJson:      json('formula_json').$type<Record<string, unknown>>().notNull(),
  assumptionsJson:  json('assumptions_json').$type<string[]>().notNull().default([]),
  outputSchemaJson: json('output_schema_json').$type<Record<string, unknown>>().notNull(),
  version:          text('version').notNull().default('1.0.0'),
  createdAt:        timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const businessCases = pgTable(
  'business_cases',
  {
    id:                   text('id').primaryKey(),
    engagementId:         text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:             text('tenant_id').notNull(),
    useCaseId:            text('use_case_id').references(() => useCases.id),
    calculatorTemplateId: text('calculator_template_id').references(() => calculatorTemplates.id),
    inputsJson:           json('inputs_json').$type<Record<string, unknown>>().notNull(),
    outputsJson:          json('outputs_json').$type<Record<string, unknown>>().notNull(),
    assumptionsJson:      json('assumptions_json').$type<string[]>().notNull().default([]),
    investmentLow:        real('investment_low'),
    investmentHigh:       real('investment_high'),
    benefitLow:           real('benefit_low'),
    benefitHigh:          real('benefit_high'),
    currency:             text('currency').notNull().default('USD'),
    paybackLowMonths:     real('payback_low_months'),
    paybackHighMonths:    real('payback_high_months'),
    roiRange:             text('roi_range'),
    narrative:            text('narrative'),
    confidenceLevel:      real('confidence_level').notNull().default(0.7),
    status:               businessCaseStatusEnum('status').notNull().default('DRAFT'),
    version:              text('version').notNull().default('1'),
    generatedAt:          timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt:            timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('business_cases_engagement_idx').on(table.engagementId),
    index('business_cases_tenant_idx').on(table.tenantId),
  ],
);
