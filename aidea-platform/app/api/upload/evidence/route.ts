import { put } from '@vercel/blob';
import { nanoid } from 'nanoid';
import type { NextRequest } from 'next/server';

import { resolveAuthContext } from '@/lib/auth';
import { apiError, apiSuccess, handleApiError } from '@/lib/utils/api-response';

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25MB
const ALLOWED_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/csv',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

export async function POST(req: NextRequest) {
  try {
    const ctx = await resolveAuthContext();

    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return apiError('VALIDATION_FAILED', 'No file provided', 422);
    }
    if (file.size > MAX_FILE_BYTES) {
      return apiError('VALIDATION_FAILED', 'File exceeds 25MB limit', 422);
    }
    if (file.type && !ALLOWED_TYPES.has(file.type)) {
      return apiError('VALIDATION_FAILED', `Unsupported file type: ${file.type}`, 422);
    }

    const blobId = nanoid();
    const pathname = `tenants/${ctx.tenantId}/evidence/${blobId}-${file.name}`;
    const blob = await put(pathname, file, { access: 'public' });

    return apiSuccess({ blobId, url: blob.url }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
