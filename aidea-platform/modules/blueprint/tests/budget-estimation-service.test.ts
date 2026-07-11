import { describe, expect, it } from 'vitest';

import { budgetEstimationService } from '@/modules/blueprint/service/budget-estimation-service';
import type { RoadmapItem } from '@/modules/blueprint/domain/types';

function makeItem(overrides: Partial<RoadmapItem>): RoadmapItem {
  return {
    id: 'item_1',
    engagementId: 'eng_1',
    tenantId: 'tenant_1',
    title: 'Initiative',
    description: null,
    horizon: 'ZERO_TO_90_DAYS',
    relatedUseCaseIdsJson: [],
    estimatedBudgetLow: 10000,
    estimatedBudgetHigh: 20000,
    currency: 'USD',
    expectedBenefitsJson: [],
    maturityImpactJson: null,
    dependenciesJson: [],
    recommendedEnablersJson: [],
    createdAt: new Date(),
    ...overrides,
  };
}

describe('budget-estimation-service', () => {
  it('aggregates budget across all roadmap items', () => {
    const items = [
      makeItem({ id: 'i1', horizon: 'ZERO_TO_90_DAYS', estimatedBudgetLow: 10000, estimatedBudgetHigh: 20000 }),
      makeItem({ id: 'i2', horizon: 'THREE_TO_SIX_MONTHS', estimatedBudgetLow: 50000, estimatedBudgetHigh: 100000 }),
    ];

    const budget = budgetEstimationService.aggregateBlueprintBudget(items);

    expect(budget.low).toBe(60000);
    expect(budget.high).toBeGreaterThanOrEqual(budget.low);
    expect(budget.high).toBe(120000);
  });

  it('groups budget by horizon in the breakdown', () => {
    const items = [
      makeItem({ id: 'i1', horizon: 'ZERO_TO_90_DAYS', estimatedBudgetLow: 10000, estimatedBudgetHigh: 20000 }),
      makeItem({ id: 'i2', horizon: 'ZERO_TO_90_DAYS', estimatedBudgetLow: 5000, estimatedBudgetHigh: 5000 }),
    ];

    const budget = budgetEstimationService.aggregateBlueprintBudget(items);

    expect(budget.breakdown).toEqual([{ phase: '0-90 days', low: 15000, high: 25000 }]);
  });

  it('defaults null budgets to 0 rather than throwing', () => {
    const items = [makeItem({ estimatedBudgetLow: null, estimatedBudgetHigh: null })];

    const budget = budgetEstimationService.aggregateBlueprintBudget(items);

    expect(budget.low).toBe(0);
    expect(budget.high).toBe(0);
  });

  it('returns zero budget for an empty item list', () => {
    const budget = budgetEstimationService.aggregateBlueprintBudget([]);

    expect(budget.low).toBe(0);
    expect(budget.high).toBe(0);
    expect(budget.currency).toBe('USD');
  });
});
