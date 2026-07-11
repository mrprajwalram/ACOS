import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { can } from '@/lib/auth/permissions';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { assessmentRunService } from '@/modules/assessment/service/assessment-run-service';
import { getTemplatesByIndustry } from '@/modules/assessment/service/template-service';
import { getAssessmentTemplateById } from '@/modules/knowledge-repository/service/content-service';
import { AssessmentProgress, type AssessmentProgressRow } from '@/modules/assessment/ui/assessment-progress';
import { AssessmentRunCard } from '@/modules/assessment/ui/assessment-run-card';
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

  const runCards = await Promise.all(
    runs.map(async (run) => {
      const [template, completion] = await Promise.all([
        getAssessmentTemplateById(run.assessmentTemplateId),
        assessmentRunService.getCompletionStatus(run.id, ctx.tenantId),
      ]);
      return {
        id: run.id,
        templateName: template?.name ?? 'Assessment',
        status: run.status,
        submittedCount: completion.submittedCount,
        totalStakeholders: completion.totalStakeholders,
        launchedAt: run.launchedAt,
      };
    }),
  );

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

      {runCards.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {runCards.map((run) => (
            <AssessmentRunCard key={run.id} run={run} href={`/engagements/${id}/assessments/${run.id}`} />
          ))}
        </div>
      )}

      <AssessmentProgress rows={rows} />
    </div>
  );
}
