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
