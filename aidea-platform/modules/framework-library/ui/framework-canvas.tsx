import { QuadrantChart } from '@/components/charts/quadrant-chart';

import type { QuadrantPlacement } from '../domain/types';

/**
 * Renders a single framework's 2x2 result. The four cell labels are derived from
 * the placement's own quadrant name plus generic neighbours, since the full rule
 * set (all 4 quadrant names) isn't part of the persisted `QuadrantPlacement` —
 * callers that have the full `FrameworkDefinition` should prefer passing `cells`.
 */
export function FrameworkCanvas({
  placement,
  cells,
}: {
  placement: QuadrantPlacement;
  cells?: [string, string, string, string];
}) {
  const labels = cells ?? [placement.quadrantName, placement.quadrantName, placement.quadrantName, placement.quadrantName];

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div>
        <h3 className="font-semibold">{placement.frameworkName}</h3>
        <p className="text-sm text-muted-foreground">{placement.interpretation}</p>
      </div>
      <QuadrantChart
        xAxisName={placement.xAxisName}
        yAxisName={placement.yAxisName}
        xScore={placement.xScore}
        yScore={placement.yScore}
        activeQuadrantName={placement.quadrantName}
        cells={[{ name: labels[0] }, { name: labels[1] }, { name: labels[2] }, { name: labels[3] }]}
      />
      {placement.recommendedActions.length > 0 ? (
        <ul className="list-inside list-disc text-sm text-muted-foreground">
          {placement.recommendedActions.map((action) => (
            <li key={action}>{action}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
