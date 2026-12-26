export function getSupabaseServerConfig() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
  return {
    configured: Boolean(url && publishableKey),
    url: url.replace(/\/$/, ''),
    publishableKey,
  };
}

export async function signInSupabaseAdmin(password) {
  const { configured, url, publishableKey } = getSupabaseServerConfig();
  if (!configured) {
    return { configured: false, error: 'Supabase env vars not configured' };
  }
  const email = process.env.ADMIN_AUTH_EMAIL || 'saiprasadthorat29@gmail.com';
  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: publishableKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    return {
      configured: true,
      ok: false,
      errorCode: json.error_code || 'auth_failed',
      error: json.msg || json.error_description || 'Invalid credentials',
    };
  }
  const role = json.user?.app_metadata?.role;
  if (role !== 'admin') {
    return {
      configured: true,
      ok: false,
      status: 403,
      error: 'Account lacks admin role authorization.',
    };
  }
  return {
    configured: true,
    ok: true,
    accessToken: json.access_token,
    userId: json.user?.id,
    role,
  };
}

export async function fetchPublicPortfolioFromSupabase() {
  const { configured, url, publishableKey } = getSupabaseServerConfig();
  if (!configured) return null;
  try {
    const res = await fetch(
      `${url}/rest/v1/portfolio_state?id=eq.main&select=profile_data,updated_at`,
      {
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${publishableKey}`,
        },
      }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) && rows[0]?.profile_data ? rows[0].profile_data : null;
  } catch (err) {
    console.error('Supabase fetchPublicPortfolio failed:', err?.message || err);
    return null;
  }
}

export async function upsertPortfolioInSupabase(accessToken, userId, profileData) {
  const { configured, url, publishableKey } = getSupabaseServerConfig();
  if (!configured || !accessToken) {
    throw new Error('Missing Supabase admin session token');
  }
  const res = await fetch(`${url}/rest/v1/portfolio_state`, {
    method: 'POST',
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify({
      id: 'main',
      profile_data: profileData,
      updated_at: profileData.updatedAt || new Date().toISOString(),
      updated_by: userId || null,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Supabase RLS write failed (${res.status}): ${errText}`);
  }
  return res.json();
}

export async function insertBackupInSupabase(accessToken, userId, versionLabel, reason, snapshot) {
  const { configured, url, publishableKey } = getSupabaseServerConfig();
  if (!configured || !accessToken) return null;
  const res = await fetch(`${url}/rest/v1/portfolio_backups`, {
    method: 'POST',
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      version_label: String(versionLabel || 'snapshot').slice(0, 64),
      reason: String(reason || 'Portfolio snapshot backup').slice(0, 220),
      snapshot,
      created_by: userId || null,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Backup write failed (${res.status}): ${errText}`);
  }
  return res.json();
}

export async function listBackupsInSupabase(accessToken) {
  const { configured, url, publishableKey } = getSupabaseServerConfig();
  if (!configured || !accessToken) return [];
  const res = await fetch(
    `${url}/rest/v1/portfolio_backups?select=id,version_label,reason,created_at&order=created_at.desc&limit=25`,
    {
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!res.ok) return [];
  return res.json();
}

export async function getBackupByIdInSupabase(accessToken, backupId) {
  const { configured, url, publishableKey } = getSupabaseServerConfig();
  if (!configured || !accessToken) return null;
  const res = await fetch(
    `${url}/rest/v1/portfolio_backups?id=eq.${encodeURIComponent(backupId)}&select=id,version_label,reason,snapshot,created_at`,
    {
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return Array.isArray(rows) ? rows[0] || null : null;
}

export async function uploadAssetToSupabaseStorage(accessToken, objectPath, bytes, contentType) {
  const { configured, url, publishableKey } = getSupabaseServerConfig();
  if (!configured || !accessToken) {
    throw new Error('Missing Supabase admin token for file upload');
  }
  const cleanPath = String(objectPath).replace(/^\/+/, '');
  const res = await fetch(`${url}/storage/v1/object/portfolio-assets/${cleanPath}`, {
    method: 'POST',
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': contentType || 'application/octet-stream',
      'x-upsert': 'true',
    },
    body: bytes,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Supabase Storage upload failed (${res.status}): ${errText}`);
  }
  return `${url}/storage/v1/object/public/portfolio-assets/${cleanPath}`;
}

export async function verifyPortfolioSavedInSupabase(accessToken, expectedUpdatedAt, expectedVersionNumber) {
  const { configured, url, publishableKey } = getSupabaseServerConfig();
  if (!configured || !accessToken) {
    throw new Error('Missing Supabase config/session for save verification');
  }
  const res = await fetch(
    `${url}/rest/v1/portfolio_state?id=eq.main&select=id,updated_at,profile_data`,
    {
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!res.ok) {
    throw new Error(`Save verification query failed (${res.status})`);
  }
  const rows = await res.json();
  const saved = Array.isArray(rows) ? rows[0] : null;
  if (!saved?.profile_data) {
    throw new Error('Save verification failed: empty portfolio_state row');
  }
  if (expectedUpdatedAt && saved.profile_data.updatedAt !== expectedUpdatedAt) {
    throw new Error('Save verification mismatch on updatedAt');
  }
  if (
    expectedVersionNumber !== undefined &&
    Number(saved.profile_data.resumeVersionNumber || 1) !== Number(expectedVersionNumber)
  ) {
    throw new Error('Save verification mismatch on resumeVersionNumber');
  }
  return { verified: true, profile: saved.profile_data };
}

export async function listBackupsWithSnapshotsInSupabase(accessToken, limit = 50) {
  const { configured, url, publishableKey } = getSupabaseServerConfig();
  if (!configured || !accessToken) return [];
  const res = await fetch(
    `${url}/rest/v1/portfolio_backups?select=id,version_label,reason,snapshot,created_at&order=created_at.desc&limit=${limit}`,
    {
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!res.ok) return [];
  return res.json();
}

export async function pruneBackupsInSupabase(accessToken, keepCount = 5) {
  const { configured, url, publishableKey } = getSupabaseServerConfig();
  if (!configured || !accessToken) return { keptCount: 0, deletedIds: [] };
  const safeKeep = Math.max(1, Number(keepCount) || 5);
  const res = await fetch(
    `${url}/rest/v1/portfolio_backups?select=id,version_label,created_at&order=created_at.desc&limit=100`,
    {
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!res.ok) return { keptCount: 0, deletedIds: [] };
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length <= safeKeep) {
    return { keptCount: Array.isArray(rows) ? rows.length : 0, deletedIds: [] };
  }
  const toDelete = rows.slice(safeKeep).map((r) => r.id).filter((id) => id !== undefined && id !== null);
  if (toDelete.length === 0) return { keptCount: rows.length, deletedIds: [] };

  const delRes = await fetch(
    `${url}/rest/v1/portfolio_backups?id=in.(${toDelete.map((id) => encodeURIComponent(id)).join(',')})`,
    {
      method: 'DELETE',
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${accessToken}`,
        Prefer: 'return=representation',
      },
    }
  );
  if (!delRes.ok) {
    const errText = await delRes.text().catch(() => '');
    console.warn(`Backup prune warning (${delRes.status}): ${errText}`);
    return { keptCount: rows.length, deletedIds: [] };
  }
  return { keptCount: safeKeep, deletedIds: toDelete };
}

export function extractSupabaseStoragePath(fileUrl, requiredPrefix = null) {
  if (!fileUrl || typeof fileUrl !== 'string') return null;
  const markers = [
    '/storage/v1/object/public/portfolio-assets/',
    '/storage/v1/object/authenticated/portfolio-assets/',
    '/storage/v1/object/portfolio-assets/',
  ];
  let rel = null;
  for (const m of markers) {
    const idx = fileUrl.indexOf(m);
    if (idx >= 0) {
      rel = fileUrl.slice(idx + m.length).split('?')[0].replace(/^\/+/, '');
      break;
    }
  }
  if (!rel && requiredPrefix && fileUrl.startsWith(requiredPrefix)) {
    rel = fileUrl.split('?')[0].replace(/^\/+/, '');
  }
  if (!rel || rel.includes('..')) return null;
  if (requiredPrefix && !rel.startsWith(requiredPrefix)) return null;
  return rel;
}

export async function listStorageObjectsInSupabase(accessToken, prefix = 'resumes/') {
  const { configured, url, publishableKey } = getSupabaseServerConfig();
  if (!configured || !accessToken) return [];
  const cleanPrefix = prefix.endsWith('/') ? prefix : `${prefix}/`;
  const res = await fetch(`${url}/storage/v1/object/list/portfolio-assets`, {
    method: 'POST',
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prefix: cleanPrefix, limit: 200 }),
  });
  if (!res.ok) return [];
  const items = await res.json().catch(() => []);
  if (!Array.isArray(items)) return [];
  return items
    .filter((it) => it && it.name && it.id && !it.name.endsWith('.emptyFolderPlaceholder'))
    .map((it) => `${cleanPrefix}${it.name}`);
}

export async function deleteStorageObjectsInSupabase(accessToken, objectPaths = []) {
  const { configured, url, publishableKey } = getSupabaseServerConfig();
  if (!configured || !accessToken || !Array.isArray(objectPaths) || objectPaths.length === 0) {
    return [];
  }
  const deleted = [];
  for (const rawPath of objectPaths) {
    const cleanPath = String(rawPath || '').replace(/^\/+/, '');
    if (!cleanPath || cleanPath.includes('..')) continue;
    const res = await fetch(`${url}/storage/v1/object/portfolio-assets/${cleanPath}`, {
      method: 'DELETE',
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (res.ok) {
      deleted.push(cleanPath);
    }
  }
  return deleted;
}

export async function cleanupObsoleteResumeFilesInSupabase(
  accessToken,
  activeProfile,
  retainedBackupRows = [],
  candidateTempPaths = []
) {
  const protectedPaths = new Set();
  const collectFromProfile = (prof) => {
    if (!prof || typeof prof !== 'object') return;
    const p1 = extractSupabaseStoragePath(prof.branding?.resumeUrl, 'resumes/');
    const p2 = extractSupabaseStoragePath(prof.activeResumeVersion?.resumeFileUrl, 'resumes/');
    if (p1) protectedPaths.add(p1);
    if (p2) protectedPaths.add(p2);
  };

  collectFromProfile(activeProfile);
  for (const row of retainedBackupRows || []) {
    collectFromProfile(row?.snapshot);
  }

  const storedFiles = await listStorageObjectsInSupabase(accessToken, 'resumes/');
  const candidateSet = new Set(storedFiles);
  for (const c of candidateTempPaths || []) {
    const rel = extractSupabaseStoragePath(c, 'resumes/');
    if (rel) candidateSet.add(rel);
  }

  const toDelete = [...candidateSet].filter((p) => !protectedPaths.has(p));
  const deletedPaths = await deleteStorageObjectsInSupabase(accessToken, toDelete);
  return {
    deletedPaths,
    protectedPaths: [...protectedPaths],
  };
}
