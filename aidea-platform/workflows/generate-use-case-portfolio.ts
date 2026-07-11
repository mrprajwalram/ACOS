import { runHotspotsWhitespacesAgent } from '@/lib/agents/hotspots-whitespaces/run';
import { runUseCaseDiscoveryAgent } from '@/lib/agents/use-case-discovery/run';
import { runWorkshopSynthesisAgent } from '@/lib/agents/workshop-synthesis/run';
import type { AuthContext } from '@/lib/auth';
import { logAuditEvent } from '@/lib/utils/audit';
import { emitWorkflowEvent } from '@/lib/workflow/events';
import { inngest } from '@/lib/workflow/inngest';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
import { reviewTaskService } from '@/modules/expert-audit/service/review-task-service';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';
import {
  getDimensionsByTemplateId,
  getUseCaseTemplatesByIndustryAndStage,
  getValueChainMap,
} from '@/modules/knowledge-repository/service/content-service';
import { getAssessmentRun } from '@/modules/assessment/service/assessment-run-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { workshopRepository } from '@/modules/workshop-input/repository/workshop-repository';

const WORKFLOW_NAME = 'generate-use-case-portfolio';

export const generateUseCasePortfolio = inngest.createFunction(
  { id: WORKFLOW_NAME, concurrency: { limit: 3 }, retries: 2 },
  { event: 'aidea/use-case-portfolio.generate' },
  async ({ event, step }) => {
    const {
      engagementId,
      tenantId,
      triggeredBy,
      focusStages,
      prioritizeGaps = true,
      useWorkshopNotes = true,
      maxUseCases = 15,
    } = event.data as {
      engagementId: string;
      tenantId: string;
      triggeredBy: string;
      focusStages?: string[];
      prioritizeGaps?: boolean;
      useWorkshopNotes?: boolean;
      maxUseCases?: number;
    };

    const context = await step.run('load-context', async () => {
      const engagement = await engagementRepository.getEngagement(engagementId, tenantId);
      if (!engagement) throw new Error(`NOT_FOUND: engagement ${engagementId}`);
      const industry = engagement.client?.industry ?? 'OTHER';

      const maturityScoreRow = await maturityRepository.getLatestMaturityScore(engagementId, tenantId);
      let maturityGaps: Array<{ dimensionId: string; dimensionName: string; score: number; significance: 'low' | 'medium' | 'high' }> = [];
      if (maturityScoreRow && prioritizeGaps) {
        const assessmentRun = await getAssessmentRun(maturityScoreRow.assessmentRunId, tenantId);
        const dimensions = await getDimensionsByTemplateId(assessmentRun.assessmentTemplateId);
        const scored = dimensions.map((dim) => {
          const score = maturityScoreRow.dimensionScoresJson[dim.id] ?? 0;
          const significance: 'low' | 'medium' | 'high' = score < 40 ? 'high' : score < 60 ? 'medium' : 'low';
          return { dimensionId: dim.id, dimensionName: dim.name, score, significance };
        });
        maturityGaps = scored.filter((s) => s.score < 70);
        if (maturityGaps.length === 0) {
          maturityGaps = [...scored].sort((a, b) => a.score - b.score).slice(0, 3);
        }
      }

      const workshopInputRows = useWorkshopNotes
        ? await workshopRepository.listWorkshopInputsForEngagement(engagementId, tenantId)
        : [];
      const workshopNotes = workshopInputRows
        .map((w) => w.content)
        .filter((c): c is string => Boolean(c))
        .join('\n\n');

      const existingPainPoints = useWorkshopNotes
        ? await workshopRepository.listPainPointsForEngagement(engagementId, tenantId)
        : [];

      const valueChainMap = await getValueChainMap(industry, industry);
      let valueChainStages = (valueChainMap?.stagesJson ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
      }));
      if (focusStages?.length) {
        valueChainStages = valueChainStages.filter((s) => focusStages.includes(s.id));
      }

      const useCaseTemplates = await getUseCaseTemplatesByIndustryAndStage(industry);
      const availableEnablers = Array.from(
        new Set(useCaseTemplates.flatMap((t) => t.recommendedEnablersJson ?? [])),
      );

      return {
        industry,
        objectives: engagement.objectivesJson,
        maturityGaps,
        workshopNotes,
        existingPainPoints: existingPainPoints.map((p) => ({
          title: p.title,
          severity: (p.severity ?? 'medium') as 'low' | 'medium' | 'high',
          businessFunction: p.businessFunction ?? undefined,
        })),
        valueChainStages,
        availableEnablers,
      };
    });

    const workshopArtifact = await step.run('synthesize-workshop', async () => {
      if (!context.workshopNotes || context.workshopNotes.length < 10) return null;
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'synthesize-workshop',
        message: 'Synthesizing workshop inputs...',
      });
      const result = await runWorkshopSynthesisAgent(
        {
          notes: context.workshopNotes,
          engagement_objectives: context.objectives,
        },
        { engagementId, tenantId },
      );
      await workshopRepository.savePainPoints(
        engagementId,
        tenantId,
        result.output.pain_points.map((p) => ({ title: p.title, severity: p.severity, evidenceRefs: p.evidence_refs })),
        'WORKSHOP_SYNTHESIS',
      );
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'synthesize-workshop',
        message: 'Workshop synthesis complete',
        data: { artifactType: 'WORKSHOP_SYNTHESIS', artifactId: result.artifactId },
      });
      return result;
    });

    const painPointsForDiscovery = [
      ...context.existingPainPoints,
      ...(workshopArtifact?.output.pain_points.map((p) => ({
        title: p.title,
        severity: p.severity,
        businessFunction: undefined,
      })) ?? []),
    ];

    const useCaseArtifact = await step.run('discover-use-cases', async () => {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'discover-use-cases',
        message: 'Discovering use cases...',
      });
      const result = await runUseCaseDiscoveryAgent(
        {
          industry: context.industry,
          value_chain_stages: context.valueChainStages,
          maturity_gaps: context.maturityGaps.map((g) => ({
            dimension_id: g.dimensionId,
            dimension_name: g.dimensionName,
            score: g.score,
            significance: g.significance,
          })),
          pain_points: painPointsForDiscovery.map((p) => ({
            title: p.title,
            severity: p.severity as 'low' | 'medium' | 'high',
            ...(p.businessFunction ? { business_function: p.businessFunction } : {}),
          })),
          business_objectives: context.objectives,
          available_enablers: context.availableEnablers,
        },
        { engagementId, tenantId },
      );
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'discover-use-cases',
        message: `Discovered ${result.output.use_cases.length} use cases`,
        data: { artifactType: 'USE_CASE_PORTFOLIO', artifactId: result.artifactId },
      });
      return result;
    });

    await step.run('identify-hotspots', async () => {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_started',
        workflowName: WORKFLOW_NAME,
        step: 'identify-hotspots',
        message: 'Identifying hotspots and whitespaces...',
      });
      const result = await runHotspotsWhitespacesAgent(
        {
          use_cases: useCaseArtifact.output.use_cases.map((uc, idx) => ({
            id: String(idx),
            value_chain_stage: uc.value_chain_stage,
            value_driver: uc.value_driver,
            complexity: uc.complexity,
          })),
          pain_points: painPointsForDiscovery.map((p) => ({
            business_function: p.businessFunction ?? 'General',
            severity: p.severity,
          })),
          maturity_scores: Object.fromEntries(context.maturityGaps.map((g) => [g.dimensionId, g.score])),
          industry: context.industry,
        },
        { engagementId, tenantId },
      );
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_step_completed',
        workflowName: WORKFLOW_NAME,
        step: 'identify-hotspots',
        message: 'Hotspots identified',
        data: { artifactType: 'HOTSPOTS_WHITESPACES', artifactId: result.artifactId },
      });
      return result;
    });

    const useCaseIds = await step.run('save-use-cases', async () => {
      const saved = await useCaseRepository.saveUseCases(
        engagementId,
        tenantId,
        useCaseArtifact.output.use_cases.slice(0, maxUseCases),
      );
      const systemCtx: AuthContext = { userId: triggeredBy, tenantId, role: 'CONSULTANT', clerkUserId: '', orgId: '' };
      await logAuditEvent({
        action: 'USE_CASE_CREATED',
        entityType: 'engagement',
        entityId: engagementId,
        ctx: systemCtx,
        after: { count: saved.length },
      });
      return saved.map((u) => u.id);
    });

    const reviewTaskId = await step.run('create-review-task', async () => {
      const task = await reviewTaskService.createReviewTask({
        engagementId,
        tenantId,
        artifactId: useCaseArtifact.artifactId,
        assignedTo: triggeredBy,
      });
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_waiting_review',
        workflowName: WORKFLOW_NAME,
        step: 'create-review-task',
        message: 'Waiting for expert approval',
        data: { artifactId: useCaseArtifact.artifactId, reviewTaskId: task.id },
      });
      return task.id;
    });

    const approvalEvent = await step.waitForEvent('wait-for-portfolio-approval', {
      event: 'aidea/artifact.approved',
      match: 'data.artifactId',
      timeout: '7d',
    });

    if (!approvalEvent) {
      await emitWorkflowEvent(engagementId, {
        type: 'workflow_failed',
        workflowName: WORKFLOW_NAME,
        message: 'Portfolio review timed out',
        data: { errorCode: 'APPROVAL_TIMEOUT' },
      });
      return { status: 'approval_timeout' };
    }

    await emitWorkflowEvent(engagementId, {
      type: 'workflow_completed',
      workflowName: WORKFLOW_NAME,
      message: 'Use case portfolio ready',
      data: { resultId: useCaseArtifact.artifactId },
    });
    return { status: 'complete', useCaseIds, reviewTaskId };
  },
);
