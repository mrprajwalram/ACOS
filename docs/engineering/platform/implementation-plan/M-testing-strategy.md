# Section M — Testing Strategy

**Test layers:** Unit (Vitest) → Integration (Vitest) → E2E (Playwright) → Agent Evals (Vitest + golden files)  
**Coverage target:** 80% line coverage on all service files in `modules/*/service/` and `lib/`

---

## M.1 Testing Stack Setup

### `tests/setup.ts` — Vitest Global Setup

```typescript
import { vi, beforeAll, afterAll, afterEach } from 'vitest';
import { mockDeep, mockReset } from 'vitest-mock-extended';

// Mock Drizzle DB globally — use in-memory sqlite-compatible mocks
vi.mock('@/lib/db', () => ({
  getDb: vi.fn(() => mockDb),
}));

// Mock AI generation globally
vi.mock('@/lib/ai', () => ({
  generateStructuredOutput: vi.fn(),
}));

// Mock Inngest
vi.mock('@/lib/workflow/inngest', () => ({
  inngest: { send: vi.fn(), createFunction: vi.fn() },
}));

// Mock Clerk auth
vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn(() => ({ userId: 'clerk_test_user', orgId: 'test_org_001', orgRole: 'org:consultant' })),
  currentUser: vi.fn(),
}));

// Mock audit log (don't want real DB writes in unit tests)
vi.mock('@/lib/utils/audit', () => ({
  logAuditEvent: vi.fn().mockResolvedValue(undefined),
}));

export function mockAuthContext(role = 'CONSULTANT') {
  return {
    userId: 'user_test_001',
    clerkUserId: 'clerk_test_user',
    tenantId: 'tenant_test_001',
    role,
    orgId: 'test_org_001',
  };
}
```

---

## M.2 Unit Test Specifications

### M.2.1 `modules/maturity-index/tests/scoring-service.test.ts`

**Critical — this service is the core IP of the product. Test every path.**

Test cases (30+ total):

| Test | Input | Expected |
|------|-------|----------|
| All responses = 5 | 9 dimensions, all max | overallScore = 100, band = Product 4.0 |
| All responses = 1 | 9 dimensions, all min | overallScore = 20, band = Product 1.0 |
| Dimension weights sum to 1.0 | Seeded dimensions | sum ≈ 1.0 |
| Deterministic | Same inputs × 2 | Identical results both times |
| Product 2.0 boundary | Score = 26 | band = Product 2.0 |
| Product 3.0 boundary | Score = 51 | band = Product 3.0 |
| Product 4.0 boundary | Score = 76 | band = Product 4.0 |
| Missing dimension responses | 3 of 9 dimensions have responses | Partial score, confidence < 0.4 |
| HIGH divergence detection | CTO = 90, CFO = 40 on same dimension | divergenceLevel = HIGH |
| LOW divergence detection | All personas within 10 points | divergenceLevel = LOW |
| Confidence score with no evidence | evidenceRefs all empty | confidence < 0.5 |
| Confidence score full evidence | All responses with evidence | confidence > 0.75 |
| Benchmark comparison | Industry + segment match in seed | benchmarkComparison defined |
| Benchmark not found | Unknown industry | benchmarkComparison = undefined |
| Persona scores per dimension | 3 personas | personaScores has 3 entries |
| Zero weight dimension | weight = 0 | Does not affect overall score |

### M.2.2 `modules/admin-governance/tests/permission-service.test.ts`

Complete RBAC matrix verification — 7 roles × 24 resources × key actions = 168+ test assertions.

Pattern:
```typescript
const matrix: [UserRole, Action, ResourceType, boolean][] = [
  ['PLATFORM_ADMIN',     'manage', 'tenant',      true],
  ['CONSULTANT',         'create', 'engagement',  true],
  ['CONSULTANT',         'delete', 'engagement',  false],
  ['REVIEWER',           'approve','aiArtifact',  true],
  ['CLIENT_STAKEHOLDER', 'create', 'engagement',  false],
  // ... all combinations
];

test.each(matrix)('%s can %s %s → %s', (role, action, resource, expected) => {
  expect(can(role, action, resource)).toBe(expected);
});
```

### M.2.3 `modules/prioritization/tests/prioritization-service.test.ts`

| Test | Focus |
|------|-------|
| Scoring weights sum to 1.0 | `DEFAULT_SCORING_WEIGHTS` integrity |
| Quick Win criteria met | High value + low complexity + data ready → QUICK_WIN |
| DEFER for low score | Low value + high risk → DEFER |
| Boundary: STRATEGIC_BET | High value + moderate complexity → STRATEGIC_BET |
| Complexity correctly inverted | Higher complexity = lower score contribution |
| Risk correctly inverted | Higher risk = lower score contribution |
| Custom weights respected | Override default weights → different score |

