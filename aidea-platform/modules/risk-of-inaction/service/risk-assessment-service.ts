import { inngest } from '@/lib/workflow/inngest';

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
