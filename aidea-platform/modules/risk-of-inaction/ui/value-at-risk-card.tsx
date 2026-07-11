import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

import type { RiskOfInactionResult } from '../domain/types';

export function ValueAtRiskCard({ result }: { result: RiskOfInactionResult }) {
  const topCategory = [...result.riskCategories].sort((a, b) => {
    const rank = { high: 2, medium: 1, low: 0 };
    return rank[b.severity] - rank[a.severity];
  })[0];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-sm font-medium">
          <span>Value at Risk</span>
          {topCategory ? (
            <Badge variant={topCategory.severity === 'high' ? 'destructive' : topCategory.severity === 'medium' ? 'secondary' : 'outline'}>
              {topCategory.category}
            </Badge>
          ) : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold">
            {result.currency} {result.valueAtRiskLow?.toLocaleString() ?? '—'}–{result.valueAtRiskHigh?.toLocaleString() ?? '—'}
          </span>
        </div>
        {result.riskScore !== null ? (
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
              <span>Risk Score</span>
              <span>{Math.round(result.riskScore)}/100</span>
            </div>
            <Progress value={result.riskScore} />
          </div>
        ) : null}
        <p className="text-xs text-muted-foreground">Estimates only. Review with expert consultant before client delivery.</p>
      </CardContent>
    </Card>
  );
}
