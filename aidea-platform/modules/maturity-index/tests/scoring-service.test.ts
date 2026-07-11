import { describe, expect, it } from 'vitest';

import type { AssessmentDimension, AssessmentResponse } from '@/modules/assessment/domain/types';

import {
  assignMaturityBand,
  calculateMaturityScore,
  detectPersonaDivergence,
  personaDivergenceFromRow,
} from '@/modules/maturity-index/service/scoring-service';
import type { DimensionScoreResult } from '@/modules/maturity-index/domain/types';

function makeDimensions(): AssessmentDimension[] {
  return [
    {
      id: 'dim_a',
      name: 'Dimension A',
      description: null,
      weight: 0.5,
      displayOrder: 1,
      questions: [
        {
          id: 'q_a1',
          dimensionId: 'dim_a',
          persona: null,
          questionText: 'Q A1',
          questionType: 'LIKERT_1_5',
          options: null,
          weight: 1,
          guidanceText: null,
          evidenceRequired: false,
          displayOrder: 1,
        },
      ],
    },
    {
      id: 'dim_b',
      name: 'Dimension B',
      description: null,
      weight: 0.5,
      displayOrder: 2,
      questions: [
        {
          id: 'q_b1',
          dimensionId: 'dim_b',
          persona: null,
          questionText: 'Q B1',
          questionType: 'LIKERT_1_5',
          options: null,
          weight: 1,
          guidanceText: null,
          evidenceRequired: false,
          displayOrder: 1,
        },
      ],
    },
  ];
}

