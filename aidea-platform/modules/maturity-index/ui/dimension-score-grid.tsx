import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

import type { DimensionScoreResult, PersonaDivergence } from '../domain/types';

const DIVERGENCE_VARIANT: Record<PersonaDivergence['divergenceLevel'], 'default' | 'secondary' | 'destructive'> = {
  LOW: 'secondary',
  MEDIUM: 'default',
  HIGH: 'destructive',
};

export function DimensionScoreGrid({
  dimensionScores,
  personaDivergence,
}: {
  dimensionScores: DimensionScoreResult[];
  personaDivergence: PersonaDivergence[];
}) {
  const divergenceByDimension = new Map(personaDivergence.map((d) => [d.dimensionId, d]));

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {dimensionScores.map((dim) => {
        const divergence = divergenceByDimension.get(dim.dimensionId);
        return (
          <Card key={dim.dimensionId}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm font-medium">
                <span>{dim.dimensionName}</span>
                {divergence ? (
                  <Badge variant={DIVERGENCE_VARIANT[divergence.divergenceLevel]}>{divergence.divergenceLevel}</Badge>
                ) : null}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{dim.normalizedScore.toFixed(1)}</p>
              <Progress value={dim.normalizedScore} className="mt-2" />
              <p className="mt-1 text-xs text-muted-foreground">Weight: {(dim.dimensionWeight * 100).toFixed(0)}%</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
