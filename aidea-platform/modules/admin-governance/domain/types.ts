export type {
  Action,
  ResourceType,
  UserRole,
} from '@/lib/auth/permissions';

export type AuditLogEntry = {
  id: string;
  tenantId: string;
  actorUserId: string;
  entityType: string;
  entityId: string;
  action: string;
  beforeJson?: Record<string, unknown>;
  afterJson?: Record<string, unknown>;
  ipAddress?: string;
  requestId?: string;
  createdAt: Date;
};

export type UserSummary = {
  id: string;
  clerkUserId: string;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: Date;
};
