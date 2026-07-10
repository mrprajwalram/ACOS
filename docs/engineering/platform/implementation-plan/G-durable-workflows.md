# Section G — Durable Workflow Implementation Plan

**7 Inngest functions for long-running, multi-step, approval-gated operations.**

All workflows emit `WorkflowEvent` types via Redis pub/sub (or Inngest's built-in event system) so the UI can stream progress. All approval gates use Inngest's `waitForEvent` pattern.

## G.0 Inngest Setup

```typescript
// lib/workflow/inngest.ts
import { Inngest } from 'inngest';
export const inngest = new Inngest({ id: 'aidea-platform' });

// app/api/inngest/route.ts
import { serve } from 'inngest/next';
import { inngest } from '@/lib/workflow/inngest';
import * as workflows from '@/workflows';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: Object.values(workflows),
});
```

## G.1 WorkflowEvent Types

```typescript
// lib/workflow/events.ts
export type WorkflowEvent =
  | { type: 'step_started';    step: string; message: string }
  | { type: 'step_completed';  step: string; message: string }
  | { type: 'narrative';       section: string; text: string }
  | { type: 'artifact_created'; artifactType: string; artifactId: string }
  | { type: 'approval_required'; artifactId: string; reviewTaskId: string }
  | { type: 'workflow_failed'; errorCode: string; message: string }
  | { type: 'workflow_completed'; resultId: string };

export async function emitWorkflowEvent(
  engagementId: string,
  event: WorkflowEvent,
): Promise<void> {
  // Publish to Upstash Redis pub/sub channel: `workflow:${engagementId}`
  const redis = getRedis();
  await redis.publish(`workflow:${engagementId}`, JSON.stringify(event));
}
```

---

## G.2 Workflow 1 — `workflows/generate-maturity-report.ts`

```typescript
import { inngest } from '@/lib/workflow/inngest';
import { emitWorkflowEvent } from '@/lib/workflow/events';
import { assessmentRunService } from '@/modules/assessment/service/assessment-run-service';
import { scoringService } from '@/modules/maturity-index/service/scoring-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';
import { runMaturityInterpretationAgent } from '@/lib/agents/maturity-interpretation/run';
import { reviewTaskService } from '@/modules/expert-audit/service/review-task-service';
import { nanoid } from 'nanoid';

export const generateMaturityReport = inngest.createFunction(
  {
    id: 'generate-maturity-report',
    concurrency: { limit: 5 },
    retries: 2,
  },
  { event: 'aidea/maturity-report.generate' },
  async ({ event, step }) => {
    const { engagementId, assessmentRunId, tenantId, triggeredBy } = event.data as {
      engagementId: string;
      assessmentRunId: string;
      tenantId: string;
      triggeredBy: string;
    };

    // Step 1: Load responses
    const responses = await step.run('load-responses', async () => {
      await emitWorkflowEvent(engagementId, { type: 'step_started', step: 'load-responses', message: 'Loading assessment responses...' });
      const result = await assessmentRunService.getResponsesForScoring(assessmentRunId, tenantId);
      await emitWorkflowEvent(engagementId, { type: 'step_completed', step: 'load-responses', message: `Loaded ${result.responses.length} responses` });
      return result;
    });

    // Step 2: Calculate maturity score (deterministic)
    const maturityScoreResult = await step.run('calculate-maturity-score', async () => {
      await emitWorkflowEvent(engagementId, { type: 'step_started', step: 'calculate-maturity-score', message: 'Calculating maturity score...' });
      const result = await scoringService.calculateMaturityScore(
        assessmentRunId,
        responses.responses,
        responses.dimensions,
        responses.stakeholders,
        responses.clientIndustry,
        responses.clientSegment,
        false,  // not yet consultant validated
      );
      await emitWorkflowEvent(engagementId, { type: 'step_completed', step: 'calculate-maturity-score', message: `Score: ${result.overallScore} — ${result.maturityBand}` });
      return result;
    });

    // Step 3: Save maturity score to DB
    const maturityScoreId = await step.run('save-maturity-score', async () => {
      const saved = await maturityRepository.saveMaturityScore({
        id: nanoid(),
        engagementId,
        tenantId,
        assessmentRunId,
        overallScore: maturityScoreResult.overallScore,
        maturityBand: maturityScoreResult.maturityBand,
        dimensionScoresJson: Object.fromEntries(
          maturityScoreResult.dimensionScores.map((d) => [d.dimensionId, d.normalizedScore])
        ),
        personaScoresJson: maturityScoreResult.personaScores,
        confidenceScore: maturityScoreResult.confidenceScore,
        calculationVersion: maturityScoreResult.calculationVersion,
      });
      return saved.id;
    });

    // Step 4: Run Maturity Interpretation Agent
    const { artifactId } = await step.run('run-interpretation-agent', async () => {
      await emitWorkflowEvent(engagementId, { type: 'step_started', step: 'run-interpretation-agent', message: 'Generating AI interpretation...' });
      const result = await runMaturityInterpretationAgent(
        {
          overall_score: maturityScoreResult.overallScore,
          maturity_band: maturityScoreResult.maturityBand,
          dimension_scores: Object.fromEntries(
            maturityScoreResult.dimensionScores.map((d) => [d.dimensionId, d.normalizedScore])
          ),
          persona_divergence: maturityScoreResult.personaDivergence.map((pd) => ({
            dimension_id: pd.dimensionId,
            divergence_level: pd.divergenceLevel,
            scores: pd.scores,
          })),
          benchmark_comparison: maturityScoreResult.benchmarkComparison ? {
            median_score: maturityScoreResult.benchmarkComparison.medianScore,
            position_narrative: maturityScoreResult.benchmarkComparison.positionNarrative,
          } : undefined,
          evidence_refs: [],
        },
        { engagementId, tenantId },
      );
      await emitWorkflowEvent(engagementId, { type: 'artifact_created', artifactType: 'MATURITY_INTERPRETATION', artifactId: result.artifactId });
      return result;
    });

    // Step 5: Create expert review task
    const reviewTaskId = await step.run('create-review-task', async () => {
      await emitWorkflowEvent(engagementId, { type: 'step_started', step: 'create-review-task', message: 'Routing to expert review...' });
      const task = await reviewTaskService.createReviewTask({
        engagementId,
        tenantId,
        artifactId,
        assignedTo: triggeredBy,  // assign to triggering consultant by default
      });
      await emitWorkflowEvent(engagementId, { type: 'approval_required', artifactId, reviewTaskId: task.id });
      return task.id;
    });

    // Step 6: Wait for expert approval (human-in-the-loop gate)
    const approvalEvent = await step.waitForEvent('wait-for-expert-approval', {
      event: 'aidea/artifact.approved',
      match: 'data.artifactId',
      timeout: '7d',  // 7 days timeout
    });

    if (!approvalEvent) {
      await emitWorkflowEvent(engagementId, { type: 'workflow_failed', errorCode: 'APPROVAL_TIMEOUT', message: 'Expert approval timed out after 7 days' });
      return { status: 'approval_timeout', artifactId, maturityScoreId };
    }

    // Step 7: Mark workflow complete
    await emitWorkflowEvent(engagementId, { type: 'workflow_completed', resultId: maturityScoreId });
    return { status: 'complete', artifactId, maturityScoreId, reviewTaskId };
  },
);
```

---

## G.3 Workflow 2 — `workflows/generate-use-case-portfolio.ts`

```typescript
export const generateUseCasePortfolio = inngest.createFunction(
  { id: 'generate-use-case-portfolio', concurrency: { limit: 3 }, retries: 2 },
  { event: 'aidea/use-case-portfolio.generate' },
  async ({ event, step }) => {
    const { engagementId, tenantId, triggeredBy } = event.data as {
      engagementId: string; tenantId: string; triggeredBy: string;
    };

    // Step 1: Load workshop inputs + maturity gaps
    const context = await step.run('load-context', async () => { /* ... */ });

    // Step 2: Run Workshop Synthesis Agent (if workshop notes exist)
    const workshopArtifact = await step.run('synthesize-workshop', async () => {
      if (!context.workshopNotes?.length) return null;
      await emitWorkflowEvent(engagementId, { type: 'step_started', step: 'synthesize-workshop', message: 'Synthesizing workshop inputs...' });
      const result = await runWorkshopSynthesisAgent({ notes: context.workshopNotes, /* ... */ }, { engagementId, tenantId });
      await emitWorkflowEvent(engagementId, { type: 'artifact_created', artifactType: 'WORKSHOP_SYNTHESIS', artifactId: result.artifactId });
      return result;
    });

    // Step 3: Run Use Case Discovery Agent
    const useCaseArtifact = await step.run('discover-use-cases', async () => { /* ... run use case agent ... */ });

    // Step 4: Run Hotspots & Whitespaces Agent
    const hotspotsArtifact = await step.run('identify-hotspots', async () => { /* ... run hotspots agent ... */ });

    // Step 5: Save use cases to DB
    const useCaseIds = await step.run('save-use-cases', async () => { /* ... persist to use_cases table ... */ });

    // Step 6: Route all artifacts for expert review
    const reviewTaskId = await step.run('create-review-task', async () => { /* ... */ });
    await emitWorkflowEvent(engagementId, { type: 'approval_required', artifactId: useCaseArtifact.artifactId, reviewTaskId });

    // Step 7: Wait for expert approval
    const approvalEvent = await step.waitForEvent('wait-for-portfolio-approval', {
      event: 'aidea/artifact.approved',
      match: 'data.artifactId',
      timeout: '7d',
    });

    if (!approvalEvent) {
      await emitWorkflowEvent(engagementId, { type: 'workflow_failed', errorCode: 'APPROVAL_TIMEOUT', message: 'Portfolio review timed out' });
      return { status: 'approval_timeout' };
    }

    await emitWorkflowEvent(engagementId, { type: 'workflow_completed', resultId: useCaseArtifact.artifactId });
    return { status: 'complete', useCaseIds };
  },
);
```

---

## G.4 Workflow 3 — `workflows/generate-business-case.ts`

```typescript
export const generateBusinessCase = inngest.createFunction(
  { id: 'generate-business-case', concurrency: { limit: 5 }, retries: 2 },
  { event: 'aidea/business-case.generate' },
  async ({ event, step }) => {
    const { engagementId, useCaseId, calculatorTemplateId, assumptions, tenantId } = event.data as {
      engagementId: string; useCaseId: string; calculatorTemplateId: string;
      assumptions: Record<string, unknown>; tenantId: string;
    };

    // Step 1: Run calculator (deterministic)
    const calculatorOutput = await step.run('run-calculator', async () => {
      await emitWorkflowEvent(engagementId, { type: 'step_started', step: 'run-calculator', message: 'Running business case calculator...' });
      return businessCaseService.runCalculator(calculatorTemplateId, assumptions);
    });

    // Step 2: Run Business Case Agent (narrative layer)
    const { artifactId } = await step.run('run-business-case-agent', async () => {
      return runBusinessCaseAgent({ /* ... */ }, { engagementId, tenantId });
    });

    // Step 3: Save business case
    await step.run('save-business-case', async () => {
      return businessCaseService.save({ engagementId, useCaseId, calculatorOutput, artifactId, tenantId });
    });

    // Step 4: Route to expert review
    const reviewTaskId = await step.run('create-review-task', async () => { /* ... */ });
    await emitWorkflowEvent(engagementId, { type: 'approval_required', artifactId, reviewTaskId });

    // Step 5: Wait for approval
    await step.waitForEvent('wait-for-bc-approval', {
      event: 'aidea/artifact.approved',
      match: 'data.artifactId',
      timeout: '7d',
    });

    await emitWorkflowEvent(engagementId, { type: 'workflow_completed', resultId: artifactId });
    return { status: 'complete', artifactId };
  },
);
```

---

## G.5 Workflow 4 — `workflows/generate-risk-view.ts`

```typescript
export const generateRiskView = inngest.createFunction(
  { id: 'generate-risk-view', concurrency: { limit: 5 }, retries: 2 },
  { event: 'aidea/risk-view.generate' },
  async ({ event, step }) => {
    const { engagementId, tenantId } = event.data as { engagementId: string; tenantId: string };

    // Step 1: Load maturity score + context
    const context = await step.run('load-context', async () => { /* ... */ });

    // Step 2: Run Risk of Inaction Agent
    const { artifactId } = await step.run('run-risk-agent', async () => {
      await emitWorkflowEvent(engagementId, { type: 'step_started', step: 'run-risk-agent', message: 'Analyzing risk of inaction...' });
      return runRiskOfInactionAgent({ /* ... */ }, { engagementId, tenantId });
    });

    // Step 3: Save risk analysis
    await step.run('save-risk-analysis', async () => { /* ... */ });

    // Step 4: Route to expert review
    const reviewTaskId = await step.run('create-review-task', async () => { /* ... */ });
    await emitWorkflowEvent(engagementId, { type: 'approval_required', artifactId, reviewTaskId });

    // Step 5: Wait for approval
    await step.waitForEvent('wait-for-risk-approval', {
      event: 'aidea/artifact.approved',
      match: 'data.artifactId',
      timeout: '7d',
    });

    await emitWorkflowEvent(engagementId, { type: 'workflow_completed', resultId: artifactId });
    return { status: 'complete', artifactId };
  },
);
```

---

## G.6 Workflow 5 — `workflows/generate-blueprint.ts`

```typescript
export const generateBlueprint = inngest.createFunction(
  { id: 'generate-blueprint', concurrency: { limit: 3 }, retries: 2 },
  { event: 'aidea/blueprint.generate' },
  async ({ event, step }) => {
    const { engagementId, tenantId, selectedUseCaseIds, selectedScenarioId, timeHorizonMonths } = event.data as {
      engagementId: string; tenantId: string;
      selectedUseCaseIds: string[]; selectedScenarioId?: string; timeHorizonMonths: number;
    };

    // Step 1: Load prioritized use cases + business cases + simulation
    const context = await step.run('load-context', async () => { /* ... */ });

    // Step 2: Run Blueprint Agent
    const { artifactId } = await step.run('run-blueprint-agent', async () => {
      await emitWorkflowEvent(engagementId, { type: 'step_started', step: 'run-blueprint-agent', message: 'Generating transformation blueprint...' });
      return runBlueprintAgent({ /* ... context ... */ }, { engagementId, tenantId });
    });

    // Step 3: Save blueprint
    const blueprintId = await step.run('save-blueprint', async () => { /* ... */ });

    // Step 4: Route to expert review
    const reviewTaskId = await step.run('create-review-task', async () => { /* ... */ });
    await emitWorkflowEvent(engagementId, { type: 'approval_required', artifactId, reviewTaskId });

    // Step 5: Wait for approval
    await step.waitForEvent('wait-for-blueprint-approval', {
      event: 'aidea/artifact.approved',
      match: 'data.artifactId',
      timeout: '7d',
    });

    await emitWorkflowEvent(engagementId, { type: 'workflow_completed', resultId: blueprintId });
    return { status: 'complete', artifactId, blueprintId };
  },
);
```

---

## G.7 Workflow 6 — `workflows/run-simulation.ts`

```typescript
export const runSimulation = inngest.createFunction(
  { id: 'run-simulation', concurrency: { limit: 10 }, retries: 1 },
  { event: 'aidea/simulation.run' },
  async ({ event, step }) => {
    const { engagementId, tenantId, scenarioName, selectedInitiativeIds, assumptions } = event.data as {
      engagementId: string; tenantId: string;
      scenarioName: string; selectedInitiativeIds: string[]; assumptions: Record<string, unknown>;
    };

    // Step 1: Deterministic maturity uplift calculation
    const calculationResult = await step.run('calculate-uplift', async () => {
      await emitWorkflowEvent(engagementId, { type: 'step_started', step: 'calculate-uplift', message: 'Calculating maturity uplift...' });
      return simulationService.calculateUplift(engagementId, selectedInitiativeIds, tenantId);
    });

    // Step 2: Run Simulation Agent (narrative only — does NOT change the scores)
    const { artifactId } = await step.run('run-simulation-agent', async () => {
      return runSimulationAgent({
        scenario_name: scenarioName,
        selected_initiatives: calculationResult.initiatives,
        maturity_score_before: calculationResult.scoreBefore,
        maturity_score_after: calculationResult.scoreAfter,
        engagement_context: '',
      }, { engagementId, tenantId });
    });

    // Step 3: Save scenario
    const scenarioId = await step.run('save-scenario', async () => { /* ... */ });

    await emitWorkflowEvent(engagementId, { type: 'workflow_completed', resultId: scenarioId });
    return { status: 'complete', scenarioId, artifactId };
  },
);
```

Note: Simulation does NOT require expert approval gate — scenarios are exploratory tools for consultants.

---

## G.8 Workflow 7 — `workflows/export-report.ts`

```typescript
export const exportReport = inngest.createFunction(
  { id: 'export-report', concurrency: { limit: 10 }, retries: 2 },
  { event: 'aidea/report.export' },
  async ({ event, step }) => {
    const { reportId, format, tenantId, requestedBy } = event.data as {
      reportId: string; format: 'html'; tenantId: string; requestedBy: string;
    };

    // Step 1: Verify report is approved
    const report = await step.run('verify-approval', async () => {
      const r = await reportService.getReport(reportId, tenantId);
      if (!r || r.status !== 'APPROVED') {
        throw new Error(`ARTIFACT_NOT_APPROVED: Report ${reportId} is not approved for export`);
      }
      return r;
    });

    // Step 2: Generate HTML
    const { url } = await step.run('generate-html', async () => {
      await emitWorkflowEvent(report.engagementId, { type: 'step_started', step: 'generate-html', message: 'Generating HTML report...' });
      const result = await exportService.exportReportHtml(reportId, { userId: requestedBy, tenantId, role: 'CONSULTANT', clerkUserId: '', orgId: '' });
      await emitWorkflowEvent(report.engagementId, { type: 'step_completed', step: 'generate-html', message: 'HTML report ready' });
      return result;
    });

    // Step 3: Log export
    await step.run('log-export', async () => {
      await logAuditEvent({ action: 'REPORT_EXPORTED', entityType: 'report', entityId: reportId, ctx: { userId: requestedBy, tenantId, role: 'CONSULTANT', clerkUserId: '', orgId: '' } });
    });

    await emitWorkflowEvent(report.engagementId, { type: 'workflow_completed', resultId: url });
    return { status: 'complete', url };
  },
);
```

---

## G.9 Triggering Workflows from API Routes

```typescript
// Pattern: trigger from API route after auth check
import { inngest } from '@/lib/workflow/inngest';

// In /app/api/engagements/[id]/calculate-maturity/route.ts:
await inngest.send({
  name: 'aidea/maturity-report.generate',
  data: {
    engagementId,
    assessmentRunId,
    tenantId: ctx.tenantId,
    triggeredBy: ctx.userId,
  },
});
```

## G.10 Triggering Approvals

When a consultant approves in the Expert Audit UI:

```typescript
// In approval-service.ts:
await inngest.send({
  name: 'aidea/artifact.approved',
  data: { artifactId, reviewTaskId, approvedBy: ctx.userId },
});
```

This resumes any `waitForEvent` gate that is waiting on `aidea/artifact.approved` with `match: 'data.artifactId'`.
