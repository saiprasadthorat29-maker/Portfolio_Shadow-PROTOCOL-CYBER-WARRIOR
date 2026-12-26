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
