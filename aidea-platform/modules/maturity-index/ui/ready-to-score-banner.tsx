import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function ReadyToScoreBanner({ engagementId }: { engagementId: string }) {
  return (
    <Card className="border-green-400/40 bg-green-50 dark:bg-green-950">
      <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
        <div>
          <p className="font-medium text-green-900 dark:text-green-200">Ready to score</p>
          <p className="text-sm text-green-800/80 dark:text-green-300/80">
            An assessment run has been submitted — calculate the maturity score to unlock the rest of the workflow.
          </p>
        </div>
        <Button asChild variant="outline" className="border-green-500/50">
          <Link href={`/engagements/${engagementId}/maturity`}>Calculate Maturity Score</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
