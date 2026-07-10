'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const REPORT_TYPES = ['MATURITY', 'OPPORTUNITY', 'BLUEPRINT', 'EXECUTIVE', 'RISK'] as const;

export function GenerateReportButton({
  engagementId,
  approvedArtifactIds,
}: {
  engagementId: string;
  approvedArtifactIds: string[];
}) {
  const router = useRouter();
  const [reportType, setReportType] = useState<(typeof REPORT_TYPES)[number]>('EXECUTIVE');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await fetch(`/api/engagements/${engagementId}/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportType, artifactIds: approvedArtifactIds }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Failed to generate report');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  }

  if (approvedArtifactIds.length === 0) {
    return <p className="text-sm text-muted-foreground">Approve at least one AI artifact before generating a report.</p>;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={reportType} onValueChange={(v) => setReportType(v as typeof reportType)}>
        <SelectTrigger className="w-56">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {REPORT_TYPES.map((t) => (
            <SelectItem key={t} value={t}>
              {t}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button onClick={handleGenerate} disabled={isGenerating}>
        {isGenerating ? 'Generating...' : 'Generate Report'}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
