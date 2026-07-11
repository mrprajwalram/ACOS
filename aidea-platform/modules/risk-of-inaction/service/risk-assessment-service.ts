import { runRiskOfInactionAgent } from '@/lib/agents/risk-of-inaction/run';
import { isDemoMode } from '@/lib/auth/demo';
import { inngest } from '@/lib/workflow/inngest';
import { getAssessmentRun } from '@/modules/assessment/service/assessment-run-service';
import { engagementRepository } from '@/modules/engagement/repository/engagement-repository';
import { reviewTaskService } from '@/modules/expert-audit/service/review-task-service';
import { getDimensionsByTemplateId } from '@/modules/knowledge-repository/service/content-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';

import type { RiskOfInactionResult } from '../domain/types';
import { riskRepository } from '../repository/risk-repository';

function toResult(row: {
  id: string;
  riskSummary: string | null;
  valueAtRiskLow: number | null;
  valueAtRiskHigh: number | null;
  currency: string;
  riskScore: number | null;
  // The DB schema types `category` as a plain `string` (see `db/schema/risk.ts`'s
  // `RiskCategoryResult`); the agent's Zod output narrows it to the fixed 7-value enum,
  // so it's safe to assert the narrower `RiskCategory[]` shape here.
  riskCategoriesJson: unknown;
  partialTransformationRisksJson: string[];
  status: RiskOfInactionResult['status'];
  version: string;
  generatedAt: Date;
}): RiskOfInactionResult {
  return {
    id: row.id,
    riskSummary: row.riskSummary,
    valueAtRiskLow: row.valueAtRiskLow,
    valueAtRiskHigh: row.valueAtRiskHigh,
    currency: row.currency,
    riskScore: row.riskScore,
    riskCategories: row.riskCategoriesJson as RiskOfInactionResult['riskCategories'],
    partialTransformationRisks: row.partialTransformationRisksJson,
    status: row.status,
    version: row.version,
    generatedAt: row.generatedAt,
  };
}

export const riskAssessmentService = {
  /**
   * Thin trigger — the actual load-context → agent → save → review-gate pipeline lives
   * entirely in `workflows/generate-risk-view.ts`, which is already correct and
   * self-contained; duplicating that logic here would create a second source of truth.
   */
  async triggerRiskAnalysis(
    engagementId: string,
    tenantId: string,
    triggeredBy: string,
    timeHorizonYears?: number,
  ): Promise<{ workflowRunId: string | null }> {
    if (isDemoMode()) {
      const engagement = await engagementRepository.getEngagement(engagementId, tenantId);
      if (!engagement) throw new Error(`Engagement not found: ${engagementId}`);

      const maturityScoreRow = await maturityRepository.getLatestMaturityScore(engagementId, tenantId);
      if (!maturityScoreRow) throw new Error('MATURITY_SCORE_REQUIRED');

      const assessmentRun = await getAssessmentRun(maturityScoreRow.assessmentRunId, tenantId);
      const dimensions = await getDimensionsByTemplateId(assessmentRun.assessmentTemplateId);
      const topGaps = [...dimensions]
        .map((d) => ({ name: d.name, score: maturityScoreRow.dimensionScoresJson[d.id] ?? 0 }))
        .sort((a, b) => a.score - b.score)
        .slice(0, 3)
        .map((d) => d.name);

      const { artifactId, output } = await runRiskOfInactionAgent(
        {
          overall_maturity_score: maturityScoreRow.overallScore,
          maturity_band: maturityScoreRow.maturityBand,
          top_gaps: topGaps,
          business_context: {
            industry: engagement.client?.industry ?? 'OTHER',
            company_size: engagement.client?.companySize ?? 'MID_MARKET',
          },
          time_horizon_years: timeHorizonYears ?? 3,
        },
        { engagementId, tenantId },
      );

      await riskRepository.saveRiskAnalysis({
        engagementId,
        tenantId,
        riskSummary: output.risk_summary,
        valueAtRiskLow: output.value_at_risk.low,
        valueAtRiskHigh: output.value_at_risk.high,
        currency: output.value_at_risk.currency,
        riskCategoriesJson: output.risk_categories,
        partialTransformationRisksJson: output.partial_transformation_risks,
        status: 'GENERATED',
        version: '1',
      });

      await reviewTaskService.createReviewTask({
        engagementId,
        tenantId,
        artifactId,
        assignedTo: triggeredBy,
      });

      return { workflowRunId: null };
    }

    const { ids } = await inngest.send({
      name: 'aidea/risk-view.generate',
      data: { engagementId, tenantId, triggeredBy, timeHorizonYears },
    });
    return { workflowRunId: ids[0] ?? null };
  },

  async getRiskAnalysesForEngagement(engagementId: string, tenantId: string): Promise<RiskOfInactionResult[]> {
    const rows = await riskRepository.getRiskAnalysesForEngagement(engagementId, tenantId);
    return rows.map(toResult);
  },

  async getLatestRiskAnalysis(engagementId: string, tenantId: string): Promise<RiskOfInactionResult | null> {
    const row = await riskRepository.getLatestRiskAnalysis(engagementId, tenantId);
    return row ? toResult(row) : null;
  },
};
