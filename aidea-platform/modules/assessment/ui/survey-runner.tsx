'use client';

import { useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';

import { EvidenceUploader } from './evidence-uploader';

type SurveyQuestion = {
  id: string;
  questionText: string;
  questionType: string;
  options: string[] | null;
  guidanceText: string | null;
  evidenceRequired: boolean;
};

type AnswerState = Record<string, { rawResponse: unknown; comment?: string; evidenceRefs: string[] }>;

type Guidance = { clarification: string; example_answer: string };

const PAGE_SIZE = 5;

export function SurveyRunner({
  engagementId,
  runId,
  onComplete,
}: {
  engagementId: string;
  runId: string;
  onComplete: () => void;
}) {
  const [questions, setQuestions] = useState<SurveyQuestion[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [persona, setPersona] = useState('OTHER');
  const [answers, setAnswers] = useState<AnswerState>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guidance, setGuidance] = useState<Record<string, Guidance>>({});
  const [guidanceLoading, setGuidanceLoading] = useState<string | null>(null);

  const loadPage = useCallback(async (targetPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/assessment-runs/${runId}/questions?page=${targetPage}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Failed to load questions');
      setQuestions(json.data.questions);
      setTotalPages(json.data.totalPages);
      setPage(json.data.currentPage);
      setPersona(json.data.persona ?? 'OTHER');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load questions');
    } finally {
      setLoading(false);
    }
  }, [runId]);

  async function getGuidance(q: SurveyQuestion) {
    setGuidanceLoading(q.id);
    try {
      const res = await fetch('/api/agents/assessment-guidance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          run_id: runId,
          persona,
          question_text: q.questionText,
          question_type: q.questionType,
          guidance_text: q.guidanceText ?? undefined,
          previous_response: answers[q.id]?.rawResponse,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Failed to get guidance');
      setGuidance((prev) => ({ ...prev, [q.id]: json.data.result }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get guidance');
    } finally {
      setGuidanceLoading(null);
    }
  }

  useEffect(() => {
    void loadPage(1);
  }, [loadPage]);

  function setAnswer(questionId: string, patch: Partial<AnswerState[string]>) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { rawResponse: null, evidenceRefs: [], ...prev[questionId], ...patch },
    }));
  }

  async function persist(submit: boolean) {
    setSaving(true);
    setError(null);
    try {
      const responses = questions
        .filter((q) => answers[q.id])
        .map((q) => ({
          questionId: q.id,
          rawResponse: answers[q.id]!.rawResponse,
          comment: answers[q.id]!.comment,
          evidenceRefs: answers[q.id]!.evidenceRefs,
        }));
      if (responses.length === 0) return true;

      const res = await fetch(`/api/assessment-runs/${runId}/responses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ responses, submit }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Failed to save responses');
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save responses');
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleNext() {
    const ok = await persist(false);
    if (!ok) return;
    if (page < totalPages) {
      await loadPage(page + 1);
    } else {
      setConfirmOpen(true);
    }
  }

  async function handleConfirmSubmit() {
    const ok = await persist(true);
    setConfirmOpen(false);
    if (ok) onComplete();
  }

  const completedQuestions = Object.keys(answers).length;
  const progressPct = questions.length > 0 ? Math.round((completedQuestions / (totalPages * PAGE_SIZE)) * 100) : 0;

  return (
    <div className="max-w-2xl space-y-6" data-engagement={engagementId}>
      <div className="space-y-1">
        <Progress value={Math.min(progressPct, 100)} />
        <p className="text-xs text-muted-foreground">
          Page {page} of {totalPages}
        </p>
      </div>

      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading questions…</p>
      ) : (
        <div className="space-y-6">
          {questions.map((q) => (
            <div key={q.id} className="space-y-2 rounded-lg border p-4">
              <Label className="text-base">{q.questionText}</Label>
              {q.guidanceText ? <p className="text-xs text-muted-foreground">{q.guidanceText}</p> : null}

              <div>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  disabled={guidanceLoading === q.id}
                  onClick={() => void getGuidance(q)}
                >
                  {guidanceLoading === q.id ? 'Getting guidance…' : 'Get AI guidance'}
                </Button>
              </div>
              {guidance[q.id] ? (
                <div className="rounded-md bg-muted p-3 text-xs">
                  <p>{guidance[q.id]!.clarification}</p>
                  <p className="mt-1 italic text-muted-foreground">
                    Example: {guidance[q.id]!.example_answer}
                  </p>
                </div>
              ) : null}

              {q.questionType === 'LIKERT_1_5' ? (
                <RadioGroup
                  value={String(answers[q.id]?.rawResponse ?? '')}
                  onValueChange={(v) => setAnswer(q.id, { rawResponse: Number(v) })}
                  className="flex gap-4"
                >
                  {[1, 2, 3, 4, 5].map((v) => (
                    <div key={v} className="flex items-center gap-1">
                      <RadioGroupItem value={String(v)} id={`${q.id}-${v}`} />
                      <Label htmlFor={`${q.id}-${v}`}>{v}</Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : q.questionType === 'SINGLE_SELECT' ? (
                <RadioGroup
                  value={String(answers[q.id]?.rawResponse ?? '')}
                  onValueChange={(v) => setAnswer(q.id, { rawResponse: v })}
                >
                  {(q.options ?? []).map((opt) => (
                    <div key={opt} className="flex items-center gap-2">
                      <RadioGroupItem value={opt} id={`${q.id}-${opt}`} />
                      <Label htmlFor={`${q.id}-${opt}`}>{opt}</Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : q.questionType === 'MULTI_SELECT' ? (
                <div className="space-y-1">
                  {(q.options ?? []).map((opt) => {
                    const selected = Array.isArray(answers[q.id]?.rawResponse)
                      ? (answers[q.id]!.rawResponse as string[])
                      : [];
                    return (
                      <label key={opt} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={selected.includes(opt)}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...selected, opt]
                              : selected.filter((s) => s !== opt);
                            setAnswer(q.id, { rawResponse: next });
                          }}
                        />
                        {opt}
                      </label>
                    );
                  })}
                </div>
              ) : q.questionType === 'NUMERIC' ? (
                <Input
                  type="number"
                  value={(answers[q.id]?.rawResponse as number | string) ?? ''}
                  onChange={(e) => setAnswer(q.id, { rawResponse: Number(e.target.value) })}
                />
              ) : (
                <Textarea
                  value={(answers[q.id]?.rawResponse as string) ?? ''}
                  onChange={(e) => setAnswer(q.id, { rawResponse: e.target.value })}
                />
              )}

              {q.evidenceRequired ? (
                <EvidenceUploader
                  engagementId={engagementId}
                  evidenceRefs={answers[q.id]?.evidenceRefs ?? []}
                  onChange={(refs) => setAnswer(q.id, { evidenceRefs: refs })}
                />
              ) : null}
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <Button variant="outline" disabled={page <= 1 || saving} onClick={() => void loadPage(page - 1)}>
          Previous
        </Button>
        <Button disabled={saving || loading} onClick={() => void handleNext()}>
          {saving ? 'Saving…' : page < totalPages ? 'Save & Next' : 'Review & Submit'}
        </Button>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit assessment?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Once submitted you will not be able to change your answers. Make sure every question has been answered.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void handleConfirmSubmit()} disabled={saving}>
              {saving ? 'Submitting…' : 'Submit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
