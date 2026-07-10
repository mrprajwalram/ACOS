import { cn } from '@/lib/utils';

export type QuadrantCell = { name: string; description?: string };

export type QuadrantChartProps = {
  xAxisName: string;
  yAxisName: string;
  xScore: number;
  yScore: number;
  activeQuadrantName: string;
  /** Cells ordered top-left, top-right, bottom-left, bottom-right */
  cells: [QuadrantCell, QuadrantCell, QuadrantCell, QuadrantCell];
};

/**
 * Reusable 2x2 quadrant chart. The dot is positioned with CSS using the raw
 * 0-100 axis scores; `xScore`/`yScore` are assumed to already be on a 0-100 scale.
 */
export function QuadrantChart({
  xAxisName,
  yAxisName,
  xScore,
  yScore,
  activeQuadrantName,
  cells,
}: QuadrantChartProps) {
  const clamp = (n: number) => Math.min(100, Math.max(0, n));
  const left = clamp(xScore);
  const bottom = clamp(yScore);

  return (
    <div className="space-y-2">
      <div className="relative aspect-square w-full rounded-lg border">
        <div className="grid h-full w-full grid-cols-2 grid-rows-2">
          {cells.map((cell, i) => (
            <div
              key={i}
              className={cn(
                'flex items-center justify-center border p-2 text-center text-xs font-medium',
                cell.name === activeQuadrantName ? 'bg-brand/10 text-brand' : 'text-muted-foreground',
              )}
            >
              {cell.name}
            </div>
          ))}
        </div>
        <div
          className="absolute h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white bg-brand shadow"
          style={{ left: `${left}%`, bottom: `${bottom}%` }}
          title={`${xAxisName}: ${xScore}, ${yAxisName}: ${yScore}`}
        />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{yAxisName} ↑</span>
        <span>{xAxisName} →</span>
      </div>
    </div>
  );
}
