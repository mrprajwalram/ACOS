'use client';

import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts';

import type { PriorityBand, ScoredUseCase } from '../domain/types';

// Duplicated from tailwind.config.ts `priority.*` tokens — Recharts SVG props need
// literal color values, not Tailwind classes.
const PRIORITY_COLORS: Record<PriorityBand, string> = {
  QUICK_WIN: '#22C55E',
  STRATEGIC_BET: '#3B82F6',
  FOUNDATION: '#F59E0B',
  DEFER: '#9CA3AF',
};

const BAND_LABEL: Record<PriorityBand, string> = {
  QUICK_WIN: 'Quick Win',
  STRATEGIC_BET: 'Strategic Bet',
  FOUNDATION: 'Foundation',
  DEFER: 'Defer',
};

export function PriorityMatrix({ scoredUseCases }: { scoredUseCases: ScoredUseCase[] }) {
  if (scoredUseCases.length === 0) return null;

  const points = scoredUseCases.map((uc) => ({
    title: uc.title,
    value: uc.weightedScore,
    complexity: uc.scores.executionComplexity,
    priorityBand: uc.priorityBand,
    strategicImportance: uc.scores.strategicImportance,
  }));

  return (
    <div className="rounded-lg border p-4">
      <h3 className="mb-3 font-semibold">Value vs. Complexity</h3>
      <ResponsiveContainer width="100%" height={360}>
        <ScatterChart margin={{ top: 16, right: 24, bottom: 16, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" dataKey="complexity" name="Execution Complexity" domain={[1, 10]} label={{ value: 'Execution Complexity', position: 'insideBottom', offset: -8 }} />
          <YAxis type="number" dataKey="value" name="Weighted Score" domain={[0, 100]} label={{ value: 'Weighted Score', angle: -90, position: 'insideLeft' }} />
          <ZAxis type="number" dataKey="strategicImportance" range={[60, 200]} />
          <Tooltip cursor={{ strokeDasharray: '3 3' }} formatter={(value: number, name: string) => [value, name]} labelFormatter={() => ''} />
          {(Object.keys(PRIORITY_COLORS) as PriorityBand[]).map((band) => (
            <Scatter key={band} name={BAND_LABEL[band]} data={points.filter((p) => p.priorityBand === band)} fill={PRIORITY_COLORS[band]} />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
      <div className="mt-2 flex gap-4 text-xs">
        {(Object.keys(PRIORITY_COLORS) as PriorityBand[]).map((band) => (
          <span key={band} className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PRIORITY_COLORS[band] }} />
            {BAND_LABEL[band]}
          </span>
        ))}
      </div>
    </div>
  );
}
