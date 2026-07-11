'use client';

import { useRef, useState } from 'react';
import { Paperclip, X } from 'lucide-react';

import { Button } from '@/components/ui/button';

export function EvidenceUploader({
  engagementId,
  evidenceRefs,
  onChange,
}: {
  engagementId: string;
  evidenceRefs: string[];
  onChange: (refs: string[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileSelected(file: File) {
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('engagementId', engagementId);
      const res = await fetch('/api/upload/evidence', { method: 'POST', body: formData });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Upload failed');
      onChange([...evidenceRefs, json.data.blobId]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {evidenceRefs.map((ref) => (
          <span key={ref} className="inline-flex items-center gap-1 rounded-full border bg-muted px-2 py-1 text-xs">
            <Paperclip className="h-3 w-3" />
            {ref}
            <button
              type="button"
              onClick={() => onChange(evidenceRefs.filter((r) => r !== ref))}
              aria-label={`Remove evidence ${ref}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? 'Uploading…' : 'Attach evidence'}
        </Button>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFileSelected(file);
            e.target.value = '';
          }}
        />
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
