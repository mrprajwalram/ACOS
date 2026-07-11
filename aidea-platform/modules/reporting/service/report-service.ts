import { and, count, eq, inArray } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { aiArtifacts, blueprints, businessCases, riskAnalyses, roadmapItems, simulationScenarios, reviews, useCases, useCaseScores } from '@/db/schema';
import type { AuthContext } from '@/lib/auth';
import { assertCan } from '@/lib/auth/permissions';
import { getDb } from '@/lib/db';
import { logAuditEvent } from '@/lib/utils/audit';
import { runReportAgent } from '@/lib/agents/report/run';
import { assertArtifactApproved } from '@/modules/expert-audit/service/approval-service';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
import { NotFoundError } from '@/modules/engagement/service/engagement-service';
import { frameworkRepository } from '@/modules/framework-library/repository/framework-repository';
import type { QuadrantPlacement } from '@/modules/framework-library/domain/types';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import type { MaturityScoreResult } from '@/modules/maturity-index/domain/types';
import { personaDivergenceFromRow } from '@/modules/maturity-index/service/scoring-service';

import type { DashboardData, GeneratedReport, ReportSection, ReportType } from '../domain/types';
import { reportRepository } from '../repository/report-repository';

export class ArtifactNotApprovedError extends Error {
  readonly code = 'FORBIDDEN';
  constructor(artifactId: string) {
    super(`ARTIFACT_NOT_APPROVED: ${artifactId}`);
    this.name = 'ArtifactNotApprovedError';
  }
}

function toGeneratedReport(row: {
  id: string;
  engagementId: string;
  reportType: ReportType;
  title: string;
  sectionsJson: ReportSection[];
  exportUrl: string | null;
  status: GeneratedReport['status'];
  version: string;
  generatedAt: Date;
}): GeneratedReport {
  return {
    id: row.id,
    engagementId: row.engagementId,
    reportType: row.reportType,
    title: row.title,
    sections: row.sectionsJson,
    // `exactOptionalPropertyTypes` forbids assigning `T | undefined` to an optional
    // `T` property — omit the key entirely rather than setting it to `undefined`.
    ...(row.exportUrl ? { exportUrl: row.exportUrl } : {}),
    status: row.status,
    version: row.version,
    generatedAt: row.generatedAt,
  };
}

export async function generateReport(
  engagementId: string,
  reportType: ReportType,
  artifactIds: string[],
  ctx: AuthContext,
): Promise<GeneratedReport> {
  assertCan(ctx.role, 'create', 'report');

  const engagement = await engagementRepository.getEngagement(engagementId, ctx.tenantId);
  if (!engagement) throw new NotFoundError('engagement', engagementId);

  const db = getDb();
  const artifacts = await db
    .select()
    .from(aiArtifacts)
    .where(and(eq(aiArtifacts.tenantId, ctx.tenantId), inArray(aiArtifacts.id, artifactIds)));

  if (artifacts.length !== artifactIds.length) {
    throw new NotFoundError('aiArtifact', artifactIds.join(','));
  }

  for (const artifactId of artifactIds) {
    try {
      await assertArtifactApproved(artifactId, ctx.tenantId);
    } catch {
      throw new ArtifactNotApprovedError(artifactId);
    }
  }

  const { output } = await runReportAgent(
    {
      report_type: reportType,
      approved_artifacts: artifacts.map((a) => ({
        artifact_type: a.artifactType,
        output_json: a.outputJson,
        narrative_markdown: a.narrativeMarkdown ?? undefined,
      })),
      engagement_context: {
        client_name: engagement.client?.name ?? 'Unknown Client',
        industry: engagement.client?.industry ?? 'Unknown',
        engagement_name: engagement.name,
      },
    },
    { engagementId, tenantId: ctx.tenantId },
  );

  const sections: ReportSection[] = [
    { id: nanoid(), title: 'Executive Summary', content: output.executive_summary, order: 0 },
    ...output.section_narratives.map((s, idx) => ({
      id: nanoid(),
      title: s.section,
      content: s.content,
      order: idx + 1,
    })),
  ];

  const saved = await reportRepository.saveReport({
    engagementId,
    tenantId: ctx.tenantId,
    reportType,
    title: `${engagement.name} — ${reportType} Report`,
    sectionsJson: sections,
    status: 'GENERATED',
  });

  await logAuditEvent({
    action: 'REPORT_GENERATED',
    entityType: 'report',
    entityId: saved.id,
    ctx,
    after: { reportType, artifactCount: artifactIds.length },
  });

  return toGeneratedReport(saved);
}

