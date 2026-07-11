import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Blueprint } from '../domain/types';

export function BlueprintEditor({ blueprint }: { blueprint: Blueprint }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-base">
          <span>{blueprint.title}</span>
          <Badge>{blueprint.status.replaceAll('_', ' ')}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {blueprint.executiveSummary ? (
          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">Governance Model</p>
            <p className="text-sm text-muted-foreground">{blueprint.executiveSummary}</p>
          </div>
        ) : null}
        {blueprint.kpisJson.length > 0 ? (
          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">KPIs</p>
            <ul className="list-inside list-disc text-sm text-muted-foreground">
              {blueprint.kpisJson.map((kpi) => (
                <li key={kpi}>{kpi}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
