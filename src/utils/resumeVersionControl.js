// Normalized ATS Resume Version & Public-Safe Cleanup Helpers

export const MAX_ROLLBACK_BACKUPS = 5;
export const MAX_VERSION_LOG_HISTORY = 5;

export function sanitizeVersionToken(raw) {
  return String(raw || 'v1.0').replace(/[^a-zA-Z0-9._-]/g, '');
}

export function isValidPdfFileUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/assets/')) return true;
  if (trimmed.startsWith('data:application/pdf')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getActiveResumeMeta(profile) {
  if (!profile || typeof profile !== 'object') {
    return {
      version: 'v1.0',
      timestamp: null,
      publicationDate: null,
      summary: 'Active Verified ATS Resume',
      status: 'active',
      isActive: true,
      resumeFileUrl: '/assets/resume/Prasad_Thorat_Resume.pdf',
    };
  }
  const activeFromArr = (profile.resumeVersions || []).find(
    (v) => v && (v.status === 'active' || v.isActive === true)
  );
  const candidate = profile.activeResumeVersion || activeFromArr || (profile.resumeVersions || [])[0];
  const verLabel = candidate?.version || `v${profile.resumeVersionNumber || 1}.0`;
  const ts = candidate?.timestamp || profile.updatedAt || null;
  return {
    version: verLabel,
    timestamp: ts,
    publicationDate: candidate?.publicationDate || (ts ? String(ts).slice(0, 10) : null),
    summary: candidate?.summary || 'Latest published ATS resume',
    source: candidate?.source || 'Admin Control Panel',
    resumeFileUrl:
      candidate?.resumeFileUrl ||
      profile.branding?.resumeUrl ||
      '/assets/resume/Prasad_Thorat_Resume.pdf',
    status: 'active',
    isActive: true,
  };
}

/**
 * Strip duplicate temporary versions, mark all prior entries as 'outdated' without heavy
 * nested snapshots, and maintain a single active ATS resume version at index 0.
 */
export function buildCleanedVersionedProfile(previousProfile, mutatedProfile, opts = {}) {
  const {
    summaryText = 'Portfolio & ATS Resume update',
    sourceLabel = 'Admin Control Panel',
    isTemporary = false,
  } = opts;

  const nowIso = new Date().toISOString();
  const prevVer = Number(previousProfile?.resumeVersionNumber || mutatedProfile?.resumeVersionNumber || 1);
  const nextVerNum = Math.max(1, prevVer + 1);
  const versionTag = `v${nextVerNum}.0`;

  const resolvedResumeUrl =
    mutatedProfile?.branding?.resumeUrl ||
    previousProfile?.branding?.resumeUrl ||
    '/assets/resume/Prasad_Thorat_Resume.pdf';

  const activeEntry = {
    version: versionTag,
    timestamp: nowIso,
    publicationDate: nowIso.slice(0, 10),
    summary: summaryText || `ATS Resume & Portfolio update (${versionTag})`,
    source: sourceLabel,
    resumeFileUrl: resolvedResumeUrl,
    status: 'active',
    isActive: true,
  };

  // Deduplicate previous version logs, remove temporary versions, strip bloated nested snapshots,
  // and explicitly mark prior versions as outdated.
  const seenVersions = new Set([versionTag]);
  const outdatedEntries = [];
  const rawPrevList = [
    ...(Array.isArray(previousProfile?.resumeVersions) ? previousProfile.resumeVersions : []),
    ...(Array.isArray(mutatedProfile?.resumeVersions) ? mutatedProfile.resumeVersions : []),
  ];

  for (const item of rawPrevList) {
    if (!item || typeof item !== 'object') continue;
    if (item.status === 'temporary' || String(item.version || '').startsWith('temp')) continue;
    const ver = item.version || 'v1.0';
    if (seenVersions.has(ver)) continue;
    seenVersions.add(ver);
    outdatedEntries.push({
      version: ver,
      timestamp: item.timestamp || previousProfile?.updatedAt || nowIso,
      publicationDate: item.publicationDate || String(item.timestamp || nowIso).slice(0, 10),
      summary: item.summary || 'Superseded version',
      source: item.source || 'Admin Control Panel',
      status: 'outdated',
      isActive: false,
      outdatedAt: item.outdatedAt || nowIso,
    });
    if (outdatedEntries.length >= MAX_VERSION_LOG_HISTORY) break;
  }

  // Never emit bloated transient keys into persisted profile_data
  const {
    tempResumeUrls: _ignoredTemp,
    resumeVersions: _ignoredPrevVers,
    ...cleanRest
  } = mutatedProfile || {};

  if (isTemporary) {
    return cleanRest;
  }

  return {
    ...cleanRest,
    resumeVersionNumber: nextVerNum,
    updatedAt: nowIso,
    activeResumeVersion: activeEntry,
    resumeVersions: [activeEntry, ...outdatedEntries],
  };
}

/**
 * Normalize an incoming profile (from Supabase or localStorage) without bumping version number.
 * Ensures only the latest version is marked active and old duplicate temporary entries are cleaned.
 */
export function normalizeExistingResumeVersions(rawProfile) {
  if (!rawProfile || typeof rawProfile !== 'object') return rawProfile;
  const list = Array.isArray(rawProfile.resumeVersions) ? rawProfile.resumeVersions : [];
  const activeMeta = getActiveResumeMeta(rawProfile);

  const seen = new Set();
  const normalized = [];
  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    if (!item || item.status === 'temporary' || String(item.version || '').startsWith('temp')) continue;
    const ver = item.version || `v${Math.max(1, (rawProfile.resumeVersionNumber || 1) - i)}.0`;
    if (seen.has(ver)) continue;
    seen.add(ver);
    const isFirst = normalized.length === 0;
    normalized.push({
      version: ver,
      timestamp: item.timestamp || rawProfile.updatedAt || new Date().toISOString(),
      publicationDate: item.publicationDate || String(item.timestamp || rawProfile.updatedAt || '').slice(0, 10),
      summary: item.summary || 'Portfolio snapshot',
      source: item.source || 'Admin Control Panel',
      resumeFileUrl: isFirst ? (item.resumeFileUrl || rawProfile.branding?.resumeUrl || '/assets/resume/Prasad_Thorat_Resume.pdf') : undefined,
      status: isFirst ? 'active' : 'outdated',
      isActive: isFirst,
      outdatedAt: isFirst ? undefined : (item.outdatedAt || rawProfile.updatedAt),
    });
    if (normalized.length > MAX_VERSION_LOG_HISTORY + 1) break;
  }

  if (normalized.length === 0) {
    normalized.push(activeMeta);
  }

  const { tempResumeUrls: _stripTemp, ...rest } = rawProfile;
  return {
    ...rest,
    activeResumeVersion: normalized[0],
    resumeVersions: normalized,
  };
}
