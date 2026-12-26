import { getAdminSession, isValidSafeUrl } from './_lib/security.js';
import {
  hasBlobStorage,
  loadPrivateAdminState,
  loadPublishedProfile,
  savePrivateAdminState,
  savePublishedProfile,
} from './_lib/store.js';
import {
  cleanupObsoleteResumeFilesInSupabase,
  fetchPublicPortfolioFromSupabase,
  insertBackupInSupabase,
  listBackupsInSupabase,
  listBackupsWithSnapshotsInSupabase,
  pruneBackupsInSupabase,
  upsertPortfolioInSupabase,
  verifyPortfolioSavedInSupabase,
} from './_lib/supabase.js';
import { normalizeExistingResumeVersions } from '../src/utils/resumeVersionControl.js';

export async function GET() {
  try {
    const sbProfile = await fetchPublicPortfolioFromSupabase();
    if (sbProfile) {
      return Response.json({
        storageConnected: true,
        supabaseConnected: true,
        exists: true,
        profile: normalizeExistingResumeVersions(sbProfile),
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
      profile: profile ? normalizeExistingResumeVersions(profile) : null,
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

    const nowIso = new Date().toISOString();
    const normalized = normalizeExistingResumeVersions({
      ...incoming,
      updatedAt: nowIso,
    });
    if (normalized.activeResumeVersion) {
      normalized.activeResumeVersion = {
        ...normalized.activeResumeVersion,
        timestamp: nowIso,
        publicationDate: nowIso.slice(0, 10),
        status: 'active',
        isActive: true,
      };
      if (Array.isArray(normalized.resumeVersions) && normalized.resumeVersions[0]) {
        normalized.resumeVersions[0] = normalized.activeResumeVersion;
      }
    }
    const stamped = normalized;

    let savedToSupabase = false;
    let backups = null;
    let cleanupSummary = null;

    if (session.sbToken) {
      // 1. Read prior live version BEFORE overwriting so we can safeguard it once verified
      const prior = await fetchPublicPortfolioFromSupabase();

      // 2. Write & strictly VERIFY the new active version before touching backups or storage files
      await upsertPortfolioInSupabase(session.sbToken, session.uid, stamped);
      await verifyPortfolioSavedInSupabase(
        session.sbToken,
        stamped.updatedAt,
        stamped.resumeVersionNumber
      );
      savedToSupabase = true;

      // 3. Only AFTER new version save is verified: insert prior safeguard backup, prune to latest 5, and remove obsolete resume files
      if (prior) {
        await insertBackupInSupabase(
          session.sbToken,
          session.uid,
          `v${prior.resumeVersionNumber || 1}.0`,
          body.backupReason || body.historyNote || 'Pre-publish automatic rollback backup',
          prior
        ).catch((err) => console.error('Backup insert warning:', err?.message));
      }

      const pruneRes = await pruneBackupsInSupabase(session.sbToken, 5);
      const retainedBackups = await listBackupsWithSnapshotsInSupabase(session.sbToken, 5);
      const storageCleanup = await cleanupObsoleteResumeFilesInSupabase(
        session.sbToken,
        stamped,
        retainedBackups,
        Array.isArray(body.obsoleteResumePaths) ? body.obsoleteResumePaths : []
      );
      backups = await listBackupsInSupabase(session.sbToken);
      cleanupSummary = {
        keptBackups: pruneRes.keptCount,
        deletedBackupIds: pruneRes.deletedIds,
        deletedResumeFiles: storageCleanup.deletedPaths,
      };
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
      backups,
      cleanup: cleanupSummary,
    });
  } catch (err) {
    console.error('POST /api/profile failed:', err);
    return Response.json({ error: err.message || 'Failed to publish profile' }, { status: 500 });
  }
}
