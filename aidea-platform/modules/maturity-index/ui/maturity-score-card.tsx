import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { RadarChart } from '@/components/charts/radar-chart';
import { cn } from '@/lib/utils';

import type { MaturityScoreResult } from '../domain/types';

const BAND_STYLE: Record<string, string> = {
  'Product 1.0': 'bg-maturity-p10/15 text-maturity-p10 border-maturity-p10/30',
  'Product 2.0': 'bg-maturity-p20/15 text-maturity-p20 border-maturity-p20/30',
  'Product 3.0': 'bg-maturity-p30/15 text-maturity-p30 border-maturity-p30/30',
  'Product 4.0': 'bg-maturity-p40/15 text-maturity-p40 border-maturity-p40/30',
};

export function MaturityScoreCard({ result }: { result: MaturityScoreResult }) {
  const radarData = result.dimensionScores.map((d) => ({ dimension: d.dimensionName, score: d.normalizedScore }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Product 4.0 Maturity Score</span>
          <span className={cn('rounded-full border px-3 py-1 text-sm font-semibold', BAND_STYLE[result.maturityBand] ?? '')}>
            {result.maturityBand}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-baseline gap-3">
          <span className="text-5xl font-bold">{result.overallScore.toFixed(1)}</span>
          <span className="text-muted-foreground">/ 100</span>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
            <span>Confidence</span>
            <span>{Math.round(result.confidenceScore * 100)}%</span>
          </div>
          <Progress value={result.confidenceScore * 100} />
        </div>

        {result.benchmarkComparison ? (
          <div className="rounded-md border bg-muted/30 p-3 text-sm">
            <p className="font-medium">Benchmark comparison</p>
            <p className="text-muted-foreground">
              Scores {result.benchmarkComparison.positionNarrative} (median {result.benchmarkComparison.medianScore},
              p25 {result.benchmarkComparison.p25Score}, p75 {result.benchmarkComparison.p75Score}).
            </p>
          </div>
        ) : (
          <Badge variant="outline">No benchmark available for this industry/segment</Badge>
        )}

        <RadarChart data={radarData} />
      </CardContent>
    </Card>
  );
}