export async function getDashboardData(engagementId: string, ctx: AuthContext): Promise<DashboardData> {
  assertCan(ctx.role, 'read', 'engagement');

  const engagement = await engagementRepository.getEngagement(engagementId, ctx.tenantId);
  if (!engagement) throw new NotFoundError('engagement', engagementId);

  const db = getDb();

  const latestScoreRow = await maturityRepository.getLatestMaturityScore(engagementId, ctx.tenantId);
  const benchmarkComparisonFromRow = latestScoreRow?.benchmarkComparisonJson as
    | MaturityScoreResult['benchmarkComparison']
    | undefined;
  const maturityScore: MaturityScoreResult | undefined = latestScoreRow
    ? {
        overallScore: latestScoreRow.overallScore,
        maturityBand: latestScoreRow.maturityBand,
        dimensionScores: Object.entries(latestScoreRow.dimensionScoresJson).map(([dimensionId, normalizedScore]) => ({
          dimensionId,
          dimensionName: dimensionId,
          dimensionWeight: 0,
          rawScore: normalizedScore / 20,
          normalizedScore,
        })),
        personaScores: latestScoreRow.personaScoresJson,
        confidenceScore: latestScoreRow.confidenceScore,
        personaDivergence: personaDivergenceFromRow(latestScoreRow.dimensionScoresJson, latestScoreRow.personaScoresJson),
        ...(benchmarkComparisonFromRow ? { benchmarkComparison: benchmarkComparisonFromRow } : {}),
        calculationVersion: latestScoreRow.calculationVersion,
      }
    : undefined;

  const frameworkResultRows = await frameworkRepository.getFrameworkResultsForEngagement(engagementId, ctx.tenantId);
  const frameworkResults: QuadrantPlacement[] = frameworkResultRows.map((r) => ({
    frameworkId: r.frameworkId,
    frameworkName: r.frameworkId,
    xAxisName: '',
    yAxisName: '',
    xScore: r.xScore,
    yScore: r.yScore,
    quadrantName: r.quadrant,
    interpretation: r.interpretation,
    recommendedActions: [],
  }));

  const useCaseCountRows = await db
    .select({ value: count() })
    .from(useCases)
    .where(and(eq(useCases.engagementId, engagementId), eq(useCases.tenantId, ctx.tenantId)));
  const useCaseCount = useCaseCountRows[0]?.value ?? 0;

  const validatedUseCaseCountRows = await db
    .select({ value: count() })
    .from(useCases)
    .where(
      and(
        eq(useCases.engagementId, engagementId),
        eq(useCases.tenantId, ctx.tenantId),
        eq(useCases.status, 'VALIDATED'),
      ),
    );
  const validatedUseCaseCount = validatedUseCaseCountRows[0]?.value ?? 0;

  const scoredUseCaseCountRows = await db
    .select({ value: count() })
    .from(useCaseScores)
    .innerJoin(useCases, eq(useCaseScores.useCaseId, useCases.id))
    .where(and(eq(useCases.engagementId, engagementId), eq(useCaseScores.tenantId, ctx.tenantId)));
  const scoredUseCaseCount = scoredUseCaseCountRows[0]?.value ?? 0;

  const businessCaseCountRows = await db
    .select({ value: count() })
    .from(businessCases)
    .where(and(eq(businessCases.engagementId, engagementId), eq(businessCases.tenantId, ctx.tenantId)));
  const businessCaseCount = businessCaseCountRows[0]?.value ?? 0;

  const riskAnalysisCountRows = await db
    .select({ value: count() })
    .from(riskAnalyses)
    .where(and(eq(riskAnalyses.engagementId, engagementId), eq(riskAnalyses.tenantId, ctx.tenantId)));
  const riskAnalysisCount = riskAnalysisCountRows[0]?.value ?? 0;

  const blueprintCountRows = await db
    .select({ value: count() })
    .from(blueprints)
    .where(and(eq(blueprints.engagementId, engagementId), eq(blueprints.tenantId, ctx.tenantId)));
  const blueprintCount = blueprintCountRows[0]?.value ?? 0;

  const roadmapItemCountRows = await db
    .select({ value: count() })
    .from(roadmapItems)
    .where(and(eq(roadmapItems.engagementId, engagementId), eq(roadmapItems.tenantId, ctx.tenantId)));
  const roadmapItemCount = roadmapItemCountRows[0]?.value ?? 0;

  const simulationScenarioCountRows = await db
    .select({ value: count() })
    .from(simulationScenarios)
    .where(and(eq(simulationScenarios.engagementId, engagementId), eq(simulationScenarios.tenantId, ctx.tenantId)));
  const simulationScenarioCount = simulationScenarioCountRows[0]?.value ?? 0;

  const approvedArtifactCountRows = await db
    .select({ value: count() })
    .from(aiArtifacts)
    .where(
      and(
        eq(aiArtifacts.engagementId, engagementId),
        eq(aiArtifacts.tenantId, ctx.tenantId),
        eq(aiArtifacts.status, 'APPROVED'),
      ),
    );
  const approvedArtifactCount = approvedArtifactCountRows[0]?.value ?? 0;

  const pendingReviewCountRows = await db
    .select({ value: count() })
    .from(reviews)
    .where(
      and(
        eq(reviews.engagementId, engagementId),
        eq(reviews.tenantId, ctx.tenantId),
        inArray(reviews.status, ['PENDING', 'IN_REVIEW']),
      ),
    );
  const pendingReviewCount = pendingReviewCountRows[0]?.value ?? 0;

  const latestReportRow = await reportRepository.getLatestReportForEngagement(engagementId, ctx.tenantId);

  return {
    engagement,
    frameworkResults,
    useCaseCount,
    validatedUseCaseCount,
    scoredUseCaseCount,
    approvedArtifactCount,
    pendingReviewCount,
    businessCaseCount,
    riskAnalysisCount,
    blueprintCount,
    roadmapItemCount,
    simulationScenarioCount,
    ...(maturityScore ? { maturityScore } : {}),
    ...(latestReportRow ? { latestReport: toGeneratedReport(latestReportRow) } : {}),
  };
}

export async function getReport(reportId: string, tenantId: string): Promise<GeneratedReport | null> {
  const row = await reportRepository.getReportById(reportId, tenantId);
  return row ? toGeneratedReport(row) : null;
}

/**
 * Expert sign-off on the assembled report narrative itself — distinct from (and layered
 * on top of) `generateReport`'s per-artifact `assertArtifactApproved` gate. A report can
 * synthesize/paraphrase approved artifacts in ways that still warrant a final human check
 * before the document leaves the platform via export.
 */
export async function approveReport(reportId: string, ctx: AuthContext): Promise<GeneratedReport> {
  assertCan(ctx.role, 'approve', 'report');

  const existing = await reportRepository.getReportById(reportId, ctx.tenantId);
  if (!existing) throw new NotFoundError('report', reportId);

  const updated = await reportRepository.updateReportStatus(reportId, ctx.tenantId, 'APPROVED');

  await logAuditEvent({
    action: 'ARTIFACT_APPROVED',
    entityType: 'report',
    entityId: reportId,
    ctx,
    before: { status: existing.status },
    after: { status: 'APPROVED' },
  });

  return toGeneratedReport(updated!);
}

export const reportService = { generateReport, getDashboardData, getReport, approveReport };
