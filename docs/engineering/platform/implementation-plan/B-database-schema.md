# Section B — Database Schema: Complete Drizzle ORM Definition

**Prerequisites:** Section A (scaffold), Section P decision #2 (Drizzle), #7 (shared DB)  
**Produces:** All 25+ Drizzle table definitions, relations, indexes, migration strategy, seed shapes

---

## B.1 Modeling Principles

- Every table that stores client data carries `tenant_id` (directly or via FK chain to `engagements.tenant_id`).
- All string IDs use `nanoid()` (21-char URL-safe strings, no UUID v4 collision risk).
- All timestamps are `timestamp('created_at', { withTimezone: true })`.
- JSON columns use `json()` typed as `$type<T>()` for type safety.
- All enum-backed columns use Drizzle `pgEnum()` so Postgres enforces values.
- Every table has a composite index on the most common query pair (e.g., `[tenant_id, status]`).

---

## B.2 `db/schema/tenants.ts`

```typescript
import { pgTable, text, timestamp, pgEnum } from 'drizzle-orm/pg-core';

export const tenantStatusEnum = pgEnum('tenant_status', [
  'ACTIVE',
  'SUSPENDED',
  'ARCHIVED',
]);

export const tenants = pgTable('tenants', {
  id:        text('id').primaryKey(),
  name:      text('name').notNull(),
  status:    tenantStatusEnum('status').notNull().default('ACTIVE'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
```

---

## B.3 `db/schema/users.ts`

```typescript
import { pgTable, text, timestamp, pgEnum, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';

export const userRoleEnum = pgEnum('user_role', [
  'PLATFORM_ADMIN',
  'CONSULTANT',
  'REVIEWER',
  'ENGAGEMENT_MANAGER',
  'CLIENT_ADMIN',
  'CLIENT_STAKEHOLDER',
  'VIEWER',
]);

export const userStatusEnum = pgEnum('user_status', [
  'ACTIVE',
  'INACTIVE',
  'SUSPENDED',
]);

export const users = pgTable(
  'users',
  {
    id:                 text('id').primaryKey(),
    tenantId:           text('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
    clerkUserId:        text('clerk_user_id').notNull().unique(),
    name:               text('name').notNull(),
    email:              text('email').notNull(),
    role:               userRoleEnum('role').notNull().default('VIEWER'),
    status:             userStatusEnum('status').notNull().default('ACTIVE'),
    createdAt:          timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt:          timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('users_tenant_role_idx').on(table.tenantId, table.role),
    index('users_clerk_id_idx').on(table.clerkUserId),
  ],
);
```

---

## B.4 `db/schema/clients.ts`

```typescript
import { pgTable, text, timestamp, pgEnum, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';

export const industryEnum = pgEnum('industry', [
  'ENTERPRISE_SOFTWARE',
  'SAAS',
  'PROFESSIONAL_SERVICES',
  'PE_PORTFOLIO',
  'GCC',
  'FINANCIAL_SERVICES',
  'HEALTHCARE',
  'RETAIL',
  'MANUFACTURING',
  'OTHER',
]);

export const companySizeEnum = pgEnum('company_size', [
  'STARTUP',          // < 50
  'SMB',              // 50–250
  'MID_MARKET',       // 251–1000
  'ENTERPRISE',       // 1001–5000
  'LARGE_ENTERPRISE', // > 5000
]);

export const clientStatusEnum = pgEnum('client_status', [
  'ACTIVE',
  'INACTIVE',
  'ARCHIVED',
]);

export const clients = pgTable(
  'clients',
  {
    id:          text('id').primaryKey(),
    tenantId:    text('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
    name:        text('name').notNull(),
    industry:    industryEnum('industry').notNull(),
    segment:     text('segment'),
    companySize: companySizeEnum('company_size'),
    region:      text('region'),
    status:      clientStatusEnum('status').notNull().default('ACTIVE'),
    createdBy:   text('created_by').notNull(),
    createdAt:   timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt:   timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('clients_tenant_idx').on(table.tenantId),
    index('clients_tenant_status_idx').on(table.tenantId, table.status),
  ],
);
```

---

## B.5 `db/schema/engagements.ts`

```typescript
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
    tenantId:             text('tenant_id').notNull(),  // denormalised for perf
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
```

---

## B.6 `db/schema/stakeholders.ts`

