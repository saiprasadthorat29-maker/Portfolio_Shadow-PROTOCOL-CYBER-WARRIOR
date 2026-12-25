import { get } from '@vercel/blob';
import { getAdminSession } from './_lib/security.js';
import { hasBlobStorage, loadPublishedProfile } from './_lib/store.js';

export async function GET(request) {
  try {
    if (!hasBlobStorage()) {
      return new Response('Storage not configured', { status: 404 });
    }
    const url = new URL(request.url);
    const pathname = url.searchParams.get('path') || '';
    if (!pathname.startsWith('certs/') || pathname.includes('..')) {
      return new Response('Invalid asset path', { status: 400 });
    }

    const session = getAdminSession(request);
    if (!session) {
      // Public visitors may access only certificates published to the live portfolio
      const published = await loadPublishedProfile();
      const expectedRef = `/api/cert-asset?path=${encodeURIComponent(pathname)}`;
      const isPublishedCert = (published?.certificates || []).some(
        (c) => c.fileUrl === expectedRef || c.thumbnailUrl === expectedRef
      );
      if (!isPublishedCert) {
        return new Response('Asset is private or unapproved', { status: 403 });
      }
    }

    const result = await get(pathname, { access: 'private' });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return new Response('Not found', { status: 404 });
    }

    return new Response(result.stream, {
      status: 200,
      headers: {
        'Content-Type': result.blob?.contentType || 'application/octet-stream',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err) {
    console.error('GET /api/cert-asset failed:', err);
    return new Response('Failed to retrieve asset', { status: 500 });
  }
}
