'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/engagement/empty-state';
import type { EngagementSummary } from '@/components/engagement/engagement-summary-grid';

export function EngagementList({ engagements }: { engagements: EngagementSummary[] }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const statuses = useMemo(() => ['ALL', ...new Set(engagements.map((e) => e.status))], [engagements]);

  const filtered = engagements.filter((e) => {
    const matchesQuery = e.name.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || e.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  if (engagements.length === 0) {
    return <EmptyState message="No engagements yet" action={{ label: 'Create Engagement', href: '/engagements/new' }} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search engagements..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="max-w-xs"
        />
        {statuses.map((status) => (
          <Button
            key={status}
            size="sm"
            variant={statusFilter === status ? 'default' : 'outline'}
            onClick={() => setStatusFilter(status)}
          >
            {status.replaceAll('_', ' ')}
          </Button>
        ))}
      </div>

      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="px-4 py-2 text-left font-medium">Name</th>
              <th className="px-4 py-2 text-left font-medium">Status</th>
              <th className="px-4 py-2 text-left font-medium">Phase</th>
              <th className="px-4 py-2 text-left font-medium">Updated</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((engagement) => (
              <tr key={engagement.id} className="border-b last:border-0 hover:bg-muted/30">
                <td className="px-4 py-2">
                  <Link href={`/engagements/${engagement.id}`} className="font-medium text-brand hover:underline">
                    {engagement.name}
                  </Link>
                </td>
                <td className="px-4 py-2">
                  <Badge variant="outline">{engagement.status.replaceAll('_', ' ')}</Badge>
                </td>
                <td className="px-4 py-2 text-muted-foreground">{engagement.currentPhase.replaceAll('_', ' ')}</td>
                <td className="px-4 py-2 text-muted-foreground">
                  {new Date(engagement.updatedAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">No engagements match your filters.</p>
        ) : null}
      </div>
    </div>
  );
}