```typescript
import { pgTable, text, timestamp, pgEnum, boolean, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';

export const personaEnum = pgEnum('persona', [
  'CEO',
  'CTO',
  'CIO',
  'CPO',
  'COO',
  'CFO',
  'CISO',
  'VP_ENGINEERING',
  'HEAD_SUPPORT',
  'HEAD_CS',
  'TRANSFORMATION_OFFICE',
  'OTHER',
]);

export const seniorityEnum = pgEnum('seniority', [
  'C_SUITE',
  'VP',
  'DIRECTOR',
  'MANAGER',
  'INDIVIDUAL_CONTRIBUTOR',
]);

export const stakeholderStatusEnum = pgEnum('stakeholder_status', [
  'INVITED',
  'ASSESSMENT_IN_PROGRESS',
  'ASSESSMENT_SUBMITTED',
  'ACTIVE',
]);

export const stakeholders = pgTable(
  'stakeholders',
  {
    id:                 text('id').primaryKey(),
    engagementId:       text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:           text('tenant_id').notNull(),
    userId:             text('user_id'),  // nullable — client may not have platform account
    name:               text('name').notNull(),
    email:              text('email').notNull(),
    persona:            personaEnum('persona').notNull(),
    function:           text('function'),
    seniority:          seniorityEnum('seniority'),
    assessmentRequired: boolean('assessment_required').notNull().default(true),
    status:             stakeholderStatusEnum('status').notNull().default('INVITED'),
    createdAt:          timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('stakeholders_engagement_idx').on(table.engagementId),
    index('stakeholders_tenant_idx').on(table.tenantId),
  ],
);
```

---

## B.7 `db/schema/assessment-templates.ts`

```typescript
import { pgTable, text, timestamp, pgEnum, real, integer, boolean, json, index } from 'drizzle-orm/pg-core';

export const templateStatusEnum = pgEnum('template_status', [
  'DRAFT',
  'ACTIVE',
  'DEPRECATED',
  'ARCHIVED',
]);

export const questionTypeEnum = pgEnum('question_type', [
  'LIKERT_1_5',
  'SINGLE_SELECT',
  'MULTI_SELECT',
  'NUMERIC',
  'FREE_TEXT',
  'EVIDENCE_UPLOAD',
]);

export const assessmentTemplates = pgTable(
  'assessment_templates',
  {
    id:          text('id').primaryKey(),
    name:        text('name').notNull(),
    version:     text('version').notNull().default('1.0.0'),
    industry:    text('industry'),
    description: text('description'),
    status:      templateStatusEnum('status').notNull().default('ACTIVE'),
    createdBy:   text('created_by').notNull(),
    createdAt:   timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt:   timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('templates_status_idx').on(table.status),
  ],
);

export const assessmentDimensions = pgTable(
  'assessment_dimensions',
  {
    id:               text('id').primaryKey(),
    templateId:       text('template_id').notNull().references(() => assessmentTemplates.id, { onDelete: 'cascade' }),
    name:             text('name').notNull(),
    description:      text('description'),
    weight:           real('weight').notNull(),  // 0–1, sum must = 1 across template
    displayOrder:     integer('display_order').notNull(),
    createdAt:        timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('dimensions_template_idx').on(table.templateId),
  ],
);

export const assessmentQuestions = pgTable(
  'assessment_questions',
  {
    id:               text('id').primaryKey(),
    templateId:       text('template_id').notNull().references(() => assessmentTemplates.id, { onDelete: 'cascade' }),
    dimensionId:      text('dimension_id').notNull().references(() => assessmentDimensions.id, { onDelete: 'cascade' }),
    persona:          text('persona'),  // null = shown to all personas
    questionText:     text('question_text').notNull(),
    questionType:     questionTypeEnum('question_type').notNull().default('LIKERT_1_5'),
    optionsJson:      json('options_json').$type<string[]>(),
    weight:           real('weight').notNull().default(1),
    guidanceText:     text('guidance_text'),
    evidenceRequired: boolean('evidence_required').notNull().default(false),
    displayOrder:     integer('display_order').notNull(),
    createdAt:        timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('questions_template_dimension_idx').on(table.templateId, table.dimensionId),
    index('questions_persona_idx').on(table.persona),
  ],
);
```

---

## B.8 `db/schema/assessment-runs.ts`

