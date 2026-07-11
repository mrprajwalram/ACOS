'use client';

import type { RoadmapItem } from '@/modules/blueprint/domain/types';
import { HORIZON_TO_PHASE } from '@/modules/blueprint/domain/types';

/**
 * Plain `<input type="checkbox">`, matching `survey-runner.tsx`'s existing precedent for
 * multi-select — no shadcn Checkbox component is installed in this codebase.
 */
export function RoadmapItemSelector({
  items,
  selectedIds,
  onToggle,
}: {
  items: RoadmapItem[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  const byHorizon = new Map<string, RoadmapItem[]>();
  for (const item of items) {
    byHorizon.set(item.horizon, [...(byHorizon.get(item.horizon) ?? []), item]);
  }

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">No roadmap items yet — generate and approve a blueprint first.</p>;
  }

  return (
    <div className="space-y-4">
      {Array.from(byHorizon.entries()).map(([horizon, horizonItems]) => (
        <div key={horizon} className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">{HORIZON_TO_PHASE[horizon as keyof typeof HORIZON_TO_PHASE]}</p>
          {horizonItems.map((item) => (
            <label key={item.id} className="flex items-start gap-2 rounded-md border p-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={selectedIds.includes(item.id)}
                onChange={() => onToggle(item.id)}
              />
              <span>
                <span className="font-medium">{item.title}</span>
                <span className="ml-2 text-xs text-muted-foreground">
                  {item.currency} {item.estimatedBudgetLow?.toLocaleString() ?? '—'}–{item.estimatedBudgetHigh?.toLocaleString() ?? '—'}
                </span>
                {item.maturityImpactJson ? (
                  <span className="ml-2 text-xs text-muted-foreground">
                    {Object.entries(item.maturityImpactJson)
                      .map(([dim, points]) => `+${points} ${dim}`)
                      .join(', ')}
                  </span>
                ) : null}
              </span>
            </label>
          ))}
        </div>
      ))}
    </div>
  );
}
