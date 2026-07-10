import { QuadrantResultCard } from '@/components/engagement/quadrant-result-card';
import { EmptyState } from '@/components/engagement/empty-state';

import type { QuadrantPlacement } from '../domain/types';

export function FrameworkResultsGrid({ results }: { results: QuadrantPlacement[] }) {
  if (results.length === 0) {
    return <EmptyState message="No framework results yet — calculate a maturity score first" />;
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {results.map((r) => (
        <QuadrantResultCard
          key={r.frameworkId}
          frameworkName={r.frameworkName}
          quadrantName={r.quadrantName}
          xScore={r.xScore}
          yScore={r.yScore}
        />
      ))}
    </div>
  );
}
