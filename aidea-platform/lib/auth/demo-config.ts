import type { UserRole } from './permissions';

export const DEMO_COOKIE = 'aidea_demo_role';

export const DEMO_PERSONAS: Array<{ role: UserRole; label: string; description: string }> = [
  {
    role: 'CONSULTANT',
    label: 'Consultant',
    description: 'Happiest Minds — creates engagements, runs assessments, discovers use cases',
  },
  {
    role: 'CLIENT_STAKEHOLDER',
    label: 'Client Stakeholder',
    description: 'NexusPay CTO — completes the persona-specific assessment',
  },
  {
    role: 'REVIEWER',
    label: 'Expert Auditor',
    description: 'Happiest Minds Senior Advisor — reviews & approves AI-generated artifacts',
  },
  {
    role: 'CLIENT_ADMIN',
    label: 'Client Executive',
    description: 'NexusPay CEO — views published report and executive dashboard',
  },
];
