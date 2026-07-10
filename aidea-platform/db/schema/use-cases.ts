import { pgTable, text, timestamp, pgEnum, json, index, integer, real } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';

export const aiPatternEnum = pgEnum('ai_pattern', [
  'COPILOT',
  'AGENT',
  'AUTOMATION',
  'ANALYTICS',
  'KNOWLEDGE_INTELLIGENCE',
  'SIMULATION',
]);

export const valueDriverEnum = pgEnum('value_driver', [
  'REVENUE',
  'COST',
  'PRODUCTIVITY',
  'EXPERIENCE',
  'RISK',
  'SPEED',
]);

export const complexityEnum = pgEnum('complexity', [
  'LOW',
  'MEDIUM',
  'HIGH',
]);

export const useCaseStatusEnum = pgEnum('use_case_status', [
  'GENERATED',
  'VALIDATED',
  'REJECTED',
  'IN_BLUEPRINT',
]);

export const priorityBandEnum = pgEnum('priority_band', [
  'QUICK_WIN',
  'STRATEGIC_BET',
  'FOUNDATION',
  'DEFER',
]);

export const useCaseTemplates = pgTable('use_case_templates', {
  id:                   text('id').primaryKey(),
  title:                text('title').notNull(),
  description:          text('description').notNull(),
  industry:             text('industry').notNull(),
  valueChainStage:      text('value_chain_stage').notNull(),
  businessFunction:     text('business_function').notNull(),
  aiPattern:            aiPatternEnum('ai_pattern').notNull(),
  valueDriver:          valueDriverEnum('value_driver').notNull(),
  complexity:           complexityEnum('complexity').notNull(),
  dataRequirementsJson: json('data_requirements_json').$type<string[]>().notNull().default([]),
  recommendedEnablersJson: json('recommended_enablers_json').$type<string[]>().notNull().default([]),
  valueHypothesis:      text('value_hypothesis'),
  version:              text('version').notNull().default('1.0.0'),
  createdAt:            timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const useCases = pgTable(
  'use_cases',
  {
    id:                      text('id').primaryKey(),
    engagementId:            text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:                text('tenant_id').notNull(),
    sourceTemplateId:        text('source_template_id').references(() => useCaseTemplates.id),
    title:                   text('title').notNull(),
    description:             text('description').notNull(),
    businessFunction:        text('business_function').notNull(),
    valueChainStage:         text('value_chain_stage').notNull(),
    aiPattern:               aiPatternEnum('ai_pattern').notNull(),
    valueDriver:             valueDriverEnum('value_driver').notNull(),
    complexity:              complexityEnum('complexity').notNull(),
    painPoint:               text('pain_point'),
    expectedOutcome:         text('expected_outcome'),
    dataRequirementsJson:    json('data_requirements_json').$type<string[]>().notNull().default([]),
    recommendedEnablersJson: json('recommended_enablers_json').$type<string[]>().notNull().default([]),
    evidenceRefsJson:        json('evidence_refs_json').$type<string[]>().notNull().default([]),
    status:                  useCaseStatusEnum('status').notNull().default('GENERATED'),
    source:                  text('source').notNull().default('AI_GENERATED'),
    createdAt:               timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt:               timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('use_cases_engagement_idx').on(table.engagementId),
    index('use_cases_tenant_status_idx').on(table.tenantId, table.status),
  ],
);

export const useCaseScores = pgTable(
  'use_case_scores',
  {
    id:                  text('id').primaryKey(),
    useCaseId:           text('use_case_id').notNull().references(() => useCases.id, { onDelete: 'cascade' }),
    tenantId:            text('tenant_id').notNull(),
    businessValue:       integer('business_value').notNull(),
    revenueImpact:       integer('revenue_impact').notNull(),
    costReduction:       integer('cost_reduction').notNull(),
    marginImprovement:   integer('margin_improvement').notNull(),
    customerImpact:      integer('customer_impact').notNull(),
    strategicImportance: integer('strategic_importance').notNull(),
    dataReadiness:       integer('data_readiness').notNull(),
    techReadiness:       integer('tech_readiness').notNull(),
    executionComplexity: integer('execution_complexity').notNull(),
    risk:                integer('risk').notNull(),
    timeToValue:         integer('time_to_value').notNull(),
    weightedScore:       real('weighted_score').notNull(),
    priorityBand:        priorityBandEnum('priority_band').notNull(),
    rationale:           text('rationale'),
    scoredAt:            timestamp('scored_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('use_case_scores_use_case_idx').on(table.useCaseId),
  ],
);

type ValueChainStage = {
  id: string;
  name: string;
  description: string;
  functions: string[];
};

export const valueChainMaps = pgTable('value_chain_maps', {
  id:          text('id').primaryKey(),
  industry:    text('industry').notNull(),
  companyType: text('company_type').notNull(),
  version:     text('version').notNull().default('1.0.0'),
  stagesJson:  json('stages_json').$type<ValueChainStage[]>().notNull(),
  createdAt:   timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
