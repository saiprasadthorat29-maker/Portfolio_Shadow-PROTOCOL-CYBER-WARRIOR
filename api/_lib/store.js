import { get, put } from '@vercel/blob';

const PUBLIC_PROFILE_PATH = 'sync/published-profile.json';
const ADMIN_STATE_PATH = 'sync/private-admin-state.json';

export function hasBlobStorage() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

async function readPrivateJson(pathname) {
  if (!hasBlobStorage()) return null;
  try {
    const result = await get(pathname, { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    const text = await new Response(result.stream).text();
    return JSON.parse(text);
  } catch (err) {
    console.error(`[blob read error] ${pathname}:`, err?.message || err);
    return null;
  }
}

async function writePrivateJson(pathname, data) {
  if (!hasBlobStorage()) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not configured');
  }
  await put(pathname, JSON.stringify(data), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

export async function loadPublishedProfile() {
  return readPrivateJson(PUBLIC_PROFILE_PATH);
}

export async function savePublishedProfile(profile) {
  return writePrivateJson(PUBLIC_PROFILE_PATH, profile);
}

export async function loadPrivateAdminState() {
  const existing = await readPrivateJson(ADMIN_STATE_PATH);
  if (existing) return existing;
  return {
    linkedin: {
      connected: false,
      memberSub: null,
      name: null,
      email: null,
      picture: null,
      locale: null,
      scopesGranted: [],
      tokenExpiresAt: null,
      lastSyncedAt: null,
      schedule: 'manual',
      lastCronRunAt: null,
    },
    pendingChanges: [],
    syncHistory: [],
  };
}

export async function savePrivateAdminState(state) {
  return writePrivateJson(ADMIN_STATE_PATH, state);
}

export function sanitizeAdminStateForClient(adminState) {
  if (!adminState) return null;
  const li = adminState.linkedin || {};
  return {
    linkedin: {
      connected: Boolean(li.connected),
      memberSub: li.memberSub || null,
      name: li.name || null,
      email: li.email || null,
      picture: li.picture || null,
      locale: li.locale || null,
      scopesGranted: li.scopesGranted || [],
      tokenExpiresAt: li.tokenExpiresAt || null,
      lastSyncedAt: li.lastSyncedAt || null,
      schedule: li.schedule || 'manual',
      lastCronRunAt: li.lastCronRunAt || null,
    },
    pendingChanges: adminState.pendingChanges || [],
    syncHistory: (adminState.syncHistory || []).slice(0, 40),
  };
}
