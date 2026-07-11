'use client';

import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts';

import type { HeatmapPoint, Hotspot } from '../domain/types';

// Reuses the same hex values already shipped for `maturity`/`priority` tokens in
// tailwind.config.ts (green=healthy, amber=caution, red=critical) as a severity scale —
// Recharts SVG props need literal color values, not Tailwind classes, so these are
// duplicated here rather than introducing a second, clashing ad-hoc palette.
const SEVERITY_COLOR: Record<'low' | 'medium' | 'high', string> = {
  low: '#22C55E',
  medium: '#F59E0B',
  high: '#EF4444',
};

export function HotspotHeatmap({ heatmap, hotspots }: { heatmap: HeatmapPoint[]; hotspots: Hotspot[] }) {
  if (heatmap.length === 0) return null;

  const severityByArea = new Map(hotspots.map((h) => [h.name, h.severity]));
  const points = heatmap.map((p) => ({ ...p, severity: severityByArea.get(p.area) ?? ('medium' as const) }));

  return (
    <div className="rounded-lg border p-4">
      <h3 className="mb-1 font-semibold">Pain vs. Future Value</h3>
      <p className="mb-3 text-xs text-muted-foreground">
        Q1 low/low — Monitor · Q2 low pain/high value — Grow · Q3 high pain/low value — Fix · Q4 high/high — Transform
      </p>
      <ResponsiveContainer width="100%" height={360}>
        <ScatterChart margin={{ top: 16, right: 24, bottom: 16, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" dataKey="pain" name="Pain Level" domain={[0, 100]} label={{ value: 'Pain Level', position: 'insideBottom', offset: -8 }} />
          <YAxis type="number" dataKey="futureValue" name="Future Value" domain={[0, 100]} label={{ value: 'Future Value', angle: -90, position: 'insideLeft' }} />
          <ZAxis range={[80, 80]} />
          <Tooltip
            cursor={{ strokeDasharray: '3 3' }}
            formatter={(value: number, name: string) => [value, name]}
            labelFormatter={() => ''}
          />
          {(['low', 'medium', 'high'] as const).map((severity) => (
            <Scatter
              key={severity}
              name={severity}
              data={points.filter((p) => p.severity === severity)}
              fill={SEVERITY_COLOR[severity]}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
      <div className="mt-2 flex gap-4 text-xs">
        {(['low', 'medium', 'high'] as const).map((severity) => (
          <span key={severity} className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: SEVERITY_COLOR[severity] }} />
            {severity} severity
          </span>
        ))}
      </div>
    </div>
  );
}
