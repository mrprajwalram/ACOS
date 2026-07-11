import { ArrowDown, ArrowUp } from 'lucide-react';

import type { SimulationOutcome } from '../domain/types';

export function OutcomeProjectionPanel({ outcomes }: { outcomes: SimulationOutcome[] }) {
  if (outcomes.length === 0) return null;

  return (
    <div className="rounded-md border">
      <table className="w-full text-sm">
        <thead className="border-b bg-muted/50">
          <tr>
            <th className="px-4 py-2 text-left font-medium">Metric</th>
            <th className="px-4 py-2 text-left font-medium">Direction</th>
            <th className="px-4 py-2 text-left font-medium">Estimated Range</th>
          </tr>
        </thead>
        <tbody>
          {outcomes.map((o) => (
            <tr key={o.metric} className="border-b last:border-0">
              <td className="px-4 py-2 font-medium">{o.metric}</td>
              <td className="px-4 py-2">
                {o.direction === 'increase' ? (
                  <ArrowUp className="h-4 w-4 text-green-600" />
                ) : (
                  <ArrowDown className="h-4 w-4 text-destructive" />
                )}
              </td>
              <td className="px-4 py-2 text-muted-foreground">{o.estimatedRange}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
