import type { BlueprintBudget } from '../domain/types';

export function BudgetRoadmap({ budget }: { budget: BlueprintBudget }) {
  if (budget.breakdown.length === 0) return null;

  return (
    <div className="space-y-3">
      <h3 className="font-semibold">
        Budget: {budget.currency} {budget.low.toLocaleString()}–{budget.high.toLocaleString()}
      </h3>
      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="px-4 py-2 text-left font-medium">Phase</th>
              <th className="px-4 py-2 text-left font-medium">Investment Low</th>
              <th className="px-4 py-2 text-left font-medium">Investment High</th>
            </tr>
          </thead>
          <tbody>
            {budget.breakdown.map((row) => (
              <tr key={row.phase} className="border-b last:border-0">
                <td className="px-4 py-2 font-medium">{row.phase}</td>
                <td className="px-4 py-2 text-muted-foreground">
                  {budget.currency} {row.low.toLocaleString()}
                </td>
                <td className="px-4 py-2 text-muted-foreground">
                  {budget.currency} {row.high.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
