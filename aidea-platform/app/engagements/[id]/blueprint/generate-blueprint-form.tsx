'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type UseCaseOption = { id: string; title: string };

const HORIZON_OPTIONS = [12, 24, 36] as const;

export function GenerateBlueprintForm({ engagementId, useCases }: { engagementId: string; useCases: UseCaseOption[] }) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [timeHorizonMonths, setTimeHorizonMonths] = useState<number>(36);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  }

  async function handleSubmit() {
    if (selectedIds.length === 0) {
      setError('Select at least one use case first');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/engagements/${engagementId}/blueprint`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selectedUseCaseIds: selectedIds, timeHorizonMonths }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Failed to generate blueprint');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate blueprint');
    } finally {
      setSubmitting(false);
    }
  }

  if (useCases.length === 0) {
    return <p className="text-sm text-muted-foreground">Discover and prioritize use cases first.</p>;
  }

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div>
        <Label className="text-xs">Use Cases</Label>
        <div className="mt-1 space-y-1">
          {useCases.map((uc) => (
            <label key={uc.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={selectedIds.includes(uc.id)} onChange={() => toggle(uc.id)} />
              {uc.title}
            </label>
          ))}
        </div>
      </div>
      <div className="max-w-xs space-y-1">
        <Label className="text-xs">Time Horizon</Label>
        <Select value={String(timeHorizonMonths)} onValueChange={(v) => setTimeHorizonMonths(Number(v))}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {HORIZON_OPTIONS.map((months) => (
              <SelectItem key={months} value={String(months)}>
                {months} months
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button onClick={handleSubmit} disabled={submitting}>
        {submitting ? 'Generating...' : 'Generate Blueprint'}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
