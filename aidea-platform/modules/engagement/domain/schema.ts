import { z } from 'zod';

export const CreateClientSchema = z.object({
  name: z.string().min(2).max(200),
  industry: z.enum([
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
  ]),
  segment: z.string().max(100).optional(),
  companySize: z.enum(['STARTUP', 'SMB', 'MID_MARKET', 'ENTERPRISE', 'LARGE_ENTERPRISE']).optional(),
  region: z.string().max(100).optional(),
});

export const CreateEngagementSchema = z.object({
  clientId: z.string().min(1),
  name: z.string().min(2).max(300),
  engagementType: z.enum(['ASSESSMENT', 'ADVISORY', 'BLUEPRINT', 'FULL_ENGAGEMENT']).default('FULL_ENGAGEMENT'),
  scope: z.string().max(2000).optional(),
  objectives: z.array(z.string().max(500)).min(1).max(10),
  startDate: z.string().datetime().optional(),
  targetCompletionDate: z.string().datetime().optional(),
  leadConsultantId: z.string().min(1),
});

export const UpdateEngagementSchema = CreateEngagementSchema.partial().omit({ clientId: true });

export const CreateStakeholderSchema = z.object({
  name: z.string().min(2).max(200),
  email: z.string().email(),
  persona: z.enum([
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
  ]),
  function: z.string().max(100).optional(),
  seniority: z.enum(['C_SUITE', 'VP', 'DIRECTOR', 'MANAGER', 'INDIVIDUAL_CONTRIBUTOR']).optional(),
  assessmentRequired: z.boolean().default(true),
});

export const CreateStakeholdersBulkSchema = z.object({
  stakeholders: z.array(CreateStakeholderSchema).min(1).max(20),
});

export const TransitionEngagementSchema = z.object({
  toStatus: z.enum([
    'DRAFT',
    'ACTIVE',
    'ASSESSMENT_IN_PROGRESS',
    'ANALYSIS_IN_PROGRESS',
    'REVIEW_IN_PROGRESS',
    'APPROVED',
    'CLOSED',
    'ARCHIVED',
  ]),
});
