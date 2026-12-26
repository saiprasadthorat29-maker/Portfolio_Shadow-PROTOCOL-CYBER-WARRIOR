import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import initialCertificates from '../data/certificates.json';
import {
  ACHIEVEMENT_TIMELINE,
  BRANDING,
  EDUCATION_DATA,
  EXPERIENCE_DATA,
  PROJECTS_DATA,
  RESEARCH_DATA,
  SKILL_MATRIX_DATA,
} from '../data/portfolioData';
import { DISTRICTS, CITY_FILLER_BUILDINGS } from '../data/districts';
import { supabase } from '../lib/supabaseClient';
import {
  MAX_ROLLBACK_BACKUPS,
  buildCleanedVersionedProfile,
  normalizeExistingResumeVersions,
} from '../utils/resumeVersionControl';

const DB_STORAGE_KEY = 'shadow_protocol_profile_db_v2';
const CAT_STORAGE_KEY = 'shadow_protocol_category_overrides_v1';
const LOCAL_BACKUPS_KEY = 'shadow_protocol_local_backups_v1';

const DEFAULT_ABOUT =
  'Integrated B.Tech Computer Science & Engineering student at Sanjivani University (2nd Year) specializing in Software Engineering, Cybersecurity, Applied Artificial Intelligence, and Innovation. Cybersecurity Intern at InternsPort Innovation Pvt. Ltd., Vice President of RISE Club, and author/co-author of IEEE OCIT 2026 & IGI Global research manuscripts.';

export function createBaselineProfile() {
  return {
    branding: {
      ...BRANDING,
      welcomeText: `WELCOME IN ${BRANDING.cityName} WORLD`,
      resumeUrl: '/assets/resume/Prasad_Thorat_Resume.pdf',
    },
    about: DEFAULT_ABOUT,
    education: { ...EDUCATION_DATA },
    experience: [...EXPERIENCE_DATA],
    projects: [...PROJECTS_DATA],
    research: [...RESEARCH_DATA],
    skills: [...SKILL_MATRIX_DATA],
    certificates: [...initialCertificates],
    achievements: [...ACHIEVEMENT_TIMELINE],
    buildings: {}, // { [buildingId]: { name, shortName, subtitle, color, stationLabel, stationMessage, lightBoost } }
    customBuildings: [], // User-created walkable 3D buildings from Admin Panel
    resumeVersionNumber: 1,
    updatedAt: '2026-12-25T17:00:00.000Z',
    activeResumeVersion: {
      version: 'v1.0',
      timestamp: '2026-12-25T17:00:00.000Z',
      publicationDate: '2026-12-25',
      summary: 'Initial verified SHADOW PROTOCOL portfolio & resume snapshot',
      resumeFileUrl: '/assets/resume/Prasad_Thorat_Resume.pdf',
      status: 'active',
      isActive: true,
    },
    resumeVersions: [
      {
        version: 'v1.0',
        timestamp: '2026-12-25T17:00:00.000Z',
        publicationDate: '2026-12-25',
        summary: 'Initial verified SHADOW PROTOCOL portfolio & resume snapshot',
        resumeFileUrl: '/assets/resume/Prasad_Thorat_Resume.pdf',
        status: 'active',
        isActive: true,
      },
    ],
  };
}

function sanitizeCertificateRecord(c) {
  if (!c || typeof c !== 'object') return c;
  const badThumb = !c.thumbnailUrl || String(c.thumbnailUrl).includes('profile-avatar');
  return {
    ...c,
    thumbnailUrl: badThumb ? (c.fileType === 'image' ? c.fileUrl || null : null) : c.thumbnailUrl,
  };
}

function mergeWithDefaults(raw) {
  const base = createBaselineProfile();
  if (!raw || typeof raw !== 'object') return base;
  return normalizeExistingResumeVersions({
    ...base,
    ...raw,
    branding: { ...base.branding, ...(raw.branding || {}) },
    education: { ...base.education, ...(raw.education || {}) },
    certificates: Array.isArray(raw.certificates)
      ? raw.certificates.map(sanitizeCertificateRecord)
      : base.certificates,
    buildings: { ...(raw.buildings || {}) },
    customBuildings: Array.isArray(raw.customBuildings) ? raw.customBuildings : [],
  });
}

const ProfileContext = createContext(null);

