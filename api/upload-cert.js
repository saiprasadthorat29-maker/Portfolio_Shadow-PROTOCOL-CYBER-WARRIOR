import { put } from '@vercel/blob';
import { getAdminSession } from './_lib/security.js';
import { hasBlobStorage } from './_lib/store.js';

const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request) {
  try {
    const session = getAdminSession(request);
    if (!session) {
      return Response.json({ error: 'Unauthorized admin session' }, { status: 401 });
    }
    if (!hasBlobStorage()) {
      return Response.json({ error: 'Vercel Blob storage not configured' }, { status: 503 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file.arrayBuffer !== 'function') {
      return Response.json({ error: 'Missing certificate file' }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return Response.json({ error: 'Certificate file must be between 1 byte and 4 MB.' }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return Response.json({ error: 'Only PDF, JPG, PNG, or WEBP certificates are accepted.' }, { status: 400 });
    }

    const safeName = String(file.name || 'certificate')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .slice(0, 80);
    const pathname = `certs/${Date.now()}-${safeName}`;
    const bytes = await file.arrayBuffer();

    await put(pathname, bytes, {
      access: 'private',
      contentType: file.type,
      addRandomSuffix: false,
      allowOverwrite: false,
    });

    return Response.json({
      ok: true,
      pathname,
      fileUrl: `/api/cert-asset?path=${encodeURIComponent(pathname)}`,
      fileType: file.type === 'application/pdf' ? 'pdf' : 'image',
      sourceFilename: file.name,
    });
  } catch (err) {
    console.error('POST /api/upload-cert failed:', err);
    return Response.json({ error: 'Certificate upload failed' }, { status: 500 });
  }
}
