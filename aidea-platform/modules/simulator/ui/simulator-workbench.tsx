'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { RoadmapItem } from '@/modules/blueprint/domain/types';

import type { SimulationScenario, SimulationUpliftResult } from '../domain/types';
import { BeforeAfterMaturity } from './before-after-maturity';
import { OrgImpactPanel } from './org-impact-panel';
import { OutcomeProjectionPanel } from './outcome-projection-panel';
import { RoadmapItemSelector } from './roadmap-item-selector';

export function SimulatorWorkbench({
  engagementId,
  roadmapItems,
  scenarios,
}: {
  engagementId: string;
  roadmapItems: RoadmapItem[];
  scenarios: SimulationScenario[];
}) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [scenarioName, setScenarioName] = useState('Scenario 1');
  const [preview, setPreview] = useState<SimulationUpliftResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedIds.length === 0) {
      setPreview(null);
      return;
    }
    const controller = new AbortController();
    fetch(`/api/engagements/${engagementId}/simulation-scenarios/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selectedInitiativeIds: selectedIds }),
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((d) => setPreview(d.data?.upliftResult ?? null))
      .catch(() => {
        /* aborted or transient network error — next selection change retries */
      });
    return () => controller.abort();
  }, [selectedIds, engagementId]);

  function toggle(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/engagements/${engagementId}/simulation-scenarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: scenarioName, selectedInitiativeIds: selectedIds }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Failed to save scenario');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save scenario');
    } finally {
      setSaving(false);
    }
  }

  const latestScenario = scenarios[0];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <h2 className="font-semibold">Select Initiatives</h2>
          <RoadmapItemSelector items={roadmapItems} selectedIds={selectedIds} onToggle={toggle} />
          <div className="max-w-xs space-y-1">
            <Label className="text-xs">Scenario Name</Label>
            <Input value={scenarioName} onChange={(e) => setScenarioName(e.target.value)} />
          </div>
          <Button onClick={handleSave} disabled={selectedIds.length === 0 || saving}>
            {saving ? 'Saving...' : 'Save Scenario'}
          </Button>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <div className="space-y-4">
          <h2 className="font-semibold">Projected Impact</h2>
          {preview ? (
            <BeforeAfterMaturity
              scoreBefore={preview.maturityScoreBefore}
              bandBefore={preview.maturityBandBefore}
              scoreAfter={preview.maturityScoreAfter}
              bandAfter={preview.maturityBandAfter}
              dimensionUplift={preview.dimensionUpliftJson}
            />
          ) : (
            <p className="text-muted-foreground">Select initiatives to see projected impact.</p>
          )}
        </div>
      </div>

      {latestScenario ? (
        <div className="space-y-4">
          <h2 className="font-semibold">Latest Scenario: {latestScenario.name}</h2>
          <OrgImpactPanel
            operatingModelChanges={latestScenario.operatingModelChangesJson}
            risksReduced={latestScenario.risksReducedJson}
          />
          <OutcomeProjectionPanel outcomes={latestScenario.expectedOutcomesJson} />
        </div>
      ) : null}
    </div>
  );
}
