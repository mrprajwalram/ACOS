import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export type EngagementSummary = {
  id: string;
  name: string;
  status: string;
  currentPhase: string;
  updatedAt: Date | string;
};

const STATUS_VARIANT: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  DRAFT: 'secondary',
  ACTIVE: 'default',
  ASSESSMENT_IN_PROGRESS: 'default',
  ANALYSIS_IN_PROGRESS: 'default',
  REVIEW_IN_PROGRESS: 'outline',
  APPROVED: 'default',
  CLOSED: 'secondary',
  ARCHIVED: 'secondary',
};

export function EngagementSummaryGrid({ engagements }: { engagements: EngagementSummary[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {engagements.map((engagement) => (
        <Link key={engagement.id} href={`/engagements/${engagement.id}`}>
          <Card className="h-full transition-colors hover:border-brand/50">
            <CardHeader className="flex flex-row items-start justify-between space-y-0">
              <CardTitle className="text-base font-semibold">{engagement.name}</CardTitle>
              <Badge variant={STATUS_VARIANT[engagement.status] ?? 'outline'}>
                {engagement.status.replaceAll('_', ' ')}
              </Badge>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Phase: {engagement.currentPhase.replaceAll('_', ' ')}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                Updated {new Date(engagement.updatedAt).toLocaleDateString()}
              </p>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
