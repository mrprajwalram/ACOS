import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { runOrchestratorAgent } from '@/lib/agents/orchestrator/run';
import type { OrchestratorInput } from '@/lib/agents/orchestrator/schema';
import { assessmentRunService } from '@/modules/assessment/service/assessment-run-service';
import { blueprintRepository } from '@/modules/blueprint/repository/blueprint-repository';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { EngagementDetail, type ArtifactCardState } from '@/modules/engagement/ui/engagement-detail';
import { OrchestratorAdvisory } from '@/modules/engagement/ui/orchestrator-advisory';
import { ReadyToScoreBanner } from '@/modules/maturity-index/ui/ready-to-score-banner';
import { reportService } from '@/modules/reporting/service/report-service';
import { ExecutiveDashboard } from '@/modules/reporting/ui/executive-dashboard';

type PageProps = { params: Promise<{ id: string }> };

export default async function EngagementHubPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const [runs, dashboard, latestBlueprint] = await Promise.all([
    assessmentRunService.getAssessmentRunsForEngagement(id, ctx.tenantId),
    reportService.getDashboardData(id, ctx),
    blueprintRepository.getLatestBlueprintForEngagement(id, ctx.tenantId),
  ]);

  const hasScoredRun = runs.some((r) => r.status === 'SCORED');
  const hasSubmittedUnscoredRun = !hasScoredRun && runs.some((r) => r.status === 'SUBMITTED');
  const hasMaturityScore = Boolean(dashboard.maturityScore);
  const hasApprovedArtifact = dashboard.approvedArtifactCount > 0;
  const hasUseCases = dashboard.useCaseCount > 0;
  const hasScoredUseCases = dashboard.scoredUseCaseCount > 0;
  const hasApprovedBlueprint = latestBlueprint?.status === 'APPROVED';

  const cards: ArtifactCardState[] = [
    {
      key: 'stakeholders',
      title: 'Stakeholders',
      description: 'Manage the stakeholder map for this engagement',
      href: `/engagements/${id}/stakeholders`,
      enabled: true,
    },
    {
      key: 'assessments',
      title: 'Assessments',
      description: 'Launch and track maturity assessments',
      href: `/engagements/${id}/assessments`,
      enabled: true,
    },
    {
      key: 'maturity',
      title: 'Maturity Score',
      description: hasSubmittedUnscoredRun
        ? 'Assessment submitted — open to calculate the maturity score'
        : 'Product 4.0 maturity index and dimension breakdown',
      href: `/engagements/${id}/maturity`,
      enabled: hasScoredRun || hasSubmittedUnscoredRun,
      disabledReason: 'Complete and score an assessment run first',
      ...(hasSubmittedUnscoredRun ? { badge: 'Ready to score' } : {}),
    },
    {
      key: 'frameworks',
      title: 'Frameworks',
      description: '2x2 strategic framework placements',
      href: `/engagements/${id}/frameworks`,
      enabled: hasMaturityScore,
      disabledReason: 'Calculate a maturity score first',
    },
    {
      key: 'use-cases',
      title: 'Use Case Discovery',
      description: 'AI-generated use case portfolio for this engagement',
      href: `/engagements/${id}/use-cases`,
      enabled: hasMaturityScore,
      disabledReason: 'Calculate a maturity score first',
    },
    {
      key: 'hotspots',
      title: 'Hotspots & Whitespaces',
      description: 'Value leakage hotspots and growth whitespace map',
      href: `/engagements/${id}/hotspots`,
      enabled: hasUseCases,
      disabledReason: 'Discover use cases first',
    },
    {
      key: 'prioritization',
      title: 'Prioritization',
      description: 'Score and rank use cases into priority bands',
      href: `/engagements/${id}/prioritization`,
      enabled: hasUseCases,
      disabledReason: 'Discover use cases first',
    },
    {
      key: 'calculators',
      title: 'Calculators',
      description: 'Estimate investment, benefit, and payback for a use case',
      href: `/engagements/${id}/calculators`,
      enabled: hasScoredUseCases,
      disabledReason: 'Prioritize a use case first',
    },
    {
      key: 'risk',
      title: 'Risk of Inaction',
      description: 'Value-at-risk analysis if transformation is deferred',
      href: `/engagements/${id}/risk`,
      enabled: hasMaturityScore,
      disabledReason: 'Calculate a maturity score first',
    },
    {
      key: 'blueprint',
      title: 'Blueprint & Roadmap',
      description: 'Phased transformation roadmap and governance model',
      href: `/engagements/${id}/blueprint`,
      enabled: hasScoredUseCases,
      disabledReason: 'Prioritize a use case first',
    },
    {
      key: 'simulator',
      title: 'Simulator',
      description: 'Model maturity uplift scenarios from roadmap initiatives',
      href: `/engagements/${id}/simulator`,
      enabled: hasApprovedBlueprint,
      disabledReason: 'Generate and approve a blueprint first',
    },
    {
      key: 'reports',
      title: 'Reports',
      description: 'Assemble and export executive reports',
      href: `/engagements/${id}/reports`,
      enabled: hasApprovedArtifact,
      disabledReason: 'Approve at least one AI artifact first',
    },
  ];

  const currentPhase: OrchestratorInput['current_phase'] = !hasScoredRun
    ? 'assessment'
    : !hasMaturityScore
      ? 'diagnosis'
      : !hasUseCases
        ? 'discovery'
        : !hasScoredUseCases
          ? 'prioritization'
          : !hasApprovedBlueprint
            ? 'blueprint'
            : !hasApprovedArtifact
              ? 'review'
              : 'report';

  const availableArtifacts = [
    hasMaturityScore && 'maturity_score',
    dashboard.frameworkResults.length > 0 && 'framework_results',
    hasUseCases && 'use_case_portfolio',
    hasScoredUseCases && 'use_case_scores',
    dashboard.businessCaseCount > 0 && 'business_case',
    dashboard.riskAnalysisCount > 0 && 'risk_analysis',
    dashboard.blueprintCount > 0 && 'blueprint',
    dashboard.simulationScenarioCount > 0 && 'simulation',
  ].filter((a): a is string => Boolean(a));

  // Best-effort — a slow/failed Bedrock call must never break hub page load.
  let advisory = null;
  try {
    const { output } = await runOrchestratorAgent(
      {
        engagement_id: id,
        current_phase: currentPhase,
        user_action: 'viewed_engagement_hub',
        available_artifacts: availableArtifacts,
      },
      { engagementId: id, tenantId: ctx.tenantId },
    );
    advisory = output;
  } catch (err) {
    console.error('[EngagementHubPage] Orchestrator advisory failed:', err);
  }

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[{ label: 'Engagements', href: '/engagements' }, { label: engagement.name }]}
      />
      {advisory ? <OrchestratorAdvisory advisory={advisory} /> : null}
      {hasSubmittedUnscoredRun ? <ReadyToScoreBanner engagementId={id} /> : null}
      <Tabs defaultValue="modules">
        <TabsList>
          <TabsTrigger value="modules">Modules</TabsTrigger>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
        </TabsList>
        <TabsContent value="modules">
          <EngagementDetail
            engagement={engagement}
            client={{ name: engagement.client?.name ?? 'Unknown', industry: engagement.client?.industry ?? 'OTHER' }}
            cards={cards}
          />
        </TabsContent>
        <TabsContent value="dashboard">
          <ExecutiveDashboard data={dashboard} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
