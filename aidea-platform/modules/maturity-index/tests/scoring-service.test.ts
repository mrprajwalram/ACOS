import { describe, expect, it } from 'vitest';

import type { AssessmentDimension, AssessmentResponse } from '@/modules/assessment/domain/types';

import { calculateMaturityScore } from '@/modules/maturity-index/service/scoring-service';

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