```typescript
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
    normalizedScore:  text('normalized_score'),  // 1–5 Likert or computed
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
```

---

## B.9 `db/schema/maturity.ts`

```typescript
import { pgTable, text, timestamp, real, json, index, integer } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';
import { assessmentRuns } from './assessment-runs';

// Seeded from data/seed/maturity-bands.json — managed by Knowledge Repository
export const maturityBands = pgTable('maturity_bands', {
  id:                  text('id').primaryKey(),
  name:                text('name').notNull(),   // 'Product 1.0', 'Product 2.0', etc.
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
    maturityBand:          text('maturity_band').notNull(),  // 'Product 1.0'–'Product 4.0'
    dimensionScoresJson:   json('dimension_scores_json').$type<Record<string, number>>().notNull(),
    personaScoresJson:     json('persona_scores_json').$type<Record<string, Record<string, number>>>().notNull().default({}),
    benchmarkComparisonJson: json('benchmark_comparison_json').$type<Record<string, unknown>>(),
    confidenceScore:       real('confidence_score').notNull(),  // 0.0–1.0
    calculationVersion:    text('calculation_version').notNull().default('1.0.0'),
    calculatedAt:          timestamp('calculated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('maturity_scores_engagement_idx').on(table.engagementId),
    index('maturity_scores_tenant_idx').on(table.tenantId),
  ],
);
```

---

## B.10 `db/schema/frameworks.ts`

```typescript
import { pgTable, text, timestamp, pgEnum, json, real, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';

export const frameworkStatusEnum = pgEnum('framework_status', [
  'ACTIVE',
  'DEPRECATED',
]);

// Seeded from data/seed/framework-library.json
export const frameworks = pgTable('frameworks', {
  id:               text('id').primaryKey(),
  name:             text('name').notNull(),
  description:      text('description'),
  xAxisName:        text('x_axis_name').notNull(),
  yAxisName:        text('y_axis_name').notNull(),
  // which scoring dimension drives each axis (e.g. 'ai_adoption_maturity')
  xAxisSourceMetric: text('x_axis_source_metric').notNull(),
  yAxisSourceMetric: text('y_axis_source_metric').notNull(),
  quadrantRulesJson: json('quadrant_rules_json').$type<QuadrantRule[]>().notNull(),
  version:          text('version').notNull().default('1.0.0'),
  status:           frameworkStatusEnum('status').notNull().default('ACTIVE'),
  createdAt:        timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Stored inline in frameworks.quadrantRulesJson
type QuadrantRule = {
  name: string;
  xMin: number; xMax: number;
  yMin: number; yMax: number;
  interpretation: string;
  recommendedActions: string[];
};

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
```

---

## B.11 `db/schema/use-cases.ts`

```typescript
import { pgTable, text, timestamp, pgEnum, json, index, integer } from 'drizzle-orm/pg-core';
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

// Seeded from data/seed/use-case-library.json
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
    businessValue:       integer('business_value').notNull(),   // 1–10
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

// Seeded from data/seed/value-chain-maps.json
export const valueChainMaps = pgTable('value_chain_maps', {
  id:          text('id').primaryKey(),
  industry:    text('industry').notNull(),
  companyType: text('company_type').notNull(),
  version:     text('version').notNull().default('1.0.0'),
  stagesJson:  json('stages_json').$type<ValueChainStage[]>().notNull(),
  createdAt:   timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

type ValueChainStage = {
  id: string;
  name: string;
  description: string;
  functions: string[];
};
```

---

## B.12 `db/schema/calculators.ts`

```typescript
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

// Seeded from data/seed/calculator-templates.json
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
```

---

## B.13 `db/schema/risk.ts`

```typescript
import { pgTable, text, timestamp, real, json, pgEnum, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';

export const riskAnalysisStatusEnum = pgEnum('risk_analysis_status', [
  'DRAFT',
  'GENERATED',
  'APPROVED',
  'ARCHIVED',
]);

// Seeded from data/seed/risk-models.json
export const riskModels = pgTable('risk_models', {
  id:               text('id').primaryKey(),
  name:             text('name').notNull(),
  version:          text('version').notNull().default('1.0.0'),
  riskFactorsJson:  json('risk_factors_json').$type<RiskFactor[]>().notNull(),
  createdAt:        timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

type RiskFactor = {
  id: string;
  name: string;
  category: 'revenue' | 'margin' | 'customer' | 'technology' | 'talent' | 'competitive' | 'security';
  description: string;
  defaultWeight: number;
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
    riskScore:                   real('risk_score'),  // 0–100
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

type RiskCategoryResult = {
  category: string;
  severity: 'low' | 'medium' | 'high';
  rationale: string;
};
```

