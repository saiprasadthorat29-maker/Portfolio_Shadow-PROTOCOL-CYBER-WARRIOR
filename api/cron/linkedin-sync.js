import {
  hasBlobStorage,
  loadPrivateAdminState,
  loadPublishedProfile,
  savePrivateAdminState,
} from '../_lib/store.js';

export async function GET(request) {
  try {
    const authHeader = request.headers.get('authorization') || '';
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return Response.json({ error: 'Unauthorized cron trigger' }, { status: 401 });
    }
    if (!hasBlobStorage()) {
      return Response.json({ ok: true, skipped: true, reason: 'Blob storage not configured' });
    }

    const adminState = await loadPrivateAdminState();
    const li = adminState.linkedin || {};
    const schedule = li.schedule || 'manual';

    if (!li.connected || !li.accessToken || schedule === 'manual') {
      return Response.json({ ok: true, skipped: true, schedule, connected: Boolean(li.connected) });
    }

    const lastCron = li.lastCronRunAt ? new Date(li.lastCronRunAt).getTime() : 0;
    const minIntervalMs = schedule === 'weekly' ? 6 * 86400_000 : 20 * 3600_000;
    if (Date.now() - lastCron < minIntervalMs) {
      return Response.json({ ok: true, skipped: true, reason: 'Interval not elapsed' });
    }

    const nowIso = new Date().toISOString();
    const userRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${li.accessToken}` },
    });

    if (!userRes.ok) {
      adminState.linkedin.lastCronRunAt = nowIso;
      if (userRes.status === 401) {
        adminState.linkedin.connected = false;
        adminState.linkedin.accessToken = null;
      }
      adminState.syncHistory = [
        {
          id: `hist-${Date.now()}`,
          timestamp: nowIso,
          source: 'Scheduled LinkedIn OIDC Cron',
          summary: `Scheduled check returned HTTP ${userRes.status}; reconnect LinkedIn if token expired.`,
          status: 'warning',
        },
        ...(adminState.syncHistory || []),
      ].slice(0, 40);
      await savePrivateAdminState(adminState);
      return Response.json({ ok: false, status: userRes.status });
    }

    const userInfo = await userRes.json().catch(() => ({}));
    const published = await loadPublishedProfile();
    const pending = [...(adminState.pendingChanges || [])];

    if (userInfo.name && published && published.branding?.playerName !== userInfo.name) {
      const exists = pending.some((p) => p.field === 'branding.playerName' && p.newValue === userInfo.name);
      if (!exists) {
        pending.unshift({
          id: `chg-name-${Date.now()}`,
          field: 'branding.playerName',
          label: 'Full Name (Scheduled LinkedIn OIDC Check)',
          source: 'LinkedIn OIDC Cron',
          oldValue: published.branding?.playerName || '',
          newValue: userInfo.name,
          detectedAt: nowIso,
          status: 'pending',
        });
      }
    }

    adminState.linkedin = {
      ...li,
      name: userInfo.name || li.name,
      picture: userInfo.picture || li.picture,
      lastSyncedAt: nowIso,
      lastCronRunAt: nowIso,
    };
    adminState.pendingChanges = pending.slice(0, 30);
    adminState.syncHistory = [
      {
        id: `hist-${Date.now()}`,
        timestamp: nowIso,
        source: 'Scheduled LinkedIn OIDC Cron',
        summary: `Automatic ${schedule} OIDC check completed. Pending admin approvals queued if changed.`,
        status: 'synced-oidc',
      },
      ...(adminState.syncHistory || []),
    ].slice(0, 40);

    await savePrivateAdminState(adminState);
    return Response.json({ ok: true, checkedAt: nowIso });
  } catch (err) {
    console.error('GET /api/cron/linkedin-sync failed:', err);
    return Response.json({ error: 'Scheduled sync failed' }, { status: 500 });
  }
}
