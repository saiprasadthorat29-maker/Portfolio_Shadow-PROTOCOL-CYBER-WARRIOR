import { getAdminSession, isValidSafeUrl } from './_lib/security.js';
import {
  hasBlobStorage,
  loadPrivateAdminState,
  loadPublishedProfile,
  savePrivateAdminState,
  savePublishedProfile,
} from './_lib/store.js';
import {
  fetchPublicPortfolioFromSupabase,
  insertBackupInSupabase,
  upsertPortfolioInSupabase,
} from './_lib/supabase.js';

export async function GET() {
  try {
    const sbProfile = await fetchPublicPortfolioFromSupabase();
    if (sbProfile) {
      return Response.json({
        storageConnected: true,
        supabaseConnected: true,
        exists: true,
        profile: sbProfile,
      });
    }

    const storageConnected = hasBlobStorage();
    if (!storageConnected) {
      return Response.json({
        storageConnected: false,
        supabaseConnected: false,
        exists: false,
        profile: null,
      });
    }
    const profile = await loadPublishedProfile();
    return Response.json({
      storageConnected: true,
      supabaseConnected: false,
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
    if (!session || session.role !== 'admin') {
      return Response.json({ error: 'Unauthorized admin session' }, { status: 401 });
    }

    const body = await request.json();
    const incoming = body?.profile;
    if (!incoming || typeof incoming !== 'object') {
      return Response.json({ error: 'Missing valid profile payload' }, { status: 400 });
    }

    // Validate all URLs cleanly before publishing
    const urlsToCheck = [
      incoming.branding?.linkedin,
      incoming.branding?.github,
      incoming.branding?.calendly,
      incoming.branding?.avatarUrl,
      incoming.branding?.resumeUrl,
      ...(incoming.certificates || []).map((c) => c.verificationUrl),
      ...(incoming.certificates || []).map((c) => c.fileUrl),
      ...(incoming.projects || []).map((p) => p.githubUrl),
      ...(incoming.projects || []).map((p) => p.liveUrl),
      ...(incoming.projects || []).map((p) => p.screenshotUrl),
      ...(incoming.research || []).map((r) => r.pdfUrl),
      ...(incoming.research || []).map((r) => r.evidenceImageUrl),
      ...(incoming.achievements || []).map((a) => a.fileUrl),
      ...(incoming.experience || []).map((e) => e.evidenceUrl),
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

    let savedToSupabase = false;
    if (session.sbToken) {
      // Safeguard: create backup of prior state before overwriting live state
      const prior = await fetchPublicPortfolioFromSupabase();
      if (prior) {
        await insertBackupInSupabase(
          session.sbToken,
          session.uid,
          `v${prior.resumeVersionNumber || 1}.0`,
          body.backupReason || body.historyNote || 'Pre-publish automatic backup',
          prior
        ).catch((err) => console.error('Backup warning:', err?.message));
      }
      await upsertPortfolioInSupabase(session.sbToken, session.uid, stamped);
      savedToSupabase = true;
    }

    if (hasBlobStorage()) {
      await savePublishedProfile(stamped);
      if (body.historyNote) {
        const adminState = await loadPrivateAdminState();
        adminState.syncHistory = [
          {
            id: `hist-${Date.now()}`,
            timestamp: stamped.updatedAt,
            source: body.historySource || 'Admin Control Panel',
            summary: String(body.historyNote).slice(0, 240),
            status: 'approved',
          },
          ...(adminState.syncHistory || []),
        ].slice(0, 40);
        await savePrivateAdminState(adminState);
      }
    }

    return Response.json({
      ok: true,
      savedToSupabase,
      profile: stamped,
    });
  } catch (err) {
    console.error('POST /api/profile failed:', err);
    return Response.json({ error: err.message || 'Failed to publish profile' }, { status: 500 });
  }
}
