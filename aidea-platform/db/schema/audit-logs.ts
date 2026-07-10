import { pgTable, text, timestamp, json, index } from 'drizzle-orm/pg-core';

export const auditLogs = pgTable(
  'audit_logs',
  {
    id:          text('id').primaryKey(),
    tenantId:    text('tenant_id').notNull(),
    actorUserId: text('actor_user_id').notNull(),
    entityType:  text('entity_type').notNull(),
    entityId:    text('entity_id').notNull(),
    action:      text('action').notNull(),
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