---

## B.14 `db/schema/blueprints.ts`

```typescript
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

type BlueprintRoadmapSection = {
  phase: string;
  initiatives: string[];
  dependencies: string[];
  successMetrics: string[];
};
```

---

## B.15 `db/schema/simulator.ts`

```typescript
import { pgTable, text, timestamp, real, json, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';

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

type SimulationOutcome = {
  metric: string;
  direction: 'increase' | 'decrease';
  estimatedRange: string;
};
```

---

## B.16 `db/schema/artifacts.ts`

```typescript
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
]);

export const aiArtifacts = pgTable(
  'ai_artifacts',
  {
    id:               text('id').primaryKey(),
    engagementId:     text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:         text('tenant_id').notNull(),
    agentId:          text('agent_id').notNull(),
    artifactType:     artifactTypeEnum('artifact_type').notNull(),
    inputHash:        text('input_hash').notNull(),  // SHA-256 of canonical input JSON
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

// Workshop inputs captured by consultants
export const workshopInputs = pgTable(
  'workshop_inputs',
  {
    id:             text('id').primaryKey(),
    engagementId:   text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:       text('tenant_id').notNull(),
    title:          text('title').notNull(),
    inputType:      text('input_type').notNull(),  // 'notes' | 'transcript' | 'observation' | 'document'
    content:        text('content'),
    uploadedFileId: text('uploaded_file_id'),  // Vercel Blob ID
    capturedBy:     text('captured_by').notNull(),
    capturedAt:     timestamp('captured_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('workshop_inputs_engagement_idx').on(table.engagementId),
  ],
);

// Pain points extracted from workshops
export const painPoints = pgTable(
  'pain_points',
  {
    id:               text('id').primaryKey(),
    engagementId:     text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:         text('tenant_id').notNull(),
    title:            text('title').notNull(),
    description:      text('description'),
    businessFunction: text('business_function'),
    severity:         text('severity').notNull().default('medium'),  // low | medium | high
    evidenceRefsJson: json('evidence_refs_json').$type<string[]>().notNull().default([]),
    source:           text('source').notNull(),  // 'workshop' | 'assessment' | 'consultant'
    createdAt:        timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('pain_points_engagement_idx').on(table.engagementId),
  ],
);
```

---

## B.17 `db/schema/reviews.ts`

```typescript
import { pgTable, text, timestamp, json, pgEnum, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';
import { aiArtifacts } from './artifacts';

export const reviewStatusEnum = pgEnum('review_status', [
  'PENDING',
  'IN_REVIEW',
  'APPROVED',
  'REJECTED',
  'NEEDS_REVISION',
  'REVISED',
]);

export const reviews = pgTable(
  'reviews',
  {
    id:               text('id').primaryKey(),
    engagementId:     text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:         text('tenant_id').notNull(),
    artifactId:       text('artifact_id').notNull().references(() => aiArtifacts.id),
    reviewerId:       text('reviewer_id').notNull(),
    status:           reviewStatusEnum('status').notNull().default('PENDING'),
    comments:         text('comments'),
    requiredEditsJson: json('required_edits_json').$type<string[]>().notNull().default([]),
    approvedSectionsJson: json('approved_sections_json').$type<string[]>().notNull().default([]),
    approvedAt:       timestamp('approved_at', { withTimezone: true }),
    createdAt:        timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt:        timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('reviews_engagement_idx').on(table.engagementId),
    index('reviews_reviewer_status_idx').on(table.reviewerId, table.status),
    index('reviews_artifact_idx').on(table.artifactId),
  ],
);
```

---

## B.18 `db/schema/reports.ts`

