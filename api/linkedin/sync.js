import { getAdminSession } from '../_lib/security.js';
import {
  hasBlobStorage,
  loadPrivateAdminState,
  loadPublishedProfile,
  savePrivateAdminState,
  savePublishedProfile,
  sanitizeAdminStateForClient,
} from '../_lib/store.js';

export async function POST(request) {
  try {
    const session = getAdminSession(request);
    if (!session) {
      return Response.json({ error: 'Unauthorized admin session' }, { status: 401 });
    }
    if (!hasBlobStorage()) {
      return Response.json(
        { error: 'Server Blob storage is not configured; local browser sync mode is active.' },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const adminState = await loadPrivateAdminState();
    const nowIso = new Date().toISOString();

    if (body.action === 'disconnect') {
      adminState.linkedin = {
        connected: false,
        memberSub: null,
        name: null,
        email: null,
        picture: null,
        locale: null,
        scopesGranted: [],
        tokenExpiresAt: null,
        lastSyncedAt: null,
        schedule: adminState.linkedin?.schedule || 'manual',
        lastCronRunAt: adminState.linkedin?.lastCronRunAt || null,
      };
      adminState.syncHistory = [
        {
          id: `hist-${Date.now()}`,
          timestamp: nowIso,
          source: 'LinkedIn OAuth',
          summary: 'Disconnected LinkedIn account and purged stored OAuth access token.',
          status: 'disconnected',
        },
        ...(adminState.syncHistory || []),
      ].slice(0, 40);
      await savePrivateAdminState(adminState);
      return Response.json({ ok: true, adminState: sanitizeAdminStateForClient(adminState) });
    }

    if (body.action === 'update_schedule') {
      const allowed = ['manual', 'daily', 'weekly'];
      const next = allowed.includes(body.schedule) ? body.schedule : 'manual';
      adminState.linkedin = { ...(adminState.linkedin || {}), schedule: next };
      adminState.syncHistory = [
        {
          id: `hist-${Date.now()}`,
          timestamp: nowIso,
          source: 'Sync Scheduler',
          summary: `Updated automatic OIDC sync schedule to "${next}". (Covers LinkedIn OIDC claims only.)`,
          status: 'configured',
        },
        ...(adminState.syncHistory || []),
      ].slice(0, 40);
      await savePrivateAdminState(adminState);
      return Response.json({ ok: true, adminState: sanitizeAdminStateForClient(adminState) });
    }

    if (body.action === 'sync_now') {
      const li = adminState.linkedin;
      if (!li?.connected || !li?.accessToken) {
        return Response.json(
          { error: 'LinkedIn account is not connected via OAuth. Connect LinkedIn or use the Official LinkedIn Export / Manual Sync fallback.' },
          { status: 400 }
        );
      }

      const userRes = await fetch('https://api.linkedin.com/v2/userinfo', {
        headers: { Authorization: `Bearer ${li.accessToken}` },
      });
      if (userRes.status === 401) {
        adminState.linkedin.connected = false;
        adminState.linkedin.accessToken = null;
        await savePrivateAdminState(adminState);
        return Response.json(
          { error: 'LinkedIn OAuth token expired. Please reconnect your LinkedIn account.' },
          { status: 401 }
        );
      }
      const userInfo = await userRes.json().catch(() => ({}));
      if (!userRes.ok) {
        return Response.json({ error: 'LinkedIn userinfo request failed' }, { status: 502 });
      }

      const published = await loadPublishedProfile();
      const pending = [...(adminState.pendingChanges || [])];

      if (userInfo.name && published && published.branding?.playerName !== userInfo.name) {
        const exists = pending.some((p) => p.field === 'branding.playerName' && p.newValue === userInfo.name);
        if (!exists) {
          pending.unshift({
            id: `chg-name-${Date.now()}`,
            field: 'branding.playerName',
            label: 'Full Name (LinkedIn OIDC)',
            source: 'LinkedIn OIDC API (/v2/userinfo)',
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
        email: userInfo.email || li.email,
        picture: userInfo.picture || li.picture,
        lastSyncedAt: nowIso,
      };
      adminState.pendingChanges = pending.slice(0, 30);
      adminState.syncHistory = [
        {
          id: `hist-${Date.now()}`,
          timestamp: nowIso,
          source: 'LinkedIn OIDC Sync Now',
          summary: `Verified live OIDC profile (${userInfo.name || 'member'}). Detailed sections remain governed by official archive export / manual sync due to LinkedIn API restrictions.`,
          status: 'synced-oidc',
        },
        ...(adminState.syncHistory || []),
      ].slice(0, 40);

      await savePrivateAdminState(adminState);
      return Response.json({ ok: true, adminState: sanitizeAdminStateForClient(adminState) });
    }

    if (body.action === 'review_change') {
      const { changeId, decision } = body;
      const target = (adminState.pendingChanges || []).find((c) => c.id === changeId);
      if (!target) {
        return Response.json({ error: 'Pending change not found' }, { status: 404 });
      }
      adminState.pendingChanges = (adminState.pendingChanges || []).filter((c) => c.id !== changeId);

      let updatedProfile = null;
      if (decision === 'approve') {
        const current = await loadPublishedProfile();
        if (current) {
          updatedProfile = structuredClone(current);
          if (target.field === 'branding.playerName') {
            updatedProfile.branding = { ...updatedProfile.branding, playerName: target.newValue };
          } else if (target.field === 'branding.linkedinPicture') {
            updatedProfile.branding = { ...updatedProfile.branding, avatarUrl: target.newValue, linkedinPicture: target.newValue };
          }
          updatedProfile.updatedAt = nowIso;
          await savePublishedProfile(updatedProfile);
        }
      }

      adminState.syncHistory = [
        {
          id: `hist-${Date.now()}`,
          timestamp: nowIso,
          source: 'Admin Approval Queue',
          summary: `${decision === 'approve' ? 'Approved' : 'Rejected'} ${target.label} from ${target.source}.`,
          status: decision === 'approve' ? 'approved' : 'rejected',
        },
        ...(adminState.syncHistory || []),
      ].slice(0, 40);

      await savePrivateAdminState(adminState);
      return Response.json({
        ok: true,
        profile: updatedProfile,
        adminState: sanitizeAdminStateForClient(adminState),
      });
    }

    if (body.action === 'log_history') {
      adminState.syncHistory = [
        {
          id: `hist-${Date.now()}`,
          timestamp: nowIso,
          source: String(body.source || 'Admin Sync').slice(0, 64),
          summary: String(body.summary || 'Synchronized profile section').slice(0, 240),
          status: String(body.status || 'approved').slice(0, 32),
        },
        ...(adminState.syncHistory || []),
      ].slice(0, 40);
      await savePrivateAdminState(adminState);
      return Response.json({ ok: true, adminState: sanitizeAdminStateForClient(adminState) });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error('POST /api/linkedin/sync failed:', err);
    return Response.json({ error: 'LinkedIn sync request failed' }, { status: 500 });
  }
}
