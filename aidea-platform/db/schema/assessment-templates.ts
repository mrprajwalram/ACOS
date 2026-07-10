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
    weight:           real('weight').notNull(),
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
    persona:          text('persona'),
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