```typescript
import { pgTable, text, timestamp, json, pgEnum, index } from 'drizzle-orm/pg-core';
import { engagements } from './engagements';

export const reportStatusEnum = pgEnum('report_status', [
  'DRAFT',
  'GENERATED',
  'APPROVED',
  'PUBLISHED',
  'ARCHIVED',
]);

export const reportTypeEnum = pgEnum('report_type', [
  'MATURITY',
  'OPPORTUNITY',
  'BLUEPRINT',
  'EXECUTIVE',
  'RISK',
]);

export const reports = pgTable(
  'reports',
  {
    id:           text('id').primaryKey(),
    engagementId: text('engagement_id').notNull().references(() => engagements.id, { onDelete: 'cascade' }),
    tenantId:     text('tenant_id').notNull(),
    reportType:   reportTypeEnum('report_type').notNull(),
    title:        text('title').notNull(),
    sectionsJson: json('sections_json').$type<ReportSection[]>().notNull().default([]),
    exportUrl:    text('export_url'),  // Vercel Blob URL for HTML export
    status:       reportStatusEnum('status').notNull().default('DRAFT'),
    version:      text('version').notNull().default('1'),
    generatedAt:  timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt:    timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('reports_engagement_idx').on(table.engagementId),
    index('reports_tenant_status_idx').on(table.tenantId, table.status),
  ],
);

type ReportSection = {
  id: string;
  title: string;
  content: string;  // markdown
  artifactId?: string;
  order: number;
};
```

---

## B.19 `db/schema/audit-logs.ts`

```typescript
import { pgTable, text, timestamp, json, index } from 'drizzle-orm/pg-core';

export const auditLogs = pgTable(
  'audit_logs',
  {
    id:          text('id').primaryKey(),
    tenantId:    text('tenant_id').notNull(),
    actorUserId: text('actor_user_id').notNull(),
    entityType:  text('entity_type').notNull(),  // 'engagement' | 'assessment' | etc.
    entityId:    text('entity_id').notNull(),
    action:      text('action').notNull(),        // 'CREATE' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'EXPORT' etc.
    beforeJson:  json('before_json').$type<Record<string, unknown>>(),
    afterJson:   json('after_json').$type<Record<string, unknown>>(),
    ipAddress:   text('ip_address'),
    requestId:   text('request_id'),
    createdAt:   timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('audit_logs_tenant_idx').on(table.tenantId),
    index('audit_logs_entity_idx').on(table.entityType, table.entityId),
    index('audit_logs_actor_idx').on(table.actorUserId),
    index('audit_logs_created_at_idx').on(table.createdAt),
  ],
);
```

---

## B.20 `db/schema/index.ts` — Re-export All Tables

```typescript
export * from './tenants';
export * from './users';
export * from './clients';
export * from './engagements';
export * from './stakeholders';
export * from './assessment-templates';
export * from './assessment-runs';
export * from './maturity';
export * from './frameworks';
export * from './use-cases';
export * from './calculators';
export * from './risk';
export * from './blueprints';
export * from './simulator';
export * from './artifacts';
export * from './reviews';
export * from './reports';
export * from './audit-logs';
```

---

## B.21 `db/index.ts` — Lazy Drizzle Client

```typescript
import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import * as schema from './schema';

// Lazy initialization — never crashes at build time
let db: ReturnType<typeof drizzle<typeof schema>>;

export function getDb() {
  if (!db) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is not set');
    }
    const sql = neon(process.env.DATABASE_URL);
    db = drizzle(sql, { schema, logger: process.env.NODE_ENV === 'development' });
  }
  return db;
}

export type Db = ReturnType<typeof getDb>;
export { schema };
```

---

## B.22 Migration Strategy

```typescript
// db/migrate.ts
import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import { migrate } from 'drizzle-orm/neon-http/migrator';

async function runMigrations() {
  const sql = neon(process.env.DATABASE_URL!);
  const db = drizzle(sql);
  console.log('Running migrations...');
  await migrate(db, { migrationsFolder: './db/migrations' });
  console.log('Migrations complete.');
  process.exit(0);
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
```

Migration workflow:
1. `npm run db:generate` — generates new migration file in `db/migrations/`
2. `npm run db:migrate` — applies to target database
3. Never edit migration files after they have been applied to production.
4. Use separate Neon branches for dev / staging / production.

---

## B.23 Seed Data JSON Shapes

### `data/seed/product40-dimensions.json`

