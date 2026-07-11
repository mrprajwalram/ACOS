import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/engagement/empty-state';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { hotspotService } from '@/modules/hotspots-whitespaces/service/hotspot-service';
import { HotspotHeatmap } from '@/modules/hotspots-whitespaces/ui/hotspot-heatmap';
import { WhitespaceMap } from '@/modules/hotspots-whitespaces/ui/whitespace-map';

import { RegenerateHotspotsButton } from './regenerate-hotspots-button';

type PageProps = { params: Promise<{ id: string }> };

export default async function HotspotsPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const analysis = await hotspotService.getLatestAnalysis(id, ctx.tenantId);

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[
          { label: 'Engagements', href: '/engagements' },
          { label: engagement.name, href: `/engagements/${id}` },
          { label: 'Hotspots & Whitespaces' },
        ]}
      />
      <PageHeader
        title="Hotspots & Whitespaces"
        subtitle="Value leakage hotspots and growth whitespace map"
        actions={<RegenerateHotspotsButton engagementId={id} />}
      />
      {analysis ? (
        <div className="space-y-6">
          {analysis.artifactStatus !== 'APPROVED' ? (
            <Badge variant="outline">Draft — AI-generated, not yet expert-reviewed</Badge>
          ) : null}
          <HotspotHeatmap heatmap={analysis.heatmap} hotspots={analysis.hotspots} />
          <div className="space-y-3">
            <h3 className="font-semibold">Hotspots</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {analysis.hotspots.map((h) => (
                <Card key={h.name}>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center justify-between text-sm font-medium">
                      <span>{h.name}</span>
                      <Badge variant={h.severity === 'high' ? 'destructive' : h.severity === 'medium' ? 'secondary' : 'outline'}>
                        {h.severity}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">{h.valueLeakage}</CardContent>
                </Card>
              ))}
            </div>
          </div>
          <WhitespaceMap whitespaces={analysis.whitespaces} />
        </div>
      ) : (
        <EmptyState message="Validate at least one use case, then generate hotspots to see value leakage and growth opportunities" />
      )}
    </div>
  );
}
