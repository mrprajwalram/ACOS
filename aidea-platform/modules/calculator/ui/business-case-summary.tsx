import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { BusinessCase } from '../domain/types';

export function BusinessCaseSummary({ businessCase }: { businessCase: BusinessCase }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-base">
          <span>Business Case</span>
          <Badge variant="outline">{Math.round(businessCase.confidenceLevel * 100)}% confidence</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-muted-foreground">Investment</p>
            <p className="text-lg font-semibold">
              {businessCase.currency} {businessCase.investmentLow?.toLocaleString() ?? '—'}–
              {businessCase.investmentHigh?.toLocaleString() ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Benefit</p>
            <p className="text-lg font-semibold">
              {businessCase.currency} {businessCase.benefitLow?.toLocaleString() ?? '—'}–
              {businessCase.benefitHigh?.toLocaleString() ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Payback</p>
            <p className="text-lg font-semibold">
              {businessCase.paybackLowMonths ?? '—'}–{businessCase.paybackHighMonths ?? '—'} mo
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Status</p>
            <Badge>{businessCase.status.replaceAll('_', ' ')}</Badge>
          </div>
        </div>

        {businessCase.assumptionsJson.length > 0 ? (
          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">Assumptions</p>
            <ul className="list-inside list-disc text-sm text-muted-foreground">
              {businessCase.assumptionsJson.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {businessCase.narrative ? (
          <div className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">{businessCase.narrative}</div>
        ) : null}
      </CardContent>
    </Card>
  );
}
