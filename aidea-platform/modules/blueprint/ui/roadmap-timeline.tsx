import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Horizon, RoadmapItem } from '../domain/types';
import { HORIZON_TO_PHASE } from '../domain/types';

const HORIZONS: Horizon[] = ['ZERO_TO_90_DAYS', 'THREE_TO_SIX_MONTHS', 'SIX_TO_TWELVE_MONTHS', 'TWELVE_TO_THIRTYSIX_MONTHS'];

/**
 * Static swimlanes, no drag-and-drop — same philosophy as J3's kanban (no DnD library
 * exists anywhere in the codebase). Horizon reassignment happens via an explicit action,
 * not by dragging a card.
 */
export function RoadmapTimeline({ items }: { items: RoadmapItem[] }) {
  if (items.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {HORIZONS.map((horizon) => {
        const horizonItems = items.filter((i) => i.horizon === horizon);
        return (
          <div key={horizon} className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">{HORIZON_TO_PHASE[horizon]}</h4>
              <Badge variant="outline">{horizonItems.length}</Badge>
            </div>
            <div className="space-y-2">
              {horizonItems.map((item) => (
                <Card key={item.id}>
                  <CardHeader className="pb-1">
                    <CardTitle className="text-sm font-medium">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1 text-xs text-muted-foreground">
                    <p>
                      {item.currency} {item.estimatedBudgetLow?.toLocaleString() ?? '—'}–
                      {item.estimatedBudgetHigh?.toLocaleString() ?? '—'}
                    </p>
                    <p>{item.relatedUseCaseIdsJson.length} linked use case(s)</p>
                    {item.recommendedEnablersJson.includes('CAPTAIN') ? (
                      <Badge variant="secondary" className="mt-1">
                        CAPTAIN
                      </Badge>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
              {horizonItems.length === 0 ? <p className="text-xs text-muted-foreground">No initiatives.</p> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
