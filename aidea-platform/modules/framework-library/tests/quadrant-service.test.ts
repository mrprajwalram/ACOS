import { describe, expect, it } from 'vitest';

import type { FrameworkDefinition } from '@/modules/knowledge-repository/domain/types';

import { evaluateFrameworkSync, QuadrantGapError } from '@/modules/framework-library/service/quadrant-service';

const FRAMEWORK: FrameworkDefinition = {
  id: 'fw_test',
  name: 'AI Vulnerability Matrix',
  description: null,
  xAxisName: 'AI Exposure',
  yAxisName: 'Readiness',
  xAxisSourceMetric: 'dim_x',
  yAxisSourceMetric: 'dim_y',
  version: '1.0.0',
  quadrantRules: [
    { name: 'Build Foundations', xMin: 0, xMax: 50, yMin: 0, yMax: 50, interpretation: '', recommendedActions: [] },
    { name: 'Explore Cautiously', xMin: 51, xMax: 100, yMin: 0, yMax: 50, interpretation: '', recommendedActions: [] },
    { name: 'Invest Selectively', xMin: 0, xMax: 50, yMin: 51, yMax: 100, interpretation: '', recommendedActions: [] },
    { name: 'Leverage and Scale', xMin: 51, xMax: 100, yMin: 51, yMax: 100, interpretation: '', recommendedActions: [] },
  ],
};

// Deliberate gap: x in [51,100] paired with y in [0,50] is undefined for this fixture.
const GAPPED_FRAMEWORK: FrameworkDefinition = {
  ...FRAMEWORK,
  id: 'fw_gapped',
  quadrantRules: [
    { name: 'Build Foundations', xMin: 0, xMax: 50, yMin: 0, yMax: 50, interpretation: '', recommendedActions: [] },
    { name: 'Leverage and Scale', xMin: 51, xMax: 100, yMin: 51, yMax: 100, interpretation: '', recommendedActions: [] },
  ],
};

function scoreFixture(x: number, y: number) {
  return {
    dimensionScores: [
      { dimensionId: 'dim_x', dimensionName: 'X', dimensionWeight: 0.5, rawScore: x / 20, normalizedScore: x },
      { dimensionId: 'dim_y', dimensionName: 'Y', dimensionWeight: 0.5, rawScore: y / 20, normalizedScore: y },
    ],
  };
}

describe('quadrant-service — evaluateFrameworkSync boundary conditions', () => {
  it('x=0, y=0 resolves to the bottom-left quadrant', () => {
    const result = evaluateFrameworkSync(FRAMEWORK, scoreFixture(0, 0));
    expect(result.quadrantName).toBe('Build Foundations');
  });

  it('x=100, y=100 resolves to the top-right quadrant', () => {
    const result = evaluateFrameworkSync(FRAMEWORK, scoreFixture(100, 100));
    expect(result.quadrantName).toBe('Leverage and Scale');
  });

  it('x=50, y=50 (shared boundary) resolves to exactly one defined quadrant', () => {
    const result = evaluateFrameworkSync(FRAMEWORK, scoreFixture(50, 50));
    expect(result.quadrantName).toBe('Build Foundations');
  });

  it('throws QuadrantGapError when the score falls into a gap in the rule set', () => {
    expect(() => evaluateFrameworkSync(GAPPED_FRAMEWORK, scoreFixture(75, 10))).toThrow(QuadrantGapError);
  });

  it('defaults a missing dimension score to 50 rather than throwing', () => {
    const result = evaluateFrameworkSync(FRAMEWORK, {
      dimensionScores: [{ dimensionId: 'dim_x', dimensionName: 'X', dimensionWeight: 0.5, rawScore: 4, normalizedScore: 80 }],
    });
    // xScore=80 (Explore/Leverage band), yScore defaults to 50 → 'Invest Selectively' band boundary
    expect(result.yScore).toBe(50);
  });
});