```json
[
  {
    "id": "dim_ai_adoption",
    "name": "AI Adoption Maturity",
    "description": "Measures how systematically and pervasively AI is embedded in the organization's products, processes, and decision-making.",
    "weight": 0.18,
    "displayOrder": 1,
    "version": "1.0.0",
    "status": "ACTIVE",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  },
  {
    "id": "dim_eng_productivity",
    "name": "Engineering Productivity Maturity",
    "description": "Measures the extent to which AI-native engineering practices have transformed software development velocity, quality, and operations.",
    "weight": 0.14,
    "displayOrder": 2,
    "version": "1.0.0",
    "status": "ACTIVE",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  },
  {
    "id": "dim_intelligent_ops",
    "name": "Intelligent Operations Maturity",
    "description": "Measures how deeply AI is embedded in operational processes.",
    "weight": 0.14,
    "displayOrder": 3,
    "version": "1.0.0",
    "status": "ACTIVE",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  },
  {
    "id": "dim_platformization",
    "name": "Platformization Readiness",
    "description": "Measures the organization's readiness to build, deliver, and monetize AI-native platform capabilities.",
    "weight": 0.12,
    "displayOrder": 4,
    "version": "1.0.0",
    "status": "ACTIVE",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  },
  {
    "id": "dim_commercial_model",
    "name": "Commercial Model Evolution",
    "description": "Measures how AI is reshaping the organization's go-to-market, pricing, and revenue model.",
    "weight": 0.12,
    "displayOrder": 5,
    "version": "1.0.0",
    "status": "ACTIVE",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  },
  {
    "id": "dim_business_resilience",
    "name": "Business Model Resilience",
    "description": "Measures the organization's ability to withstand and adapt to AI-driven industry disruption.",
    "weight": 0.10,
    "displayOrder": 6,
    "version": "1.0.0",
    "status": "ACTIVE",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  },
  {
    "id": "dim_data_knowledge",
    "name": "Data and Knowledge Readiness",
    "description": "Measures the quality, accessibility, and governance of the organization's data and knowledge assets.",
    "weight": 0.08,
    "displayOrder": 7,
    "version": "1.0.0",
    "status": "ACTIVE",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  },
  {
    "id": "dim_security_governance",
    "name": "Security and Governance Maturity",
    "description": "Measures the organization's AI security posture and responsible AI governance.",
    "weight": 0.06,
    "displayOrder": 8,
    "version": "1.0.0",
    "status": "ACTIVE",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  },
  {
    "id": "dim_operating_model",
    "name": "Operating Model Maturity",
    "description": "Measures how the organization's structure, roles, and ways of working have evolved to support AI-native transformation.",
    "weight": 0.06,
    "displayOrder": 9,
    "version": "1.0.0",
    "status": "ACTIVE",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  }
]
```

### `data/seed/maturity-bands.json`

```json
[
  {
    "id": "band_p10",
    "name": "Product 1.0",
    "minScore": 0,
    "maxScore": 25,
    "description": "Traditional, manual-heavy, fragmented operations. AI is discussed but not systematically adopted.",
    "recommendedNarrative": "Your organization is at an early stage of AI adoption. Foundational data infrastructure, process automation, and AI literacy programs should be prioritized before attempting advanced AI initiatives.",
    "version": "1.0.0",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  },
  {
    "id": "band_p20",
    "name": "Product 2.0",
    "minScore": 26,
    "maxScore": 50,
    "description": "Digitally enabled but not AI-native. Cloud adoption and agile practices underway. AI used in isolated pockets.",
    "recommendedNarrative": "Your organization has digital foundations but lacks systematic AI adoption. Focus on scaling AI pilots to production, building data platforms, and creating cross-functional AI delivery capabilities.",
    "version": "1.0.0",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  },
  {
    "id": "band_p30",
    "name": "Product 3.0",
    "minScore": 51,
    "maxScore": 75,
    "description": "Cloud/SaaS/agile mature with selective AI adoption. Some AI in production; not yet systematic or platform-wide.",
    "recommendedNarrative": "Your organization has meaningful AI capabilities. The focus should shift to platform-wide AI embedding, agentic workflows, and monetizing AI-native product differentiation.",
    "version": "1.0.0",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  },
  {
    "id": "band_p40",
    "name": "Product 4.0",
    "minScore": 76,
    "maxScore": 100,
    "description": "AI-native, agentic, platformized and intelligently operated. AI is embedded in core products, operations, and business model.",
    "recommendedNarrative": "Your organization is at the AI-native frontier. Focus on deepening AI moats, expanding platform ecosystem plays, and leading industry transformation narratives.",
    "version": "1.0.0",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  }
]
```

