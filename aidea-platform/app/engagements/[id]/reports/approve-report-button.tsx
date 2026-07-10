'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';

export function ApproveReportButton({ engagementId, reportId }: { engagementId: string; reportId: string }) {
  const router = useRouter();
  const [isApproving, setIsApproving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleApprove() {
    setIsApproving(true);
    setError(null);
    try {
      const res = await fetch(`/api/engagements/${engagementId}/reports/${reportId}/approve`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Failed to approve report');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve report');
    } finally {
      setIsApproving(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button onClick={handleApprove} disabled={isApproving} variant="outline">
        {isApproving ? 'Approving...' : 'Approve for Export'}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
