import { describe, expect, it } from 'vitest';

import { orgImpactService } from '@/modules/simulator/service/org-impact-service';
import type { SimulationScenario } from '@/modules/simulator/domain/types';

const scenario: SimulationScenario = {
  id: 'scenario_1',
  engagementId: 'eng_1',
  tenantId: 'tenant_1',
  name: 'Scenario 1',
  selectedInitiativesJson: ['i1'],
  maturityScoreBefore: 50,
  maturityScoreAfter: 60,
  expectedOutcomesJson: [{ metric: 'Time to resolution', direction: 'decrease', estimatedRange: '10-20%' }],
  operatingModelChangesJson: ['Establish a central AI ops pod'],
  risksReducedJson: ['Manual error risk'],
  costBenefitSummaryJson: null,
  createdBy: 'user_1',
  createdAt: new Date(),
};

describe('org-impact-service', () => {
  it('passes through the scenario fields into the summary shape', () => {
    const summary = orgImpactService.getOrgImpactSummary(scenario, 10000, 20000, 'USD');

    expect(summary.operatingModelChanges).toEqual(['Establish a central AI ops pod']);
    expect(summary.risksReduced).toEqual(['Manual error risk']);
    expect(summary.expectedOutcomes).toEqual(scenario.expectedOutcomesJson);
    expect(summary.totalBudgetLow).toBe(10000);
    expect(summary.totalBudgetHigh).toBe(20000);
    expect(summary.currency).toBe('USD');
  });
});
