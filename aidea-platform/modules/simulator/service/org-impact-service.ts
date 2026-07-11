import type { SimulationScenario } from '../domain/types';

export type OrgImpactSummary = {
  operatingModelChanges: string[];
  risksReduced: string[];
  expectedOutcomes: SimulationScenario['expectedOutcomesJson'];
  totalBudgetLow: number;
  totalBudgetHigh: number;
  currency: string;
};

/**
 * `operatingModelChanges`/`risksReduced`/`expectedOutcomes` come from the agent's output,
 * already persisted on the scenario row — this is a thin field-passthrough so the UI
 * doesn't reach into raw DB row shape directly.
 */
export function getOrgImpactSummary(
  scenario: SimulationScenario,
  totalBudgetLow: number,
  totalBudgetHigh: number,
  currency: string,
): OrgImpactSummary {
  return {
    operatingModelChanges: scenario.operatingModelChangesJson,
    risksReduced: scenario.risksReducedJson,
    expectedOutcomes: scenario.expectedOutcomesJson,
    totalBudgetLow,
    totalBudgetHigh,
    currency,
  };
}

export const orgImpactService = { getOrgImpactSummary };