### M.2.4 `modules/calculator/tests/calculator-service.test.ts`

| Test | Focus |
|------|-------|
| ROI calculation — known inputs | Verify formula arithmetic |
| Missing required input → error | `VALIDATION_FAILED` thrown |
| Safe evaluator rejects `eval()` | Security: no code injection |
| Safe evaluator rejects `process.exit` | Security: no system access |
| Multi-step formula: step 2 uses step 1 | Formula chaining |
| Currency preserved in output | USD vs INR |
| Confidence level default 0.7 | As per spec |

### M.2.5 `modules/simulator/tests/simulation-service.test.ts`

| Test | Focus |
|------|-------|
| Uplift accumulation | Multiple initiatives on same dimension |
| Score clamped at 100 | No overflow |
| Score never decreases | Uplifts are positive or zero |
| AI agent doesn't change calculated scores | Narrative agent is additive only |
| Multiple scenarios per engagement | Isolation |
| No maturity score → error | Prerequisite check |

### M.2.6 Tenant Isolation Unit Tests (`lib/auth/tests/tenant.test.ts`)

```typescript
describe('tenant isolation', () => {
  it('tenantScope generates correct WHERE clause', () => {
    const scope = tenantScope({ tenantId: 'abc' } as AuthContext, engagements.tenantId);
    // Verifies the SQL condition targets the correct column and value
    expect(scope.sql).toContain('abc');
  });

  it('assertTenantOwnership throws when tenantIds differ', () => {
    expect(() => assertTenantOwnership('tenant_b', { tenantId: 'tenant_a' } as AuthContext, 'engagement', 'eng_001')).toThrow('TENANT_ACCESS_DENIED');
  });

  it('assertTenantOwnership passes when tenantIds match', () => {
    expect(() => assertTenantOwnership('tenant_a', { tenantId: 'tenant_a' } as AuthContext, 'engagement', 'eng_001')).not.toThrow();
  });
});
```

---

## M.3 Integration Tests

Integration tests use a real Neon database (test branch) — not mocked.

### `tests/integration/assessment-to-score.test.ts`

```typescript
describe('integration: assessment → maturity score', () => {
  let engagementId: string;
  let runId: string;

  beforeAll(async () => {
    // Create test engagement
    engagementId = await createTestEngagement();
    // Launch assessment run
    runId = await launchTestAssessmentRun(engagementId);
  });

  it('submitting all responses creates a completed run', async () => {
    await submitAllTestResponses(runId);
    const run = await getAssessmentRun(runId);
    expect(run.status).toBe('SUBMITTED');
  });

  it('calculateMaturityScore produces valid score', async () => {
    const score = await scoringService.calculateAndSave(runId, engagementId, TEST_TENANT_ID);
    expect(score.overallScore).toBeGreaterThan(0);
    expect(score.overallScore).toBeLessThanOrEqual(100);
    expect(score.maturityBand).toMatch(/Product [1-4]\.0/);
    expect(score.confidenceScore).toBeGreaterThan(0);
  });

  it('maturity score written to DB with correct tenant isolation', async () => {
    const scores = await db.select().from(maturityScores)
      .where(eq(maturityScores.engagementId, engagementId));
    expect(scores).toHaveLength(1);
    expect(scores[0]!.tenantId).toBe(TEST_TENANT_ID);
  });

  afterAll(async () => {
    await cleanupTestData(engagementId);
  });
});
```

### `tests/integration/score-to-report.test.ts`

Tests the full chain: maturity score → AI interpretation artifact → expert approval → report generation → HTML export. Uses a mock AI response (recorded golden file) to avoid real API calls.

### `tests/integration/use-case-to-blueprint.test.ts`

Tests: engagement → use case generation → scoring → prioritization → blueprint generation → roadmap items in DB.

---

## M.4 E2E Tests (Playwright)

All E2E tests correspond to the 7 core user journeys. Each test uses a pre-seeded demo tenant.

### `tests/e2e/journey-1-create-engagement.spec.ts`

```typescript
test('Consultant creates new engagement', async ({ page }) => {
  await page.goto('/engagements/new');
  // Step 1: Select/create client
  await page.fill('[name=clientName]', 'Acme Corp');
  await page.click('[data-testid=create-client]');
  // Step 2: Engagement details
  await page.fill('[name=engagementName]', 'AI Transformation 2026');
  await page.click('[value=FULL_ENGAGEMENT]');
  // Step 3: Add stakeholders
  await page.click('[data-testid=add-stakeholder]');
  await page.fill('[name=stakeholderName]', 'John CTO');
  await page.selectOption('[name=persona]', 'CTO');
  await page.fill('[name=stakeholderEmail]', 'cto@acme.com');
  // Submit
  await page.click('[data-testid=finish-wizard]');
  await expect(page).toHaveURL(/\/engagements\/[a-z0-9-]+$/);
  await expect(page.locator('[data-testid=engagement-status]')).toContainText('DRAFT');
});
```

