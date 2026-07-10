'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type Template = { id: string; name: string };

export function LaunchAssessmentButton({
  engagementId,
  templates,
  stakeholderIds,
}: {
  engagementId: string;
  templates: Template[];
  stakeholderIds: string[];
}) {
  const router = useRouter();
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '');
  const [isLaunching, setIsLaunching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLaunch() {
    if (!templateId || stakeholderIds.length === 0) return;
    setIsLaunching(true);
    setError(null);
    try {
      const res = await fetch(`/api/engagements/${engagementId}/assessment-runs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assessmentTemplateId: templateId, stakeholderIds }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Failed to launch assessment');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to launch assessment');
    } finally {
      setIsLaunching(false);
    }
  }

  if (templates.length === 0) {
    return <p className="text-sm text-muted-foreground">No assessment templates available yet.</p>;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={templateId} onValueChange={setTemplateId}>
        <SelectTrigger className="w-64">
          <SelectValue placeholder="Select a template" />
        </SelectTrigger>
        <SelectContent>
          {templates.map((t) => (
            <SelectItem key={t.id} value={t.id}>
              {t.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button onClick={handleLaunch} disabled={isLaunching || stakeholderIds.length === 0}>
        {isLaunching ? 'Launching...' : 'Launch Assessment'}
      </Button>
      {stakeholderIds.length === 0 && (
        <p className="text-sm text-muted-foreground">Add stakeholders before launching an assessment.</p>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
