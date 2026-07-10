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
