import { Badge } from '@/components/ui/badge';

import type { RiskOfInactionResult } from '../domain/types';

const SEVERITY_VARIANT: Record<'low' | 'medium' | 'high', 'outline' | 'secondary' | 'destructive'> = {
  low: 'outline',
  medium: 'secondary',
  high: 'destructive',
};

export function RiskOfInactionView({ result }: { result: RiskOfInactionResult }) {
  return (
    <div className="space-y-6">
      {result.riskSummary ? (
        <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">{result.riskSummary}</div>
      ) : null}

      <div className="space-y-3">
        <h3 className="font-semibold">Risk Categories</h3>
        <div className="rounded-md border">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Category</th>
                <th className="px-4 py-2 text-left font-medium">Severity</th>
                <th className="px-4 py-2 text-left font-medium">Rationale</th>
              </tr>
            </thead>
            <tbody>
              {result.riskCategories.map((c) => (
                <tr key={c.category} className="border-b last:border-0">
                  <td className="px-4 py-2 font-medium capitalize">{c.category}</td>
                  <td className="px-4 py-2">
                    <Badge variant={SEVERITY_VARIANT[c.severity]}>{c.severity}</Badge>
                  </td>
                  <td className="px-4 py-2 text-muted-foreground">{c.rationale}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {result.partialTransformationRisks.length > 0 ? (
        <div className="space-y-2">
          <h3 className="font-semibold">Partial Transformation Risks</h3>
          <ul className="list-inside list-disc text-sm text-muted-foreground">
            {result.partialTransformationRisks.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
