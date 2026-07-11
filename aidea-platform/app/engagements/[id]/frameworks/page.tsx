import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/engagement/empty-state';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { frameworkRepository } from '@/modules/framework-library/repository/framework-repository';
import { evaluateMissingFrameworks } from '@/modules/framework-library/service/framework-result-service';
import { FrameworkResultsGrid } from '@/modules/framework-library/ui/framework-results-grid';
import type { QuadrantPlacement } from '@/modules/framework-library/domain/types';
import { getFrameworkById } from '@/modules/knowledge-repository/service/content-service';
import { maturityRepository } from '@/modules/maturity-index/repository/maturity-repository';

type PageProps = { params: Promise<{ id: string }> };

export default async function FrameworksPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const hasMaturityScore = Boolean(await maturityRepository.getLatestMaturityScore(id, ctx.tenantId));

  if (hasMaturityScore) {
    // Best-effort — a slow/failed Bedrock-adjacent call should never break page load.
    // (evaluateFramework itself is deterministic/no-AI, but keep this resilient anyway.)
    try {
      await evaluateMissingFrameworks(id, ctx);
    } catch (err) {
      console.error('[FrameworksPage] Auto-evaluation failed:', err);
    }
  }

  const resultRows = await frameworkRepository.getFrameworkResultsForEngagement(id, ctx.tenantId);

  const results: QuadrantPlacement[] = (
    await Promise.all(
      resultRows.map(async (row) => {
        const framework = await getFrameworkById(row.frameworkId);
        return {
          frameworkId: row.frameworkId,
          frameworkName: framework?.name ?? row.frameworkId,
          xAxisName: framework?.xAxisName ?? '',
          yAxisName: framework?.yAxisName ?? '',
          xScore: row.xScore,
          yScore: row.yScore,
          quadrantName: row.quadrant,
          interpretation: row.interpretation,
          recommendedActions: framework?.quadrantRules.find((q) => q.name === row.quadrant)?.recommendedActions ?? [],
        };
      }),
    )
  ).filter((r): r is QuadrantPlacement => Boolean(r));

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[
          { label: 'Engagements', href: '/engagements' },
          { label: engagement.name, href: `/engagements/${id}` },
          { label: 'Frameworks' },
        ]}
      />
      <PageHeader title="Frameworks" subtitle="2x2 strategic framework placements" />
      {!hasMaturityScore ? (
        <EmptyState message="Calculate a maturity score before evaluating frameworks" />
      ) : (
        <FrameworkResultsGrid results={results} />
      )}
    </div>
  );
}
