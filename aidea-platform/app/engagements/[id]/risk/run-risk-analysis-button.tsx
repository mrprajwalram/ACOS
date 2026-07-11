'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';

export function RunRiskAnalysisButton({ engagementId }: { engagementId: string }) {
  const router = useRouter();
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRun() {
    setIsRunning(true);
    setError(null);
    try {
      const res = await fetch(`/api/engagements/${engagementId}/risk-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Failed to run risk analysis');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run risk analysis');
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button onClick={handleRun} disabled={isRunning}>
        {isRunning ? 'Running...' : 'Run Risk Analysis'}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
