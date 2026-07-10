'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';

import { SurveyRunner } from '@/modules/assessment/ui/survey-runner';

type PageProps = { params: Promise<{ id: string; runId: string }> };

export default function AssessmentRunnerPage({ params }: PageProps) {
  const { id, runId } = use(params);
  const router = useRouter();

  return (
    <SurveyRunner
      engagementId={id}
      runId={runId}
      onComplete={() => router.push(`/engagements/${id}/assessments`)}
    />
  );
}
