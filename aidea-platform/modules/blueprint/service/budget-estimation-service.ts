import { HORIZON_TO_PHASE } from '../domain/types';
import type { BlueprintBudget, Horizon, RoadmapItem } from '../domain/types';

/**
 * Aggregates roadmap item budget ranges into a blueprint-level budget view. Assumes a
 * single currency per engagement (no multi-currency conversion exists anywhere else in
 * the codebase either) — takes the first item's currency, defaulting to 'USD'.
 */
export function aggregateBlueprintBudget(items: RoadmapItem[]): BlueprintBudget {
  const currency = items[0]?.currency ?? 'USD';

  const byHorizon = new Map<Horizon, { low: number; high: number }>();
  let low = 0;
  let high = 0;

  for (const item of items) {
    const itemLow = item.estimatedBudgetLow ?? 0;
    const itemHigh = item.estimatedBudgetHigh ?? 0;
    low += itemLow;
    high += itemHigh;

    const existing = byHorizon.get(item.horizon) ?? { low: 0, high: 0 };
    byHorizon.set(item.horizon, { low: existing.low + itemLow, high: existing.high + itemHigh });
  }

  return {
    low,
    high,
    currency,
    breakdown: Array.from(byHorizon.entries()).map(([horizon, range]) => ({
      phase: HORIZON_TO_PHASE[horizon],
      low: range.low,
      high: range.high,
    })),
  };
}

export const budgetEstimationService = { aggregateBlueprintBudget };
