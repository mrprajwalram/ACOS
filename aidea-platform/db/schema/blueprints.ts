import { pgTable, text, timestamp, real, json, pgEnum, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';

export const blueprintStatusEnum = pgEnum('blueprint_status', [
  'DRAFT',
  'GENERATED',
  'IN_REVIEW',
  'APPROVED',
  'ARCHIVED',
]);

export const horizonEnum = pgEnum('horizon', [
  'ZERO_TO_90_DAYS',
  'THREE_TO_SIX_MONTHS',
  'SIX_TO_TWELVE_MONTHS',
  'TWELVE_TO_THIRTYSIX_MONTHS',
]);

export const roadmapItems = pgTable(
  'roadmap_items',
  {
    id:                    text('id').primaryKey(),
    engagementId:          text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:              text('tenant_id').notNull(),
    title:                 text('title').notNull(),
    description:           text('description'),
    horizon:               horizonEnum('horizon').notNull(),
    relatedUseCaseIdsJson: json('related_use_case_ids_json').$type<string[]>().notNull().default([]),
    estimatedBudgetLow:    real('estimated_budget_low'),
    estimatedBudgetHigh:   real('estimated_budget_high'),
    currency:              text('currency').notNull().default('USD'),
    expectedBenefitsJson:  json('expected_benefits_json').$type<string[]>().notNull().default([]),
    maturityImpactJson:    json('maturity_impact_json').$type<Record<string, number>>(),
    dependenciesJson:      json('dependencies_json').$type<string[]>().notNull().default([]),
    recommendedEnablersJson: json('recommended_enablers_json').$type<string[]>().notNull().default([]),
    createdAt:             timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('roadmap_items_engagement_idx').on(table.engagementId),
  ],
);

type BlueprintRoadmapSection = {
  phase: string;
  initiatives: string[];
  dependencies: string[];
  successMetrics: string[];
};

export const blueprints = pgTable(
  'blueprints',
  {
    id:                     text('id').primaryKey(),
    engagementId:           text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:               text('tenant_id').notNull(),
    title:                  text('title').notNull(),
    executiveSummary:       text('executive_summary'),
    roadmapJson:            json('roadmap_json').$type<BlueprintRoadmapSection[]>().notNull().default([]),
    budgetJson:             json('budget_json').$type<Record<string, unknown>>(),
    governanceJson:         json('governance_json').$type<Record<string, unknown>>(),
    kpisJson:               json('kpis_json').$type<string[]>().notNull().default([]),
    recommendedEnablersJson: json('recommended_enablers_json').$type<string[]>().notNull().default([]),
    status:                 blueprintStatusEnum('status').notNull().default('DRAFT'),
    version:                text('version').notNull().default('1'),
    createdAt:              timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt:              timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('blueprints_engagement_idx').on(table.engagementId),
    index('blueprints_tenant_status_idx').on(table.tenantId, table.status),
  ],
);