function makeResponse(overrides: Partial<AssessmentResponse>): AssessmentResponse {
  return {
    id: overrides.id ?? 'resp_1',
    assessmentRunId: 'run_1',
    stakeholderId: 'stk_1',
    questionId: 'q_a1',
    rawResponseJson: null,
    normalizedScore: null,
    comment: null,
    evidenceRefsJson: [],
    submittedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

const STAKEHOLDERS = [{ id: 'stk_1', persona: 'CTO' }];

describe('scoring-service — calculateMaturityScore', () => {
  it('produces an overall score of 80 (Product 4.0) when every response is a 4', async () => {
    const responses: AssessmentResponse[] = [
      makeResponse({ id: 'r1', questionId: 'q_a1', normalizedScore: '4' }),
      makeResponse({ id: 'r2', questionId: 'q_b1', normalizedScore: '4' }),
    ];

    const result = await calculateMaturityScore(
      'run_1',
      responses,
      makeDimensions(),
      STAKEHOLDERS,
      'SAAS',
      'ALL',
      false,
    );

    expect(result.overallScore).toBe(80);
    expect(result.maturityBand).toBe('Product 4.0');
  });

  it('produces an overall score of 20 (Product 1.0) when every response is a 1', async () => {
    const responses: AssessmentResponse[] = [
      makeResponse({ id: 'r1', questionId: 'q_a1', normalizedScore: '1' }),
      makeResponse({ id: 'r2', questionId: 'q_b1', normalizedScore: '1' }),
    ];

    const result = await calculateMaturityScore(
      'run_1',
      responses,
      makeDimensions(),
      STAKEHOLDERS,
      'SAAS',
      'ALL',
      false,
    );

    expect(result.overallScore).toBe(20);
    expect(result.maturityBand).toBe('Product 1.0');
  });

  it('is deterministic — identical inputs always produce an identical score', async () => {
    const responses: AssessmentResponse[] = [
      makeResponse({ id: 'r1', questionId: 'q_a1', normalizedScore: '3' }),
      makeResponse({ id: 'r2', questionId: 'q_b1', normalizedScore: '5' }),
    ];

    const r1 = await calculateMaturityScore('run_1', responses, makeDimensions(), STAKEHOLDERS, 'SAAS', 'ALL', false);
    const r2 = await calculateMaturityScore('run_1', responses, makeDimensions(), STAKEHOLDERS, 'SAAS', 'ALL', false);

    expect(r1.overallScore).toBe(r2.overallScore);
    expect(r1.maturityBand).toBe(r2.maturityBand);
    expect(r1.confidenceScore).toBe(r2.confidenceScore);
  });

  it('dimension weights in the seeded fixture sum to 1.0', () => {
    const totalWeight = makeDimensions().reduce((sum, d) => sum + d.weight, 0);
    expect(totalWeight).toBeCloseTo(1.0, 5);
  });

  it('flags HIGH divergence when two personas differ by 30+ points on a dimension', async () => {
    const stakeholders = [
      { id: 'stk_cto', persona: 'CTO' },
      { id: 'stk_cfo', persona: 'CFO' },
    ];
    const responses: AssessmentResponse[] = [
      makeResponse({ id: 'r1', stakeholderId: 'stk_cto', questionId: 'q_a1', normalizedScore: '5' }),
      makeResponse({ id: 'r2', stakeholderId: 'stk_cfo', questionId: 'q_a1', normalizedScore: '2' }),
      makeResponse({ id: 'r3', stakeholderId: 'stk_cto', questionId: 'q_b1', normalizedScore: '4' }),
      makeResponse({ id: 'r4', stakeholderId: 'stk_cfo', questionId: 'q_b1', normalizedScore: '4' }),
    ];

    const result = await calculateMaturityScore('run_1', responses, makeDimensions(), stakeholders, 'SAAS', 'ALL', false);

    const dimA = result.personaDivergence.find((d) => d.dimensionId === 'dim_a');
    expect(dimA?.divergenceLevel).toBe('HIGH');
  });

  it('returns confidence 0 when there are no submitted responses and no benchmark is available', async () => {
    // HEALTHCARE has no entry in the seeded benchmark pack, so the benchmark-availability
    // term of the confidence formula is also 0 — isolating completion/coverage/evidence.
    const result = await calculateMaturityScore(
      'run_1',
      [],
      makeDimensions(),
      STAKEHOLDERS,
      'HEALTHCARE',
      'ALL',
      false,
    );
    expect(result.confidenceScore).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Additional M.2.1 coverage — boundary bands, confidence-formula arithmetic,
// divergence, benchmark lookup, multi-persona coverage, and zero-weight
// dimensions. Fixtures (`makeDimensions`, `makeResponse`, `STAKEHOLDERS`)
// above are reused throughout.
// ---------------------------------------------------------------------------

/**
 * A 9-dimension, 1-question-per-dimension fixture (equal weight 1/9 each) used
 * for the "missing dimension responses" case, mirroring the spec table's
 * "3 of 9 dimensions have responses" scenario.
 */
function makeNineDimensions(): AssessmentDimension[] {
  return Array.from({ length: 9 }, (_, i) => ({
    id: `dim_${i + 1}`,
    name: `Dimension ${i + 1}`,
    description: null,
    weight: 1 / 9,
    displayOrder: i + 1,
    questions: [
      {
        id: `q_${i + 1}`,
        dimensionId: `dim_${i + 1}`,
        persona: null,
        questionText: `Q ${i + 1}`,
        questionType: 'LIKERT_1_5' as const,
        options: null,
        weight: 1,
        guidanceText: null,
        evidenceRequired: false,
        displayOrder: 1,
      },
    ],
  }));
}

describe('scoring-service — assignMaturityBand boundaries', () => {
  it('assigns Product 2.0 at score 26 (just above the Product 1.0 ceiling of 25)', () => {
    expect(assignMaturityBand(26)).toBe('Product 2.0');
  });

  it('assigns Product 3.0 at score 51 (just above the Product 2.0 ceiling of 50)', () => {
    expect(assignMaturityBand(51)).toBe('Product 3.0');
  });

  it('assigns Product 4.0 at score 76 (just above the Product 3.0 ceiling of 75)', () => {
    expect(assignMaturityBand(76)).toBe('Product 4.0');
  });
});

describe('scoring-service — partial completion and confidence arithmetic', () => {
  it('produces confidenceScore < 0.4 when only 3 of 9 dimensions have responses', async () => {
    const dimensions = makeNineDimensions();
    // Only the first 3 of 9 questions get a response (score 3 each).
    const responses: AssessmentResponse[] = [1, 2, 3].map((n) =>
      makeResponse({ id: `r${n}`, questionId: `q_${n}`, normalizedScore: '3' }),
    );

    const result = await calculateMaturityScore(
      'run_1',
      responses,
      dimensions,
      STAKEHOLDERS,
      'HEALTHCARE', // no benchmark entry — isolates completion/coverage/evidence terms
      'ALL',
      false,
    );

    // completionRate = 3/9 ≈ 0.3333, personaCoverageRate = 1 (the single stakeholder
    // submitted responses), evidenceRate = 0, validated = 0, benchmark = 0.
    // confidence = 0.30 × (3/9) + 0.25 × 1 = 0.35
    expect(result.confidenceScore).toBeCloseTo(0.35, 5);
    expect(result.confidenceScore).toBeLessThan(0.4);
    // Only 3 of 9 equally-weighted dimensions scored (normalizedScore 60 each,
    // remaining 6 default to 0) → overall = 60 × (3/9) = 20.
    expect(result.overallScore).toBe(20);
  });

  it('produces confidenceScore < 0.5 when evidenceRefsJson is empty everywhere and completion is partial', async () => {
    // Only 1 of the 2 fixture questions is answered (completionRate = 0.5), and every
    // response carries no evidence (evidenceRate = 0). No benchmark, not validated.
    // confidence = 0.30 × 0.5 + 0.25 × 1 + 0.20 × 0 = 0.40
    const responses: AssessmentResponse[] = [
      makeResponse({ id: 'r1', questionId: 'q_a1', normalizedScore: '4', evidenceRefsJson: [] }),
    ];

    const result = await calculateMaturityScore(
      'run_1',
      responses,
      makeDimensions(),
      STAKEHOLDERS,
      'HEALTHCARE', // no benchmark entry
      'ALL',
      false,
    );

    expect(result.confidenceScore).toBeCloseTo(0.4, 5);
    expect(result.confidenceScore).toBeLessThan(0.5);
  });

  it('produces confidenceScore > 0.75 with full completion, full persona coverage, evidence, validation, and a known benchmark', async () => {
    // completionRate = 1, personaCoverageRate = 1, evidenceRate = 1, validated = true,
    // and SAAS+ALL exists in the seeded benchmark pack → benchmarkAvailable = 1.
    // confidence = 0.30 + 0.25 + 0.20 + 0.15 + 0.10 = 1.0
    const responses: AssessmentResponse[] = [
      makeResponse({ id: 'r1', questionId: 'q_a1', normalizedScore: '4', evidenceRefsJson: ['evidence://doc-1'] }),
      makeResponse({ id: 'r2', questionId: 'q_b1', normalizedScore: '4', evidenceRefsJson: ['evidence://doc-2'] }),
    ];

    const result = await calculateMaturityScore(
      'run_1',
      responses,
      makeDimensions(),
      STAKEHOLDERS,
      'SAAS',
      'ALL',
      true,
    );

    expect(result.confidenceScore).toBeGreaterThan(0.75);
  });
});

describe('scoring-service — persona divergence levels', () => {
  it('flags LOW divergence when two personas score within 10 points of each other on a dimension', async () => {
    const stakeholders = [
      { id: 'stk_cto', persona: 'CTO' },
      { id: 'stk_cfo', persona: 'CFO' },
    ];
    const responses: AssessmentResponse[] = [
      makeResponse({ id: 'r1', stakeholderId: 'stk_cto', questionId: 'q_a1', normalizedScore: '4' }),
      makeResponse({ id: 'r2', stakeholderId: 'stk_cfo', questionId: 'q_a1', normalizedScore: '3.5' }),
      makeResponse({ id: 'r3', stakeholderId: 'stk_cto', questionId: 'q_b1', normalizedScore: '4' }),
      makeResponse({ id: 'r4', stakeholderId: 'stk_cfo', questionId: 'q_b1', normalizedScore: '4' }),
    ];

    const result = await calculateMaturityScore('run_1', responses, makeDimensions(), stakeholders, 'SAAS', 'ALL', false);

    const dimA = result.personaDivergence.find((d) => d.dimensionId === 'dim_a');
    // CTO normalizedScore = 80, CFO normalizedScore = 70 → spread = 10 (< 15 ⇒ LOW).
    expect(dimA?.divergenceLevel).toBe('LOW');
  });
});

describe('scoring-service — benchmark comparison lookup', () => {
  it('returns a defined benchmarkComparison with expected fields for a known industry+segment', async () => {
    const responses: AssessmentResponse[] = [
      makeResponse({ id: 'r1', questionId: 'q_a1', normalizedScore: '4' }),
      makeResponse({ id: 'r2', questionId: 'q_b1', normalizedScore: '4' }),
    ];

    const result = await calculateMaturityScore('run_1', responses, makeDimensions(), STAKEHOLDERS, 'SAAS', 'ALL', false);

    expect(result.benchmarkComparison).toBeDefined();
    expect(result.benchmarkComparison).toMatchObject({
      industry: 'SAAS',
      segment: 'ALL',
      medianScore: 52,
      p25Score: 38,
      p75Score: 67,
    });
    expect(typeof result.benchmarkComparison?.positionNarrative).toBe('string');
    expect(result.benchmarkComparison?.positionNarrative.length).toBeGreaterThan(0);
  });

  it('returns an undefined benchmarkComparison for an industry with no seeded benchmark data', async () => {
    // RETAIL has no entry in the seeded benchmark pack (only SAAS, ENTERPRISE_SOFTWARE,
    // PROFESSIONAL_SERVICES, PE_PORTFOLIO, GCC, and OTHER are seeded). Uses non-zero
    // responses so this is distinct from the existing "no responses" confidence-0 test.
    const responses: AssessmentResponse[] = [
      makeResponse({ id: 'r1', questionId: 'q_a1', normalizedScore: '3' }),
      makeResponse({ id: 'r2', questionId: 'q_b1', normalizedScore: '3' }),
    ];

    const result = await calculateMaturityScore('run_1', responses, makeDimensions(), STAKEHOLDERS, 'RETAIL', 'ALL', false);

    expect(result.benchmarkComparison).toBeUndefined();
  });
});

describe('scoring-service — multi-persona score coverage', () => {
  it('produces a personaScores entry per persona when 3 stakeholders (CTO, CFO, COO) respond', async () => {
    const stakeholders = [
      { id: 'stk_cto', persona: 'CTO' },
      { id: 'stk_cfo', persona: 'CFO' },
      { id: 'stk_coo', persona: 'COO' },
    ];
    const responses: AssessmentResponse[] = [
      makeResponse({ id: 'r1', stakeholderId: 'stk_cto', questionId: 'q_a1', normalizedScore: '4' }),
      makeResponse({ id: 'r2', stakeholderId: 'stk_cfo', questionId: 'q_a1', normalizedScore: '3' }),
      makeResponse({ id: 'r3', stakeholderId: 'stk_coo', questionId: 'q_a1', normalizedScore: '5' }),
      makeResponse({ id: 'r4', stakeholderId: 'stk_cto', questionId: 'q_b1', normalizedScore: '4' }),
      makeResponse({ id: 'r5', stakeholderId: 'stk_cfo', questionId: 'q_b1', normalizedScore: '3' }),
      makeResponse({ id: 'r6', stakeholderId: 'stk_coo', questionId: 'q_b1', normalizedScore: '5' }),
    ];

    const result = await calculateMaturityScore('run_1', responses, makeDimensions(), stakeholders, 'SAAS', 'ALL', false);

    expect(Object.keys(result.personaScores)).toHaveLength(3);
    expect(Object.keys(result.personaScores).sort()).toEqual(['CFO', 'COO', 'CTO']);
  });
});

describe('scoring-service — zero-weight dimensions', () => {
  it('does not change overallScore when a zero-weight dimension is added', async () => {
    const baseDimensions = makeDimensions();
    const baseResponses: AssessmentResponse[] = [
      makeResponse({ id: 'r1', questionId: 'q_a1', normalizedScore: '4' }),
      makeResponse({ id: 'r2', questionId: 'q_b1', normalizedScore: '4' }),
    ];

    const baseResult = await calculateMaturityScore(
      'run_1',
      baseResponses,
      baseDimensions,
      STAKEHOLDERS,
      'SAAS',
      'ALL',
      false,
    );

    const dimensionsWithZeroWeight: AssessmentDimension[] = [
      ...makeDimensions(),
      {
        id: 'dim_c',
        name: 'Dimension C (zero weight)',
        description: null,
        weight: 0,
        displayOrder: 3,
        questions: [
          {
            id: 'q_c1',
            dimensionId: 'dim_c',
            persona: null,
            questionText: 'Q C1',
            questionType: 'LIKERT_1_5',
            options: null,
            weight: 1,
            guidanceText: null,
            evidenceRequired: false,
            displayOrder: 1,
          },
        ],
      },
    ];
    const responsesWithZeroWeightDim: AssessmentResponse[] = [
      ...baseResponses,
      // Minimum possible score (1) on the zero-weight dimension — should have zero effect.
      makeResponse({ id: 'r3', questionId: 'q_c1', normalizedScore: '1' }),
    ];

    const resultWithZeroWeightDim = await calculateMaturityScore(
      'run_1',
      responsesWithZeroWeightDim,
      dimensionsWithZeroWeight,
      STAKEHOLDERS,
      'SAAS',
      'ALL',
      false,
    );

    expect(resultWithZeroWeightDim.overallScore).toBe(baseResult.overallScore);
  });
});

describe('scoring-service — assignMaturityBand exact boundary values', () => {
  it.each([
    [0, 'Product 1.0'],
    [25, 'Product 1.0'],
    [50, 'Product 2.0'],
    [75, 'Product 3.0'],
    [100, 'Product 4.0'],
  ])('assignMaturityBand(%d) === %s', (score, expected) => {
    expect(assignMaturityBand(score)).toBe(expected);
  });
});

describe('scoring-service — detectPersonaDivergence thresholds (unit)', () => {
  const dimensionScores: DimensionScoreResult[] = [
    { dimensionId: 'dim_x', dimensionName: 'Dimension X', dimensionWeight: 1, rawScore: 0, normalizedScore: 0 },
  ];

  it('returns MEDIUM at exactly a 15-point spread (the LOW/MEDIUM boundary)', () => {
    const personaScores = { CTO: { dim_x: 70 }, CFO: { dim_x: 55 } };
    const result = detectPersonaDivergence(dimensionScores, personaScores);
    expect(result[0]?.divergenceLevel).toBe('MEDIUM');
  });

  it('returns HIGH at exactly a 30-point spread (the MEDIUM/HIGH boundary)', () => {
    const personaScores = { CTO: { dim_x: 80 }, CFO: { dim_x: 50 } };
    const result = detectPersonaDivergence(dimensionScores, personaScores);
    expect(result[0]?.divergenceLevel).toBe('HIGH');
  });

  it('returns LOW when personas score identically (0-point spread)', () => {
    const personaScores = { CTO: { dim_x: 60 }, CFO: { dim_x: 60 } };
    const result = detectPersonaDivergence(dimensionScores, personaScores);
    expect(result[0]?.divergenceLevel).toBe('LOW');
  });

  it('returns an empty array when fewer than 2 personas are present', () => {
    const personaScores = { CTO: { dim_x: 60 } };
    const result = detectPersonaDivergence(dimensionScores, personaScores);
    expect(result).toEqual([]);
  });
});

describe('scoring-service — benchmark comparison across all seeded industries', () => {
  it.each([
    ['ENTERPRISE_SOFTWARE', 46, 32, 60],
    ['PROFESSIONAL_SERVICES', 40, 28, 54],
    ['PE_PORTFOLIO', 44, 30, 58],
    ['GCC', 50, 35, 64],
    ['OTHER', 38, 25, 52],
  ])('finds a benchmarkComparison for %s (median %d)', async (industry, median, p25, p75) => {
    const responses: AssessmentResponse[] = [
      makeResponse({ id: 'r1', questionId: 'q_a1', normalizedScore: '3' }),
      makeResponse({ id: 'r2', questionId: 'q_b1', normalizedScore: '3' }),
    ];

    const result = await calculateMaturityScore(
      'run_1',
      responses,
      makeDimensions(),
      STAKEHOLDERS,
      industry,
      'ALL',
      false,
    );

    expect(result.benchmarkComparison).toBeDefined();
    expect(result.benchmarkComparison).toMatchObject({
      industry,
      medianScore: median,
      p25Score: p25,
      p75Score: p75,
    });
  });

  it('overallScore is 0 when no dimensions are passed in (zero total weight)', async () => {
    const result = await calculateMaturityScore('run_1', [], [], STAKEHOLDERS, 'SAAS', 'ALL', false);

    expect(result.overallScore).toBe(0);
  });

  it('personaDivergenceFromRow recomputes divergence from persisted JSON columns', () => {
    const dimensionScoresJson = { dim_a: 80, dim_b: 40 };
    const personaScoresJson = {
      CTO: { dim_a: 90, dim_b: 45 },
      CFO: { dim_a: 40, dim_b: 35 },
    };

    const result = personaDivergenceFromRow(dimensionScoresJson, personaScoresJson);

    expect(result).toHaveLength(2);
    expect(result.find((d) => d.dimensionId === 'dim_a')?.divergenceLevel).toBe('HIGH');
    expect(result.find((d) => d.dimensionId === 'dim_b')?.divergenceLevel).toBe('LOW');
  });
});
