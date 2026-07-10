import { pgTable, text, timestamp, real, json, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';

type SimulationOutcome = {
  metric: string;
  direction: 'increase' | 'decrease';
  estimatedRange: string;
};

export const simulationScenarios = pgTable(
  'simulation_scenarios',
  {
    id:                        text('id').primaryKey(),
    engagementId:              text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:                  text('tenant_id').notNull(),
    name:                      text('name').notNull(),
    selectedInitiativesJson:   json('selected_initiatives_json').$type<string[]>().notNull().default([]),
    maturityScoreBefore:       real('maturity_score_before').notNull(),
    maturityScoreAfter:        real('maturity_score_after').notNull(),
    expectedOutcomesJson:      json('expected_outcomes_json').$type<SimulationOutcome[]>().notNull().default([]),
    operatingModelChangesJson: json('operating_model_changes_json').$type<string[]>().notNull().default([]),
    risksReducedJson:          json('risks_reduced_json').$type<string[]>().notNull().default([]),
    costBenefitSummaryJson:    json('cost_benefit_summary_json').$type<Record<string, unknown>>(),
    createdBy:                 text('created_by').notNull(),
    createdAt:                 timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('simulation_scenarios_engagement_idx').on(table.engagementId),
  ],
);
