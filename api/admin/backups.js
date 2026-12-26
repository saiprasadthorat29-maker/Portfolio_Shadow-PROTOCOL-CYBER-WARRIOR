import { getAdminSession } from '../_lib/security.js';
import {
  cleanupObsoleteResumeFilesInSupabase,
  fetchPublicPortfolioFromSupabase,
  getBackupByIdInSupabase,
  insertBackupInSupabase,
  listBackupsInSupabase,
  listBackupsWithSnapshotsInSupabase,
  pruneBackupsInSupabase,
  upsertPortfolioInSupabase,
  verifyPortfolioSavedInSupabase,
} from '../_lib/supabase.js';
import { buildCleanedVersionedProfile } from '../../src/utils/resumeVersionControl.js';

export async function GET(request) {
  try {
    const session = getAdminSession(request);
    if (!session || session.role !== 'admin') {
      return Response.json({ error: 'Unauthorized admin session' }, { status: 401 });
    }
    if (!session.sbToken) {
      return Response.json({ backups: [], note: 'Sign in with Supabase admin token to load Postgres backups.' });
    }
    const backups = await listBackupsInSupabase(session.sbToken);
    return Response.json({ backups, retentionLimit: 5 });
  } catch (err) {
    console.error('GET /api/admin/backups failed:', err);
    return Response.json({ error: 'Failed to load backups' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = getAdminSession(request);
    if (!session || session.role !== 'admin') {
      return Response.json({ error: 'Unauthorized admin session' }, { status: 401 });
    }
    if (!session.sbToken) {
      return Response.json({ error: 'Supabase admin session token unavailable' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));

    if (body.action === 'create') {
      const live = await fetchPublicPortfolioFromSupabase();
      const snap = body.snapshot || live;
      if (!snap) {
        return Response.json({ error: 'No snapshot available to back up' }, { status: 400 });
      }
      const inserted = await insertBackupInSupabase(
        session.sbToken,
        session.uid,
        `v${snap.resumeVersionNumber || 1}.0`,
        body.reason || 'Manual Admin Backup',
        snap
      );
      if (!Array.isArray(inserted) || !inserted[0]?.id) {
        return Response.json({ error: 'Backup insert verification failed' }, { status: 500 });
      }
      const prune = await pruneBackupsInSupabase(session.sbToken, 5);
      const backups = await listBackupsInSupabase(session.sbToken);
      return Response.json({ ok: true, backups, prune });
    }

    if (body.action === 'restore' && body.backupId) {
      const target = await getBackupByIdInSupabase(session.sbToken, body.backupId);
      if (!target?.snapshot) {
        return Response.json({ error: 'Backup record not found' }, { status: 404 });
      }
      const current = await fetchPublicPortfolioFromSupabase();

      const restored = buildCleanedVersionedProfile(current || target.snapshot, target.snapshot, {
        summaryText: `Restored backup (${target.version_label})`,
        sourceLabel: 'Admin Rollback',
      });

      // Upsert & verify live save BEFORE pruning or adding safeguard backup
      await upsertPortfolioInSupabase(session.sbToken, session.uid, restored);
      await verifyPortfolioSavedInSupabase(
        session.sbToken,
        restored.updatedAt,
        restored.resumeVersionNumber
      );

      if (current) {
        await insertBackupInSupabase(
          session.sbToken,
          session.uid,
          `v${current.resumeVersionNumber || 1}.0`,
          `Auto-safeguard before restoring backup #${target.id}`,
          current
        );
      }

      const prune = await pruneBackupsInSupabase(session.sbToken, 5);
      const retainedBackups = await listBackupsWithSnapshotsInSupabase(session.sbToken, 5);
      const storageCleanup = await cleanupObsoleteResumeFilesInSupabase(
        session.sbToken,
        restored,
        retainedBackups
      );
      const backups = await listBackupsInSupabase(session.sbToken);
      return Response.json({
        ok: true,
        profile: restored,
        backups,
        cleanup: {
          keptBackups: prune.keptCount,
          deletedBackupIds: prune.deletedIds,
          deletedResumeFiles: storageCleanup.deletedPaths,
        },
      });
    }

    if (body.action === 'cleanup') {
      const current = await fetchPublicPortfolioFromSupabase();
      if (!current?.updatedAt) {
        return Response.json({ error: 'Cannot run cleanup: active live portfolio state unavailable' }, { status: 409 });
      }
      await verifyPortfolioSavedInSupabase(
        session.sbToken,
        current.updatedAt,
        current.resumeVersionNumber
      );
      const prune = await pruneBackupsInSupabase(session.sbToken, 5);
      const retainedBackups = await listBackupsWithSnapshotsInSupabase(session.sbToken, 5);
      const storageCleanup = await cleanupObsoleteResumeFilesInSupabase(
        session.sbToken,
        current,
        retainedBackups
      );
      const backups = await listBackupsInSupabase(session.sbToken);
      return Response.json({
        ok: true,
        backups,
        cleanup: {
          keptBackups: prune.keptCount,
          deletedBackupIds: prune.deletedIds,
          deletedResumeFiles: storageCleanup.deletedPaths,
        },
      });
    }

    return Response.json({ error: 'Unsupported backup action' }, { status: 400 });
  } catch (err) {
    console.error('POST /api/admin/backups failed:', err);
    return Response.json({ error: err.message || 'Backup operation failed' }, { status: 500 });
  }
}
