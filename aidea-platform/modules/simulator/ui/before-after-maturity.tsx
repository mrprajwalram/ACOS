import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadarChart } from '@/components/charts/radar-chart';

import type { SimulationUpliftResult } from '../domain/types';

export function BeforeAfterMaturity({
  scoreBefore,
  bandBefore,
  scoreAfter,
  bandAfter,
  dimensionUplift,
}: {
  scoreBefore: number;
  bandBefore: string;
  scoreAfter: number;
  bandAfter: string;
  dimensionUplift: SimulationUpliftResult['dimensionUpliftJson'];
}) {
  const beforeRadar = Object.entries(dimensionUplift).map(([dim, v]) => ({ dimension: dim, score: v.before }));
  const afterRadar = Object.entries(dimensionUplift).map(([dim, v]) => ({ dimension: dim, score: v.after }));
  const delta = scoreAfter - scoreBefore;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-sm font-medium">
              <span>Current</span>
              <Badge variant="outline">{bandBefore}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <span className="text-3xl font-bold">{scoreBefore.toFixed(1)}</span>
            <RadarChart data={beforeRadar} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-sm font-medium">
              <span>Projected</span>
              <Badge>{bandAfter}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <span className="text-3xl font-bold">{scoreAfter.toFixed(1)}</span>
            <RadarChart data={afterRadar} />
          </CardContent>
        </Card>
      </div>

      <p className="text-center text-sm font-medium text-muted-foreground">
        {delta >= 0 ? '+' : ''}
        {delta.toFixed(1)} points
      </p>

      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="px-4 py-2 text-left font-medium">Dimension</th>
              <th className="px-4 py-2 text-left font-medium">Before</th>
              <th className="px-4 py-2 text-left font-medium">After</th>
              <th className="px-4 py-2 text-left font-medium">Uplift</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(dimensionUplift).map(([dim, v]) => (
              <tr key={dim} className="border-b last:border-0">
                <td className="px-4 py-2 font-medium">{dim}</td>
                <td className="px-4 py-2 text-muted-foreground">{v.before.toFixed(1)}</td>
                <td className="px-4 py-2 text-muted-foreground">{v.after.toFixed(1)}</td>
                <td className="px-4 py-2 text-muted-foreground">
                  {v.uplift >= 0 ? '↑' : '↓'} {Math.abs(v.uplift).toFixed(1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
