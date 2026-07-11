'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import type { CalculatorTemplate } from '../domain/types';

type UseCaseOption = { id: string; title: string };

/**
 * Plain useState + type-switch, matching `survey-runner.tsx`'s existing dynamic-form
 * convention rather than introducing `react-hook-form` (installed but unused elsewhere).
 */
export function CalculatorForm({
  templates,
  useCases,
}: {
  templates: CalculatorTemplate[];
  useCases: UseCaseOption[];
}) {
  const router = useRouter();
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '');
  const [useCaseId, setUseCaseId] = useState<string>(useCases[0]?.id ?? '');
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const template = templates.find((t) => t.id === templateId);

  const preview = useMemo(() => {
    if (!template) return null;
    const missing = Object.entries(template.inputsSchema).some(
      ([key, field]) => field.required && !values[key] && typeof field.default !== 'number',
    );
    if (missing) return null;
    return 'Ready to generate — outputs will be calculated server-side.';
  }, [template, values]);

  async function handleSubmit() {
    if (!template || !useCaseId) return;
    setSubmitting(true);
    setError(null);
    try {
      const assumptions = Object.fromEntries(
        Object.entries(values).map(([key, value]) => [key, value === '' ? undefined : Number(value)]),
      );
      const res = await fetch(`/api/use-cases/${useCaseId}/business-case`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ calculatorTemplateId: templateId, assumptions, currency: 'USD' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Failed to generate business case');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate business case');
    } finally {
      setSubmitting(false);
    }
  }

  if (!template) {
    return <p className="text-sm text-muted-foreground">No calculator templates available yet.</p>;
  }

  if (useCases.length === 0) {
    return <p className="text-sm text-muted-foreground">Discover use cases first before generating a business case.</p>;
  }

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label>Calculator Template</Label>
          <Select value={templateId} onValueChange={setTemplateId}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {templates.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Use Case</Label>
          <Select value={useCaseId} onValueChange={setUseCaseId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a use case" />
            </SelectTrigger>
            <SelectContent>
              {useCases.map((uc) => (
                <SelectItem key={uc.id} value={uc.id}>
                  {uc.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {Object.entries(template.inputsSchema).map(([key, field]) => (
          <div key={key} className="space-y-1">
            <Label className="text-xs">
              {field.label}
              {field.required ? ' *' : ''}
            </Label>
            {field.type === 'enum' ? (
              <Select value={values[key] ?? ''} onValueChange={(v) => setValues((prev) => ({ ...prev, [key]: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {(field.options ?? []).map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                type="number"
                min={field.min}
                max={field.max}
                placeholder={field.default !== undefined ? String(field.default) : undefined}
                value={values[key] ?? ''}
                onChange={(e) => setValues((prev) => ({ ...prev, [key]: e.target.value }))}
              />
            )}
          </div>
        ))}
      </div>

      {preview ? <p className="text-xs text-muted-foreground">{preview}</p> : null}

      <Button onClick={handleSubmit} disabled={submitting}>
        {submitting ? 'Generating...' : 'Generate Business Case'}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
