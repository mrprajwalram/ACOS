import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function OrgImpactPanel({
  operatingModelChanges,
  risksReduced,
}: {
  operatingModelChanges: string[];
  risksReduced: string[];
}) {
  if (operatingModelChanges.length === 0 && risksReduced.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Operating Model Changes</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-inside list-disc text-sm text-muted-foreground">
            {operatingModelChanges.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Risks Reduced</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-inside list-disc text-sm text-muted-foreground">
            {risksReduced.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
