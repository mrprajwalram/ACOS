'use client';

import { useState } from 'react';

import { AiStreamText } from '@/components/ai-elements/ai-stream-text';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { GeneratedReport } from '../domain/types';

export function ReportPreview({
  report,
  canPublish,
}: {
  report: GeneratedReport;
  canPublish: boolean;
}) {
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(report.status === 'PUBLISHED');

  async function handleExport() {
    setPublishing(true);
    try {
      const response = await fetch(`/api/engagements/${report.engagementId}/reports/${report.id}/export`, {
        method: 'POST',
      });
      if (response.ok) setPublished(true);
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">{report.title}</h2>
        {canPublish ? (
          <Button disabled={publishing || published} onClick={() => void handleExport()}>
            {published ? 'Published' : publishing ? 'Publishing…' : 'Approve for Publish'}
          </Button>
        ) : null}
      </div>

      {report.sections
        .sort((a, b) => a.order - b.order)
        .map((section) => (
          <Card key={section.id}>
            <CardHeader>
              <CardTitle className="text-base">{section.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <AiStreamText markdown={section.content} />
            </CardContent>
          </Card>
        ))}
    </div>
  );
}