### `tests/e2e/journey-2-complete-assessment.spec.ts`

```typescript
test('Stakeholder completes assessment', async ({ page }) => {
  // Log in as CLIENT_STAKEHOLDER (Playwright has separate auth context)
  await signInAs(page, TEST_STAKEHOLDER_CLERK_USER);
  const runUrl = `/engagements/${TEST_ENGAGEMENT_ID}/assessments/${TEST_RUN_ID}`;
  await page.goto(runUrl);
  // Answer first 5 questions
  for (let i = 0; i < 5; i++) {
    await page.click('[data-testid=likert-4]');  // score 4
    if (i < 4) await page.click('[data-testid=next-question]');
  }
  await page.click('[data-testid=save-draft]');
  await expect(page.locator('[data-testid=draft-saved]')).toBeVisible();
});
```

### `tests/e2e/journey-3-generate-maturity-score.spec.ts`

```typescript
test('Consultant triggers maturity calculation and sees score', async ({ page }) => {
  await signInAs(page, TEST_CONSULTANT_CLERK_USER);
  await page.goto(`/engagements/${TEST_ENGAGEMENT_ID}/maturity`);
  // If no score yet, button appears
  await page.click('[data-testid=calculate-maturity-btn]');
  // Workflow progress shown
  await expect(page.locator('[data-testid=workflow-step]')).toBeVisible();
  // Wait for score (mocked workflow returns in < 5s in test mode)
  await expect(page.locator('[data-testid=maturity-score]')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('[data-testid=maturity-band]')).toContainText(/Product [1-4]\.0/);
});
```

### `tests/e2e/journey-4-expert-review.spec.ts`

```typescript
test('Reviewer approves AI-generated interpretation', async ({ page }) => {
  await signInAs(page, TEST_REVIEWER_CLERK_USER);
  await page.goto('/reviews');
  await expect(page.locator('[data-testid=review-inbox-row]').first()).toBeVisible();
  await page.click('[data-testid=review-inbox-row]:first-child [data-testid=review-btn]');
  // View artifact
  await expect(page.locator('[data-testid=artifact-content]')).toBeVisible();
  // Approve
  await page.fill('[data-testid=review-comment]', 'Looks good. Approved.');
  await page.click('[data-testid=approve-btn]');
  await expect(page.locator('[data-testid=review-status]')).toContainText('APPROVED');
});
```

### `tests/e2e/journey-5-executive-report.spec.ts`

```typescript
test('Consultant generates and exports report', async ({ page }) => {
  await signInAs(page, TEST_CONSULTANT_CLERK_USER);
  await page.goto(`/engagements/${TEST_ENGAGEMENT_ID}/reports`);
  await page.click('[data-testid=generate-report-btn]');
  await page.click('[value=EXECUTIVE]');
  await page.click('[data-testid=confirm-generate]');
  await expect(page.locator('[data-testid=report-preview]')).toBeVisible({ timeout: 15000 });
  await page.click('[data-testid=export-html-btn]');
  // Download happens (Playwright intercepts)
  const download = await page.waitForEvent('download');
  expect(download.suggestedFilename()).toMatch(/\.html$/);
});
```

### `tests/e2e/journey-6-opportunity-discovery.spec.ts`

Tests: navigate to use cases tab → trigger discovery → verify use case list populates → validate a use case.

### `tests/e2e/journey-7-prioritize-and-blueprint.spec.ts`

Tests: score use cases → view priority matrix → generate blueprint → view roadmap timeline.

---

## M.5 Agent Evals

Agent evals are Vitest tests that run against real AI API calls in CI (gated behind `CI_RUN_EVALS=true`). They use golden output files for regression testing.

### `evals/run-evals.ts`

