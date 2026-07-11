import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Whitespace } from '../domain/types';

const RELEVANCE_VARIANT: Record<Whitespace['strategicRelevance'], 'default' | 'secondary' | 'outline'> = {
  high: 'default',
  medium: 'secondary',
  low: 'outline',
};

export function WhitespaceMap({ whitespaces }: { whitespaces: Whitespace[] }) {
  if (whitespaces.length === 0) return null;

  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Whitespace Opportunities</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {whitespaces.map((w) => (
          <Card key={w.name}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm font-medium">
                <span>{w.name}</span>
                <Badge variant={RELEVANCE_VARIANT[w.strategicRelevance]}>{w.strategicRelevance}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{w.growthAngle}</CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
