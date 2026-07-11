import { put, del, head } from '@vercel/blob';

const MAX_EVIDENCE_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'text/plain']);

export class EvidenceFileTooLargeError extends Error {
  readonly code = 'VALIDATION_FAILED';
  constructor() {
    super(`FILE_TOO_LARGE: Max ${MAX_EVIDENCE_FILE_SIZE / 1024 / 1024}MB`);
    this.name = 'EvidenceFileTooLargeError';
  }
}

export class EvidenceInvalidFileTypeError extends Error {
  readonly code = 'VALIDATION_FAILED';
  constructor(type: string) {
    super(`INVALID_FILE_TYPE: ${type}`);
    this.name = 'EvidenceInvalidFileTypeError';
  }
}

export async function uploadEvidence(
  file: File,
  tenantId: string,
  engagementId: string,
): Promise<{ blobId: string; url: string; filename: string }> {
  if (file.size > MAX_EVIDENCE_FILE_SIZE) {
    throw new EvidenceFileTooLargeError();
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new EvidenceInvalidFileTypeError(file.type);
  }

  // Sanitize the filename before it becomes part of the blob path — an unsanitized
  // name could otherwise inject path segments or unsafe characters into blob storage.
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${tenantId}/${engagementId}/${Date.now()}-${sanitizedName}`;

  const blob = await put(path, file, {
    access: 'private',
    addRandomSuffix: false,
  });

  return {
    blobId: blob.pathname,
    url: blob.url,
    filename: file.name,
  };
}

export async function getEvidenceUrl(blobId: string): Promise<string> {
  const blob = await head(blobId);
  if (!blob) throw new Error(`Blob not found: ${blobId}`);
  return blob.url;
}

export async function deleteEvidence(blobId: string): Promise<void> {
  await del(blobId);
}
