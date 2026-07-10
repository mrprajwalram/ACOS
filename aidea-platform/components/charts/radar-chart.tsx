'use client';

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart as RechartsRadarChart,
  ResponsiveContainer,
} from 'recharts';

export type RadarDatum = { dimension: string; score: number };

export function RadarChart({ data }: { data: RadarDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height={320}>
      <RechartsRadarChart data={data} outerRadius="75%">
        <PolarGrid />
        <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11 }} />
        <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
        <Radar name="Score" dataKey="score" stroke="#E31E24" fill="#E31E24" fillOpacity={0.35} />
      </RechartsRadarChart>
    </ResponsiveContainer>
  );
}
