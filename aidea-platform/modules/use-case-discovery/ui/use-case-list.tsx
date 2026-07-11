'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/engagement/empty-state';

import type { UseCase } from '../domain/types';

export function UseCaseList({ useCases }: { useCases: UseCase[] }) {
  const router = useRouter();
  const [stageFilter, setStageFilter] = useState('ALL');
  const [pendingId, setPendingId] = useState<string | null>(null);

  const stages = useMemo(() => ['ALL', ...new Set(useCases.map((uc) => uc.valueChainStage))], [useCases]);
  const filtered = useCases.filter((uc) => stageFilter === 'ALL' || uc.valueChainStage === stageFilter);

  async function handleValidate(id: string, status: 'VALIDATED' | 'REJECTED') {
    setPendingId(id);
    try {
      const res = await fetch(`/api/use-cases/${id}/validate`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed to update use case');
      router.refresh();
    } finally {
      setPendingId(null);
    }
  }

  if (useCases.length === 0) {
    return <EmptyState message="No use cases yet — generate a portfolio to get started" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {stages.map((stage) => (
          <Button
            key={stage}
            size="sm"
            variant={stageFilter === stage ? 'default' : 'outline'}
            onClick={() => setStageFilter(stage)}
          >
            {stage.replaceAll('_', ' ')}
          </Button>
        ))}
      </div>

      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="px-4 py-2 text-left font-medium">Title</th>
              <th className="px-4 py-2 text-left font-medium">Business Function</th>
              <th className="px-4 py-2 text-left font-medium">AI Pattern</th>
              <th className="px-4 py-2 text-left font-medium">Value Driver</th>
              <th className="px-4 py-2 text-left font-medium">Complexity</th>
              <th className="px-4 py-2 text-left font-medium">Status</th>
              <th className="px-4 py-2 text-left font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((uc) => (
              <tr key={uc.id} className="border-b last:border-0 hover:bg-muted/30">
                <td className="px-4 py-2 font-medium">{uc.title}</td>
                <td className="px-4 py-2 text-muted-foreground">{uc.businessFunction}</td>
                <td className="px-4 py-2">
                  <Badge variant="outline">{uc.aiPattern.replaceAll('_', ' ')}</Badge>
                </td>
                <td className="px-4 py-2 text-muted-foreground">{uc.valueDriver.replaceAll('_', ' ')}</td>
                <td className="px-4 py-2">
                  <Badge variant="secondary">{uc.complexity}</Badge>
                </td>
                <td className="px-4 py-2">
                  <Badge variant={uc.status === 'VALIDATED' ? 'default' : uc.status === 'REJECTED' ? 'destructive' : 'outline'}>
                    {uc.status.replaceAll('_', ' ')}
                  </Badge>
                </td>
                <td className="px-4 py-2">
                  {uc.status === 'GENERATED' ? (
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={pendingId === uc.id}
                        onClick={() => handleValidate(uc.id, 'VALIDATED')}
                      >
                        Validate
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={pendingId === uc.id}
                        onClick={() => handleValidate(uc.id, 'REJECTED')}
                      >
                        Reject
                      </Button>
                    </div>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">No use cases match this filter.</p>
        ) : null}
      </div>
    </div>
  );
}
