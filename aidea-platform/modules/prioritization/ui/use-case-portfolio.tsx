import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { PriorityBand, ScoredUseCase } from '../domain/types';

const COLUMNS: { band: PriorityBand; label: string }[] = [
  { band: 'QUICK_WIN', label: 'Quick Wins' },
  { band: 'STRATEGIC_BET', label: 'Strategic Bets' },
  { band: 'FOUNDATION', label: 'Foundations' },
  { band: 'DEFER', label: 'Deferred' },
];

/**
 * Static, read-only grouping — no drag-and-drop. Status changes happen explicitly via
 * re-scoring, not by moving cards between columns.
 */
export function UseCasePortfolio({ scoredUseCases }: { scoredUseCases: ScoredUseCase[] }) {
  if (scoredUseCases.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {COLUMNS.map(({ band, label }) => {
        const items = scoredUseCases.filter((uc) => uc.priorityBand === band);
        return (
          <div key={band} className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">{label}</h4>
              <Badge variant="outline">{items.length}</Badge>
            </div>
            <div className="space-y-2">
              {items.map((uc) => (
                <Card key={uc.useCaseId}>
                  <CardHeader className="pb-1">
                    <CardTitle className="text-sm font-medium">{uc.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Score: {uc.weightedScore.toFixed(1)}</span>
                    <span>Data readiness: {uc.scores.dataReadiness}/10</span>
                  </CardContent>
                </Card>
              ))}
              {items.length === 0 ? <p className="text-xs text-muted-foreground">No use cases in this band.</p> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
