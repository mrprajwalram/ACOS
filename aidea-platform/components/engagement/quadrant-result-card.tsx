import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function QuadrantResultCard({
  frameworkName,
  quadrantName,
  xScore,
  yScore,
}: {
  frameworkName: string;
  quadrantName: string;
  xScore: number;
  yScore: number;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{frameworkName}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        <Badge>{quadrantName}</Badge>
        <p className="text-xs text-muted-foreground">
          x={xScore.toFixed(0)}, y={yScore.toFixed(0)}
        </p>
      </CardContent>
    </Card>
  );
}
