import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const STATUS_LABEL: Record<string, string> = {
  CREATED: 'Not started',
  IN_PROGRESS: 'In progress',
  SUBMITTED: 'Submitted',
  SCORED: 'Scored',
  ARCHIVED: 'Archived',
};

export type AssessmentRunCardData = {
  id: string;
  templateName: string;
  status: string;
  submittedCount: number;
  totalStakeholders: number;
  launchedAt: Date | string | null;
};

export function AssessmentRunCard({ run, href }: { run: AssessmentRunCardData; href: string }) {
  return (
    <Link href={href}>
      <Card className="h-full transition-colors hover:border-brand/50">
        <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
          <CardTitle className="text-base">{run.templateName}</CardTitle>
          <Badge variant={run.status === 'SUBMITTED' || run.status === 'SCORED' ? 'default' : 'secondary'}>
            {STATUS_LABEL[run.status] ?? run.status}
          </Badge>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {run.totalStakeholders > 0
            ? `${run.submittedCount}/${run.totalStakeholders} stakeholders submitted`
            : 'No stakeholders required yet'}
          {run.launchedAt ? ` · launched ${new Date(run.launchedAt).toLocaleDateString()}` : null}
        </CardContent>
      </Card>
    </Link>
  );
}
