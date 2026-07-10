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
    userId:             text('user_id'),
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
