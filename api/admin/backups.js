import { getAdminSession } from '../_lib/security.js';
import {
  fetchPublicPortfolioFromSupabase,
  getBackupByIdInSupabase,
  insertBackupInSupabase,
  listBackupsInSupabase,
  upsertPortfolioInSupabase,
} from '../_lib/supabase.js';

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
    return Response.json({ backups });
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
      await insertBackupInSupabase(
        session.sbToken,
        session.uid,
        `v${snap.resumeVersionNumber || 1}.0`,
        body.reason || 'Manual Admin Backup',
        snap
      );
      const backups = await listBackupsInSupabase(session.sbToken);
      return Response.json({ ok: true, backups });
    }

    if (body.action === 'restore' && body.backupId) {
      const target = await getBackupByIdInSupabase(session.sbToken, body.backupId);
      if (!target?.snapshot) {
        return Response.json({ error: 'Backup record not found' }, { status: 404 });
      }
      // Safeguard current state before rolling back
      const current = await fetchPublicPortfolioFromSupabase();
      if (current) {
        await insertBackupInSupabase(
          session.sbToken,
          session.uid,
          `v${current.resumeVersionNumber || 1}.0`,
          `Auto-safeguard before restoring backup #${target.id}`,
          current
        );
      }
      const restored = {
        ...target.snapshot,
        updatedAt: new Date().toISOString(),
      };
      await upsertPortfolioInSupabase(session.sbToken, session.uid, restored);
      const backups = await listBackupsInSupabase(session.sbToken);
      return Response.json({ ok: true, profile: restored, backups });
    }

    return Response.json({ error: 'Unsupported backup action' }, { status: 400 });
  } catch (err) {
    console.error('POST /api/admin/backups failed:', err);
    return Response.json({ error: err.message || 'Backup operation failed' }, { status: 500 });
  }
}
