import { z } from 'zod';

export const UpdateUserRoleSchema = z.object({
  userId: z.string().min(1),
  role: z.enum([
    'PLATFORM_ADMIN',
    'CONSULTANT',
    'REVIEWER',
    'ENGAGEMENT_MANAGER',
    'CLIENT_ADMIN',
    'CLIENT_STAKEHOLDER',
    'VIEWER',
  ]),
});

export const AuditLogFilterSchema = z.object({
  entityType: z.string().min(1).optional(),
  entityId: z.string().min(1).optional(),
  actorUserId: z.string().min(1).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  limit: z.number().int().min(1).max(200).default(50),
  offset: z.number().int().min(0).default(0),
}).superRefine((value, ctx) => {
  if (value.from && value.to && new Date(value.from) > new Date(value.to)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['to'],
      message: '"to" must be on or after "from"',
    });
  }
});
