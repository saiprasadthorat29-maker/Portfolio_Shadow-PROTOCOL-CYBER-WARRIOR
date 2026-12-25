import { getAdminSession, isValidSafeUrl } from './_lib/security.js';
import {
  hasBlobStorage,
  loadPrivateAdminState,
  loadPublishedProfile,
  savePrivateAdminState,
  savePublishedProfile,
} from './_lib/store.js';

export async function GET() {
  try {
    const storageConnected = hasBlobStorage();
    if (!storageConnected) {
      return Response.json({
        storageConnected: false,
        exists: false,
        profile: null,
      });
    }
    const profile = await loadPublishedProfile();
    return Response.json({
      storageConnected: true,
      exists: Boolean(profile),
      profile,
    });
  } catch (err) {
    console.error('GET /api/profile failed:', err);
    return Response.json({ error: 'Failed to load published profile' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = getAdminSession(request);
    if (!session) {
      return Response.json({ error: 'Unauthorized admin session' }, { status: 401 });
    }
    if (!hasBlobStorage()) {
      return Response.json({ error: 'Vercel Blob store not configured on server' }, { status: 503 });
    }

    const body = await request.json();
    const incoming = body?.profile;
    if (!incoming || typeof incoming !== 'object') {
      return Response.json({ error: 'Missing valid profile payload' }, { status: 400 });
    }

    // Validate external/internal URLs before publishing
    const urlsToCheck = [
      incoming.branding?.linkedin,
      incoming.branding?.github,
      incoming.branding?.calendly,
      incoming.branding?.avatarUrl,
      ...(incoming.certificates || []).map((c) => c.verificationUrl),
      ...(incoming.certificates || []).map((c) => c.fileUrl),
      ...(incoming.projects || []).map((p) => p.githubUrl),
      ...(incoming.projects || []).map((p) => p.liveUrl),
    ].filter(Boolean);

    for (const u of urlsToCheck) {
      if (!isValidSafeUrl(u)) {
        return Response.json({ error: `Invalid URL protocol rejected: ${u}` }, { status: 400 });
      }
    }

    const stamped = {
      ...incoming,
      updatedAt: new Date().toISOString(),
    };

    await savePublishedProfile(stamped);

    if (body.historyNote) {
      const adminState = await loadPrivateAdminState();
      adminState.syncHistory = [
        {
          id: `hist-${Date.now()}`,
          timestamp: stamped.updatedAt,
          source: body.historySource || 'Admin Publish',
          summary: String(body.historyNote).slice(0, 240),
          status: 'approved',
        },
        ...(adminState.syncHistory || []),
      ].slice(0, 40);
      await savePrivateAdminState(adminState);
    }

    return Response.json({ ok: true, profile: stamped });
  } catch (err) {
    console.error('POST /api/profile failed:', err);
    return Response.json({ error: 'Failed to save published profile' }, { status: 500 });
  }
}