```typescript
import { describe, it, expect } from 'vitest';
import { runMaturityInterpretationAgent } from '@/lib/agents/maturity-interpretation/run';
import { MaturityInterpretationOutputSchema } from '@/lib/agents/maturity-interpretation/schema';
import goldenCases from './cases.jsonl';  // parsed JSONL

describe.skipIf(!process.env.CI_RUN_EVALS)('agent evals', () => {
  for (const testCase of goldenCases) {
    it(`${testCase.agent} — ${testCase.name}`, async () => {
      const result = await runAgent(testCase.agent, testCase.input, testCase.ctx);
      // 1. Schema compliance
      expect(() => testCase.outputSchema.parse(result.output)).not.toThrow();
      // 2. Critical fields present
      for (const field of testCase.requiredFields ?? []) {
        expect(result.output[field]).toBeDefined();
      }
      // 3. Confidence score in range
      if (testCase.expectedMinConfidence) {
        expect(result.output.confidence_score).toBeGreaterThanOrEqual(testCase.expectedMinConfidence);
      }
      // 4. No hallucinations: check that required strings from input appear in output
      for (const mustContain of testCase.outputMustContain ?? []) {
        expect(JSON.stringify(result.output)).toContain(mustContain);
      }
      // 5. No forbidden strings in output
      for (const mustNotContain of testCase.outputMustNotContain ?? []) {
        expect(JSON.stringify(result.output)).not.toContain(mustNotContain);
      }
    });
  }
});
```

### `evals/cases.jsonl` (representative)

```jsonl
{"agent": "maturity-interpretation", "name": "happy_path_saas_p30", "input": {"overall_score": 58, "maturity_band": "Product 3.0", "dimension_scores": {"dim_ai_adoption": 62, "dim_eng_productivity": 71, "dim_intelligent_ops": 55, "dim_platformization": 48, "dim_commercial_model": 51, "dim_business_resilience": 60, "dim_data_knowledge": 49, "dim_security_governance": 65, "dim_operating_model": 58}, "persona_divergence": [], "evidence_refs": ["resp_001", "resp_002"], "engagement_context": "SaaS ISV targeting enterprise"}, "ctx": {"engagementId": "eval_eng_001", "tenantId": "eval_tenant_001"}, "requiredFields": ["executive_summary", "top_strengths", "top_gaps", "confidence_score"], "expectedMinConfidence": 0.5, "outputMustContain": ["Product 3.0"], "outputMustNotContain": ["competitor", "client confidential"]}
{"agent": "maturity-interpretation", "name": "sparse_evidence_low_confidence", "input": {"overall_score": 35, "maturity_band": "Product 2.0", "dimension_scores": {"dim_ai_adoption": 30, "dim_eng_productivity": 38, "dim_intelligent_ops": 33, "dim_platformization": 35, "dim_commercial_model": 40, "dim_business_resilience": 35, "dim_data_knowledge": 32, "dim_security_governance": 36, "dim_operating_model": 38}, "persona_divergence": [], "evidence_refs": [], "engagement_context": ""}, "ctx": {"engagementId": "eval_eng_002", "tenantId": "eval_tenant_001"}, "requiredFields": ["executive_summary", "confidence_score"], "expectedMaxConfidence": 0.6}
{"agent": "use-case-discovery", "name": "saas_value_chain_5_usecases", "input": {"industry": "SAAS", "value_chain_stages": [{"id": "vcm_dev", "name": "Product Development", "description": "R&D and engineering"}, {"id": "vcm_sales", "name": "Sales", "description": "Sales process"}, {"id": "vcm_cs", "name": "Customer Success", "description": "CS and onboarding"}], "maturity_gaps": [{"dimension_id": "dim_ai_adoption", "dimension_name": "AI Adoption Maturity", "score": 32, "significance": "high"}], "pain_points": [{"title": "Manual support ticket triage", "severity": "high", "business_function": "Customer Success"}], "business_objectives": ["Reduce support cost by 30%"], "available_enablers": ["CAPTAIN", "OpenAI"]}, "ctx": {"engagementId": "eval_eng_003", "tenantId": "eval_tenant_001"}, "requiredFields": ["use_cases", "assumptions"], "expectedMinUseCaseCount": 3}
```

---

## M.6 CI/CD Test Gates

```yaml
# .github/workflows/ci.yml (representative)
name: CI

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npm run typecheck
      - run: npm run lint
      - run: npm run test -- --coverage
      - run: npm run test:e2e
        env:
          PLAYWRIGHT_BASE_URL: http://localhost:3000
          DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}
          CLERK_SECRET_KEY: ${{ secrets.TEST_CLERK_SECRET_KEY }}
          # AI keys intentionally NOT provided here — evals are separate job
      - name: Upload coverage
        uses: codecov/codecov-action@v4

  evals:
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'  # Only on main branch merges
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: CI_RUN_EVALS=true npm run test -- evals/
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
          DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}
```

---

## M.7 Test Coverage Requirements

| Module | Min coverage | Critical |
|--------|------------|---------|
| `modules/maturity-index/service/` | 95% | Yes |
| `modules/admin-governance/service/` | 90% | Yes |
| `modules/prioritization/service/` | 90% | Yes |
| `modules/simulator/service/` | 90% | Yes |
| `lib/auth/` | 95% | Yes |
| `modules/calculator/service/` | 90% | Yes |
| All other service files | 80% | No |
| UI components | 60% | No (Playwright covers) |