### `data/seed/framework-library.json` (representative entry)

```json
[
  {
    "id": "fw_ai_vulnerability_readiness",
    "name": "AI Vulnerability vs AI Readiness",
    "description": "Plots an organization's exposure to AI-driven disruption against its readiness to respond.",
    "xAxisName": "AI Vulnerability",
    "yAxisName": "AI Readiness",
    "xAxisSourceMetric": "dim_business_resilience",
    "yAxisSourceMetric": "dim_ai_adoption",
    "quadrantRules": [
      {
        "name": "Urgent Action Required",
        "xMin": 51, "xMax": 100, "yMin": 0, "yMax": 50,
        "interpretation": "High vulnerability, low readiness. Immediate transformation investment is critical.",
        "recommendedActions": ["Establish AI taskforce immediately", "Fast-track quick-win use cases", "Build data infrastructure"]
      },
      {
        "name": "Leverage and Scale",
        "xMin": 51, "xMax": 100, "yMin": 51, "yMax": 100,
        "interpretation": "High vulnerability but strong readiness. Accelerate AI deployment to convert readiness into competitive advantage.",
        "recommendedActions": ["Scale AI capabilities", "Expand into new use cases", "Build platform capabilities"]
      },
      {
        "name": "Build Foundations",
        "xMin": 0, "xMax": 50, "yMin": 0, "yMax": 50,
        "interpretation": "Low vulnerability, low readiness. Invest in AI foundations before competitors raise pressure.",
        "recommendedActions": ["Invest in data infrastructure", "Build AI literacy", "Pilot targeted use cases"]
      },
      {
        "name": "Competitive Advantage",
        "xMin": 0, "xMax": 50, "yMin": 51, "yMax": 100,
        "interpretation": "Low vulnerability, high readiness. Strong position to lead transformation and widen competitive moat.",
        "recommendedActions": ["Monetize AI capabilities", "Pursue platform plays", "Define industry standards"]
      }
    ],
    "version": "1.0.0",
    "status": "ACTIVE",
    "createdBy": "system",
    "createdAt": "2026-01-01T00:00:00Z"
  }
]
```

All 8 framework entries follow the same shape. The remaining 7 frameworks use the same `quadrantRules` structure with adapted axis names, source metrics, and interpretations as defined in `docs/AIDEA-ACOS-BRIDGE.md` Section 1 Module 4.

---

## B.24 Drizzle Relations (for type-safe joins)

```typescript
// db/schema/relations.ts
import { relations } from 'drizzle-orm';
import { tenants, users, clients, engagements, stakeholders,
         assessmentRuns, assessmentResponses, assessmentDimensions, assessmentQuestions,
         maturityScores, frameworkResults, useCases, useCaseScores,
         businessCases, riskAnalyses, simulationScenarios, blueprints,
         aiArtifacts, reviews, reports, auditLogs } from './index';

export const tenantsRelations = relations(tenants, ({ many }) => ({
  users: many(users),
  clients: many(clients),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  tenant: one(tenants, { fields: [clients.tenantId], references: [tenants.id] }),
  engagements: many(engagements),
}));

export const engagementsRelations = relations(engagements, ({ one, many }) => ({
  client: one(clients, { fields: [engagements.clientId], references: [clients.id] }),
  stakeholders: many(stakeholders),
  assessmentRuns: many(assessmentRuns),
  maturityScores: many(maturityScores),
  frameworkResults: many(frameworkResults),
  useCases: many(useCases),
  businessCases: many(businessCases),
  riskAnalyses: many(riskAnalyses),
  simulationScenarios: many(simulationScenarios),
  blueprints: many(blueprints),
  aiArtifacts: many(aiArtifacts),
  reports: many(reports),
}));

export const useCasesRelations = relations(useCases, ({ one, many }) => ({
  engagement: one(engagements, { fields: [useCases.engagementId], references: [engagements.id] }),
  score: many(useCaseScores),
  businessCases: many(businessCases),
}));

export const aiArtifactsRelations = relations(aiArtifacts, ({ one, many }) => ({
  engagement: one(engagements, { fields: [aiArtifacts.engagementId], references: [engagements.id] }),
  reviews: many(reviews),
}));
```
