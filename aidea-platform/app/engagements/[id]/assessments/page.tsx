import Link from 'next/link';
import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { can } from '@/lib/auth/permissions';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { assessmentRunService } from '@/modules/assessment/service/assessment-run-service';
import { getTemplatesByIndustry } from '@/modules/assessment/service/template-service';
import { AssessmentProgress, type AssessmentProgressRow } from '@/modules/assessment/ui/assessment-progress';
import { engagementService } from '@/modules/engagement/service/engagement-service';

import { LaunchAssessmentButton } from './launch-assessment-button';

type PageProps = { params: Promise<{ id: string }> };

export default async function AssessmentsPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const [stakeholders, runs, templates] = await Promise.all([
    engagementService.listStakeholders(id, ctx),
    assessmentRunService.getAssessmentRunsForEngagement(id, ctx.tenantId),
    getTemplatesByIndustry(engagement.client?.industry),
  ]);

  const rows: AssessmentProgressRow[] = stakeholders.map((s) => ({
    stakeholderId: s.id,
    name: s.name,
    persona: s.persona,
    status: s.status,
    lastActivity: null,
  }));

  const requiredStakeholderIds = stakeholders.filter((s) => s.assessmentRequired).map((s) => s.id);

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[
          { label: 'Engagements', href: '/engagements' },
          { label: engagement.name, href: `/engagements/${id}` },
          { label: 'Assessments' },
        ]}
      />
      <PageHeader title="Assessments" subtitle="Track completion and launch new assessment runs" />

      {can(ctx.role, 'create', 'assessmentRun') && (
        <LaunchAssessmentButton
          engagementId={id}
          templates={templates.map((t) => ({ id: t.id, name: t.name }))}
          stakeholderIds={requiredStakeholderIds}
        />
      )}

      {runs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {runs.map((run) => (
            <Link
              key={run.id}
              href={`/engagements/${id}/assessments/${run.id}`}
              className="rounded-md border px-3 py-1.5 text-sm hover:border-brand/50"
            >
              Run {run.id.slice(0, 8)} — {run.status}
            </Link>
          ))}
        </div>
      )}

      <AssessmentProgress rows={rows} />
    </div>
  );
}
