import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { MetricCard } from '@/components/engagement/metric-card';
import { EmptyState } from '@/components/engagement/empty-state';
import { MaturityScoreCard } from '@/modules/maturity-index/ui/maturity-score-card';
import { DimensionScoreGrid } from '@/modules/maturity-index/ui/dimension-score-grid';
import { FrameworkResultsGrid } from '@/modules/framework-library/ui/framework-results-grid';

import type { DashboardData } from '../domain/types';

export function ExecutiveDashboard({ data }: { data: DashboardData }) {
  return (
    <div className="space-y-6">
      {data.pendingReviewCount > 0 ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {data.pendingReviewCount} artifact{data.pendingReviewCount === 1 ? '' : 's'} awaiting expert review before
          they can appear in client-facing outputs.
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Use Cases Identified" value={data.useCaseCount} />
        <MetricCard label="Approved Artifacts" value={data.approvedArtifactCount} />
        <MetricCard label="Pending Reviews" value={data.pendingReviewCount} alert={data.pendingReviewCount > 0} />
      </div>

      {data.maturityScore ? (
        <div className="space-y-4">
          <MaturityScoreCard result={data.maturityScore} />
          <DimensionScoreGrid
            dimensionScores={data.maturityScore.dimensionScores}
            personaDivergence={data.maturityScore.personaDivergence}
          />
        </div>
      ) : (
        <EmptyState message="No maturity score yet — launch and score an assessment first" />
      )}

      <div>
        <h3 className="mb-3 text-lg font-semibold">Framework Placements</h3>
        <FrameworkResultsGrid results={data.frameworkResults} />
      </div>

      <div className="flex items-center justify-between rounded-lg border p-4">
        <div>
          <p className="font-medium">Latest report</p>
          <p className="text-sm text-muted-foreground">
            {data.latestReport ? data.latestReport.title : 'No report generated yet'}
          </p>
        </div>
        {data.latestReport?.exportUrl ? (
          <Button asChild>
            <a href={data.latestReport.exportUrl} target="_blank" rel="noreferrer">
              Download Report
            </a>
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link href={`/engagements/${data.engagement.id}/reports`}>
              {data.latestReport ? 'View Report' : 'Generate Report'}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
