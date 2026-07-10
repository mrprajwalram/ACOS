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
  'STARTUP',
  'SMB',
  'MID_MARKET',
  'ENTERPRISE',
  'LARGE_ENTERPRISE',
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
