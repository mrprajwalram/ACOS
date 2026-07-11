import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

import type { Engagement } from '../domain/types';

export type ArtifactCardState = {
  key: string;
  title: string;
  description: string;
  href: string;
  enabled: boolean;
  disabledReason?: string;
  badge?: string;
};

export function EngagementDetail({
  engagement,
  client,
  cards,
}: {
  engagement: Engagement;
  client: { name: string; industry: string };
  cards: ArtifactCardState[];
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{engagement.name}</h1>
          <p className="text-muted-foreground">
            {client.name} · {client.industry.replaceAll('_', ' ')}
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline">{engagement.status.replaceAll('_', ' ')}</Badge>
          <Badge>{engagement.currentPhase.replaceAll('_', ' ')}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) =>
          card.enabled ? (
            <Link key={card.key} href={card.href}>
              <Card className="h-full transition-colors hover:border-brand/50">
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                  <CardTitle className="text-base">{card.title}</CardTitle>
                  {card.badge ? <Badge variant="outline" className="border-green-500/50 text-green-700">{card.badge}</Badge> : null}
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">{card.description}</CardContent>
              </Card>
            </Link>
          ) : (
            <Card key={card.key} className={cn('h-full pointer-events-none opacity-50')} aria-disabled>
              <CardHeader>
                <CardTitle className="text-base">{card.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {card.disabledReason ?? card.description}
              </CardContent>
            </Card>
          ),
        )}
      </div>
    </div>
  );
}
