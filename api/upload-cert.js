import { put } from '@vercel/blob';
import { getAdminSession } from './_lib/security.js';
import { hasBlobStorage } from './_lib/store.js';
import { uploadAssetToSupabaseStorage } from './_lib/supabase.js';

const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_FOLDERS = new Set(['certificates', 'achievements', 'research', 'projects', 'avatars', 'resumes']);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB matching Supabase Storage bucket limit

export async function POST(request) {
  try {
    const session = getAdminSession(request);
    if (!session || session.role !== 'admin') {
      return Response.json({ error: 'Unauthorized admin session' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const rawFolder = String(formData.get('folder') || 'certificates').toLowerCase();
    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'certificates';

    if (!file || typeof file.arrayBuffer !== 'function') {
      return Response.json({ error: 'Missing file' }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return Response.json({ error: 'File must be between 1 byte and 10 MB.' }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return Response.json({ error: 'Only PDF, JPG, PNG, or WEBP files are accepted.' }, { status: 400 });
    }
    if (folder === 'resumes' && file.type !== 'application/pdf') {
      return Response.json({ error: 'Resume uploads must be valid PDF (.pdf) files.' }, { status: 400 });
    }

    const safeName = String(file.name || 'document')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .slice(0, 80);
    const bytes = await file.arrayBuffer();
    if (file.type === 'application/pdf') {
      const head = new Uint8Array(bytes.slice(0, 4));
      if (head[0] !== 0x25 || head[1] !== 0x50 || head[2] !== 0x44 || head[3] !== 0x46) {
        return Response.json({ error: 'Invalid or corrupted PDF header (%PDF missing).' }, { status: 400 });
      }
    }
    const fileType = file.type === 'application/pdf' ? 'pdf' : 'image';

    // Prefer Supabase Storage (`portfolio-assets` bucket) when admin JWT is active
    if (session.sbToken) {
      const sbPath = `${folder}/${Date.now()}-${safeName}`;
      const fileUrl = await uploadAssetToSupabaseStorage(session.sbToken, sbPath, bytes, file.type);
      return Response.json({
        ok: true,
        storage: 'supabase',
        pathname: sbPath,
        fileUrl,
        fileType,
        sourceFilename: file.name,
      });
    }

    if (!hasBlobStorage()) {
      return Response.json({ error: 'No storage backend configured on server' }, { status: 503 });
    }

    const pathname = `certs/${Date.now()}-${safeName}`;
    await put(pathname, bytes, {
      access: 'private',
      contentType: file.type,
      addRandomSuffix: false,
      allowOverwrite: false,
    });

    return Response.json({
      ok: true,
      storage: 'vercel-blob',
      pathname,
      fileUrl: `/api/cert-asset?path=${encodeURIComponent(pathname)}`,
      fileType,
      sourceFilename: file.name,
    });
  } catch (err) {
    console.error('POST /api/upload-cert failed:', err);
    return Response.json({ error: err.message || 'Document upload failed' }, { status: 500 });
  }
}
