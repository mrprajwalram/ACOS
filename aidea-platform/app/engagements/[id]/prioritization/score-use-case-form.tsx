'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

const CRITERIA: { key: string; label: string }[] = [
  { key: 'businessValue', label: 'Business Value' },
  { key: 'revenueImpact', label: 'Revenue Impact' },
  { key: 'costReduction', label: 'Cost Reduction' },
  { key: 'marginImprovement', label: 'Margin Improvement' },
  { key: 'customerImpact', label: 'Customer Impact' },
  { key: 'strategicImportance', label: 'Strategic Importance' },
  { key: 'dataReadiness', label: 'Data Readiness' },
  { key: 'techReadiness', label: 'Tech Readiness' },
  { key: 'executionComplexity', label: 'Execution Complexity (lower is better)' },
  { key: 'risk', label: 'Risk (lower is better)' },
  { key: 'timeToValue', label: 'Time to Value' },
];

export function ScoreUseCaseForm({ useCaseId, title }: { useCaseId: string; title: string }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, number>>(
    Object.fromEntries(CRITERIA.map((c) => [c.key, 5])),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/use-cases/${useCaseId}/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Failed to score use case');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to score use case');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <h4 className="font-medium">{title}</h4>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {CRITERIA.map((c) => (
          <div key={c.key} className="space-y-1">
            <div className="flex items-center justify-between">
              <Label className="text-xs">{c.label}</Label>
              <span className="text-xs text-muted-foreground">{values[c.key]}</span>
            </div>
            <Slider
              min={1}
              max={10}
              step={1}
              value={[values[c.key] ?? 5]}
              onValueChange={([v]) => setValues((prev) => ({ ...prev, [c.key]: v ?? 5 }))}
            />
          </div>
        ))}
      </div>
      <Button size="sm" onClick={handleSubmit} disabled={saving}>
        {saving ? 'Saving...' : 'Save Score'}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