export function ProfileProvider({ children }) {
  const [profile, setProfile] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DB_STORAGE_KEY) || 'null');
      if (saved && saved.branding) return mergeWithDefaults(saved);
    } catch {
      // ignore storage errors
    }
    return createBaselineProfile();
  });

  // Staged draft & live preview toggle before publishing
  const [draftProfile, setDraftProfile] = useState(null);
  const [previewDraftLive, setPreviewDraftLive] = useState(false);

  const [categoryOverrides, setCategoryOverrides] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CAT_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const [backups, setBackups] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_BACKUPS_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [adminAuth, setAdminAuth] = useState({
    checked: false,
    serverReachable: false,
    authenticated: false,
    localDevMode: false,
    role: null,
    capabilities: {
      passcodeConfigured: false,
      supabaseAuthConfigured: Boolean(supabase),
      linkedinOAuthConfigured: false,
      blobStorageConfigured: false,
      supportedOidcFields: ['sub', 'name', 'given_name', 'family_name', 'picture', 'locale', 'email', 'email_verified'],
      restrictedOrUnavailableViaStandardApi: [
        'headline',
        'about',
        'experience',
        'education',
        'skills',
        'certifications',
        'projects',
        'achievements',
      ],
    },
    adminState: {
      linkedin: { connected: false, schedule: 'manual', scopesGranted: [] },
      pendingChanges: [],
      syncHistory: [],
    },
  });

  const persistLocal = useCallback((nextProfile) => {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(nextProfile));
    } catch {
      // ignore storage quota
    }
  }, []);

  const fetchBackups = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/backups', { headers: { Accept: 'application/json' } });
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const json = await res.json();
        if (Array.isArray(json.backups)) {
          setBackups(json.backups);
        }
      }
    } catch {
      // fallback to local backups
    }
  }, []);

  const refreshServerState = useCallback(async () => {
    try {
      const [profRes, authRes] = await Promise.all([
        fetch('/api/profile', { headers: { Accept: 'application/json' } }),
        fetch('/api/admin/auth', { headers: { Accept: 'application/json' } }),
      ]);

      const profCt = profRes.headers.get('content-type') || '';
      const authCt = authRes.headers.get('content-type') || '';

      if (profRes.ok && profCt.includes('application/json')) {
        const pJson = await profRes.json();
        if (pJson.exists && pJson.profile?.branding) {
          const merged = mergeWithDefaults(pJson.profile);
          setProfile(merged);
          persistLocal(merged);
        }
      }

      if (authRes.ok && authCt.includes('application/json')) {
        const aJson = await authRes.json();
        setAdminAuth((prev) => ({
          ...prev,
          checked: true,
          serverReachable: true,
          authenticated: Boolean(aJson.authenticated),
          role: aJson.adminUser?.role || (aJson.authenticated ? 'admin' : null),
          capabilities: aJson.capabilities || prev.capabilities,
          adminState: aJson.adminState || prev.adminState,
        }));
        if (aJson.authenticated) {
          fetchBackups();
        }
        return;
      }
    } catch {
      // Static vite preview fallback
    }

    // Fallback: query Supabase public portfolio_state directly over HTTPS when running on static Vite preview
    if (supabase) {
      try {
        const { data } = await supabase
          .from('portfolio_state')
          .select('profile_data')
          .eq('id', 'main')
          .maybeSingle();
        if (data?.profile_data?.branding) {
          const merged = mergeWithDefaults(data.profile_data);
          setProfile(merged);
          persistLocal(merged);
        }
      } catch {
        // ignore offline fallback
      }
    }

    let localQueue = [];
    let localHistory = [];
    try {
      localQueue = JSON.parse(localStorage.getItem('shadow_protocol_local_pending_v1') || '[]');
      localHistory = JSON.parse(localStorage.getItem('shadow_protocol_local_history_v1') || '[]');
    } catch {
      // ignore
    }

    setAdminAuth((prev) => ({
      ...prev,
      checked: true,
      serverReachable: false,
      localDevMode: prev.localDevMode,
      adminState: {
        ...prev.adminState,
        pendingChanges: localQueue,
        syncHistory: localHistory,
      },
    }));
  }, [persistLocal, fetchBackups]);

  useEffect(() => {
    refreshServerState();
  }, [refreshServerState]);

  const activeSourceProfile = previewDraftLive && draftProfile ? draftProfile : profile;

  const effectiveCertificates = useMemo(() => {
    return (activeSourceProfile.certificates || []).map((c) =>
      categoryOverrides[c.id] ? { ...c, category: categoryOverrides[c.id] } : c
    );
  }, [activeSourceProfile.certificates, categoryOverrides]);

  // Apply building name/interior overrides dynamically to both Districts and City Buildings
  const effectiveDistricts = useMemo(() => {
    const overrides = activeSourceProfile.buildings || {};
    return DISTRICTS.map((d) => (overrides[d.id] ? { ...d, ...overrides[d.id] } : d));
  }, [activeSourceProfile.buildings]);

  const effectiveCityBuildings = useMemo(() => {
    const overrides = activeSourceProfile.buildings || {};
    const combined = [
      ...CITY_FILLER_BUILDINGS,
      ...(Array.isArray(activeSourceProfile.customBuildings) ? activeSourceProfile.customBuildings : []),
    ];
    return combined.map((b) => (overrides[b.id] ? { ...b, ...overrides[b.id] } : b));
  }, [activeSourceProfile.buildings, activeSourceProfile.customBuildings]);

  const effectiveProfile = useMemo(
    () => ({
      ...activeSourceProfile,
      certificates: effectiveCertificates,
    }),
    [activeSourceProfile, effectiveCertificates]
  );

  const changeCertificateCategory = useCallback((certId, newCat) => {
    setCategoryOverrides((prev) => {
      const next = { ...prev, [certId]: newCat };
      try {
        localStorage.setItem(CAT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const recordLocalBackup = useCallback((snap, reason) => {
    const cleanSnap = normalizeExistingResumeVersions(snap);
    const entry = {
      id: Date.now(),
      version_label: `v${cleanSnap.resumeVersionNumber || 1}.0`,
      reason: reason || 'Automatic Rollback Backup',
      created_at: new Date().toISOString(),
      snapshot: cleanSnap,
    };
    setBackups((prev) => {
      const next = [entry, ...prev].slice(0, MAX_ROLLBACK_BACKUPS);
      try {
        localStorage.setItem(LOCAL_BACKUPS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const appendVersionAndPublish = useCallback(
    async (
      mutatedProfile,
      summaryText,
      sourceLabel = 'Admin Control Panel',
      backupReason = null,
      obsoleteResumePaths = []
    ) => {
      const previousSnapshot = profile;
      const nextProfile = buildCleanedVersionedProfile(previousSnapshot, mutatedProfile, {
        summaryText,
        sourceLabel,
      });

      if (adminAuth.serverReachable && adminAuth.authenticated) {
        // Publish to server FIRST; server verifies write before adding safeguard backup & pruning to 5 backups / deleting obsolete files
        const res = await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profile: nextProfile,
            historyNote: summaryText,
            historySource: sourceLabel,
            backupReason: backupReason || summaryText,
            obsoleteResumePaths,
          }),
        });
        const respJson = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(respJson.error || 'Failed to publish to Supabase / server');
        }
        const verifiedProfile = respJson.profile
          ? mergeWithDefaults(respJson.profile)
          : nextProfile;
        setProfile(verifiedProfile);
        setDraftProfile(null);
        setPreviewDraftLive(false);
        persistLocal(verifiedProfile);
        if (Array.isArray(respJson.backups)) {
          setBackups(respJson.backups);
        } else {
          recordLocalBackup(previousSnapshot, backupReason || summaryText || 'Pre-publish backup');
        }
        await refreshServerState();
        return verifiedProfile;
      }

      // Local preview mode: verify state persistence succeeds BEFORE recording/pruning rollback backup
      try {
        persistLocal(nextProfile);
        setProfile(nextProfile);
        setDraftProfile(null);
        setPreviewDraftLive(false);
        recordLocalBackup(previousSnapshot, backupReason || summaryText || 'Pre-publish backup');
      } catch (err) {
        throw new Error(err?.message || 'Local publish failed; existing backups untouched.');
      }

      const nextHist = [
        {
          id: `hist-${Date.now()}`,
          timestamp: nextProfile.updatedAt,
          source: sourceLabel,
          summary: summaryText,
          status: 'approved',
        },
        ...(adminAuth.adminState.syncHistory || []),
      ].slice(0, 40);
      try {
        localStorage.setItem('shadow_protocol_local_history_v1', JSON.stringify(nextHist));
      } catch {
        // ignore
      }
      setAdminAuth((prev) => ({
        ...prev,
        adminState: { ...prev.adminState, syncHistory: nextHist },
      }));
      return nextProfile;
    },
    [profile, adminAuth, persistLocal, refreshServerState, recordLocalBackup]
  );

  // Stage changes in Draft without publishing yet
  const stageDraftChange = useCallback(
    (mutator) => {
      setDraftProfile((prevDraft) => {
        const base = structuredClone(prevDraft || profile);
        return mutator(base);
      });
    },
    [profile]
  );

  const discardDraft = useCallback(() => {
    setDraftProfile(null);
    setPreviewDraftLive(false);
  }, []);

  const publishDraft = useCallback(
    async (summaryText = 'Published staged admin changes') => {
      if (!draftProfile) return null;
      return appendVersionAndPublish(draftProfile, summaryText, 'Admin Control Panel');
    },
    [draftProfile, appendVersionAndPublish]
  );

  const createManualBackup = useCallback(
    async (reason = 'Manual Snapshot Backup') => {
      if (adminAuth.serverReachable && adminAuth.authenticated) {
        const res = await fetch('/api/admin/backups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'create', reason, snapshot: profile }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Failed to create backup');
        if (Array.isArray(data.backups)) {
          setBackups(data.backups);
          return data;
        }
      }
      recordLocalBackup(profile, reason);
      return { ok: true };
    },
    [adminAuth, profile, recordLocalBackup]
  );

  const runVersionCleanup = useCallback(async () => {
    if (adminAuth.serverReachable && adminAuth.authenticated) {
      const res = await fetch('/api/admin/backups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cleanup' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Version cleanup failed');
      if (Array.isArray(data.backups)) setBackups(data.backups);
      return data;
    }
    const cleaned = normalizeExistingResumeVersions(profile);
    setProfile(cleaned);
    persistLocal(cleaned);
    let deletedLocalBackups = 0;
    setBackups((prev) => {
      if (prev.length <= MAX_ROLLBACK_BACKUPS) return prev;
      deletedLocalBackups = prev.length - MAX_ROLLBACK_BACKUPS;
      const pruned = prev.slice(0, MAX_ROLLBACK_BACKUPS);
      try {
        localStorage.setItem(LOCAL_BACKUPS_KEY, JSON.stringify(pruned));
      } catch {
        // ignore
      }
      return pruned;
    });
    return {
      ok: true,
      cleanup: { keptBackups: Math.min(backups.length, MAX_ROLLBACK_BACKUPS), deletedBackupIds: deletedLocalBackups ? ['local-old'] : [] },
    };
  }, [adminAuth, profile, persistLocal, backups.length]);

  const restoreBackupById = useCallback(
    async (backupId) => {
      if (adminAuth.serverReachable && adminAuth.authenticated) {
        const res = await fetch('/api/admin/backups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'restore', backupId }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Backup restore failed');
        if (data.profile) {
          const merged = mergeWithDefaults(data.profile);
          setProfile(merged);
          persistLocal(merged);
        }
        if (Array.isArray(data.backups)) setBackups(data.backups);
        setDraftProfile(null);
        setPreviewDraftLive(false);
        return;
      }

      const localTarget = backups.find((b) => b.id === backupId);
      if (!localTarget?.snapshot) throw new Error('Backup snapshot not found');
      await appendVersionAndPublish(
        mergeWithDefaults(localTarget.snapshot),
        `Restored backup (${localTarget.version_label})`,
        'Backup Restore',
        `Safeguard before restoring ${localTarget.version_label}`
      );
    },
    [adminAuth, backups, persistLocal, appendVersionAndPublish]
  );

  const uploadAssetFile = useCallback(
    async (file, folder = 'certificates') => {
      if (!file) throw new Error('No file selected');
      if (adminAuth.serverReachable && adminAuth.authenticated) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', folder);
        const upRes = await fetch('/api/upload-cert', { method: 'POST', body: fd });
        const upJson = await upRes.json().catch(() => ({}));
        if (!upRes.ok) throw new Error(upJson.error || 'Upload failed');
        return upJson;
      }
      // Static preview fallback: convert to data URL
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
      return {
        ok: true,
        storage: 'local-preview',
        fileUrl: dataUrl,
        fileType: file.type === 'application/pdf' ? 'pdf' : 'image',
        sourceFilename: file.name,
      };
    },
    [adminAuth.serverReachable, adminAuth.authenticated]
  );

  const loginAdmin = useCallback(
    async (credentials) => {
      const payload =
        typeof credentials === 'string'
          ? { passcode: credentials }
          : { passcode: credentials?.passcode || credentials?.password || '' };

      if (adminAuth.serverReachable) {
        const res = await fetch('/api/admin/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'login', ...payload }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Invalid admin password');
        await refreshServerState();
        return true;
      }
      if (!payload.passcode || String(payload.passcode).trim().length < 4) {
        throw new Error('Enter at least 4 characters to unlock local preview admin mode.');
      }
      setAdminAuth((prev) => ({
        ...prev,
        authenticated: true,
        localDevMode: true,
        role: 'admin',
      }));
      return true;
    },
    [adminAuth.serverReachable, refreshServerState]
  );

  const logoutAdmin = useCallback(async () => {
    if (adminAuth.serverReachable) {
      await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
    }
    setAdminAuth((prev) => ({
      ...prev,
      authenticated: false,
      localDevMode: false,
      role: null,
    }));
  }, [adminAuth.serverReachable]);

  const queuePendingChanges = useCallback(
    (newChanges) => {
      const nextQueue = [...newChanges, ...(adminAuth.adminState.pendingChanges || [])].slice(0, 40);
      try {
        localStorage.setItem('shadow_protocol_local_pending_v1', JSON.stringify(nextQueue));
      } catch {
        // ignore
      }
      setAdminAuth((prev) => ({
        ...prev,
        adminState: { ...prev.adminState, pendingChanges: nextQueue },
      }));
    },
    [adminAuth.adminState.pendingChanges]
  );

  const applySingleChangeToProfile = useCallback((baseProfile, change) => {
    const draft = structuredClone(baseProfile);
    if (change.field === 'branding.subtitle') {
      draft.branding.subtitle = change.newValue;
    } else if (change.field === 'branding.playerName') {
      draft.branding.playerName = change.newValue;
    } else if (change.field === 'branding.linkedinPicture') {
      draft.branding.avatarUrl = change.newValue;
    } else if (change.field === 'about') {
      draft.about = change.newValue;
    } else if (change.field === 'certificates.add' && change.newValue) {
      draft.certificates = [change.newValue, ...(draft.certificates || [])];
    } else if (change.field === 'experience.add' && change.newValue) {
      draft.experience = [change.newValue, ...(draft.experience || [])];
    } else if (change.field === 'projects.add' && change.newValue) {
      draft.projects = [change.newValue, ...(draft.projects || [])];
    } else if (change.field === 'skills.add' && Array.isArray(change.newValue)) {
      const firstCat = draft.skills?.[0];
      if (firstCat) {
        const extra = change.newValue.map((name) => ({
          name,
          level: null,
          evidence: `Imported via ${change.source} (awaiting project/cert verification for proficiency rating)`,
        }));
        draft.skills[0] = {
          ...firstCat,
          skills: [...(firstCat.skills || []), ...extra],
        };
      }
    }
    return draft;
  }, []);

  const reviewChange = useCallback(
    async (changeId, decision) => {
      const serverItem = adminAuth.serverReachable
        ? (adminAuth.adminState.pendingChanges || []).find((c) => c.id === changeId)
        : null;

      if (adminAuth.serverReachable && serverItem?.source?.includes('OIDC')) {
        const res = await fetch('/api/linkedin/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'review_change', changeId, decision }),
        });
        if (!res.ok) throw new Error('Failed to review OIDC change');
        await refreshServerState();
        return;
      }

      const target = (adminAuth.adminState.pendingChanges || []).find((c) => c.id === changeId);
      if (!target) return;
      const remaining = (adminAuth.adminState.pendingChanges || []).filter((c) => c.id !== changeId);
      try {
        localStorage.setItem('shadow_protocol_local_pending_v1', JSON.stringify(remaining));
      } catch {
        // ignore
      }
      setAdminAuth((prev) => ({
        ...prev,
        adminState: { ...prev.adminState, pendingChanges: remaining },
      }));

      if (decision === 'approve') {
        const updated = applySingleChangeToProfile(profile, target);
        await appendVersionAndPublish(updated, `Approved: ${target.label}`, target.source);
      }
    },
    [adminAuth, profile, applySingleChangeToProfile, appendVersionAndPublish, refreshServerState]
  );

  const resetDatabaseToBaseline = useCallback(async () => {
    const base = createBaselineProfile();
    await appendVersionAndPublish(base, 'Reset portfolio & resume database to baseline verified files.', 'Admin Reset', 'Auto-backup before Reset to Baseline');
    try {
      localStorage.removeItem('shadow_protocol_local_pending_v1');
    } catch {
      // ignore
    }
  }, [appendVersionAndPublish]);

  const value = {
    profile: effectiveProfile,
    publishedProfile: profile,
    draftProfile,
    hasDraftChanges: Boolean(draftProfile),
    previewDraftLive,
    setPreviewDraftLive,
    stageDraftChange,
    discardDraft,
    publishDraft,
    effectiveDistricts,
    effectiveCityBuildings,
    effectiveAllBuildings: [...effectiveDistricts, ...effectiveCityBuildings],
    adminAuth,
    backups,
    createManualBackup,
    restoreBackupById,
    runVersionCleanup,
    uploadAssetFile,
    refreshServerState,
    loginAdmin,
    logoutAdmin,
    changeCertificateCategory,
    appendVersionAndPublish,
    queuePendingChanges,
    reviewChange,
    resetDatabaseToBaseline,
  };

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside ProfileProvider');
  return ctx;
}
