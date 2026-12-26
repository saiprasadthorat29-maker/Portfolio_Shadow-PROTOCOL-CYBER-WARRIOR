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

const DB_STORAGE_KEY = 'shadow_protocol_profile_db_v2';
const CAT_STORAGE_KEY = 'shadow_protocol_category_overrides_v1';

const DEFAULT_ABOUT =
  'Integrated B.Tech Computer Science & Engineering student at Sanjivani University (2nd Year) specializing in Software Engineering, Cybersecurity, Applied Artificial Intelligence, and Innovation. Cybersecurity Intern at InternsPort Innovation Pvt. Ltd., Vice President of RISE Club, and author/co-author of IEEE OCIT 2026 & IGI Global research manuscripts.';

export function createBaselineProfile() {
  return {
    branding: { ...BRANDING },
    about: DEFAULT_ABOUT,
    education: { ...EDUCATION_DATA },
    experience: [...EXPERIENCE_DATA],
    projects: [...PROJECTS_DATA],
    research: [...RESEARCH_DATA],
    skills: [...SKILL_MATRIX_DATA],
    certificates: [...initialCertificates],
    achievements: [...ACHIEVEMENT_TIMELINE],
    resumeVersionNumber: 1,
    updatedAt: '2026-12-25T17:00:00.000Z',
    resumeVersions: [
      {
        version: 'v1.0',
        timestamp: '2026-12-25T17:00:00.000Z',
        summary: 'Initial verified SHADOW PROTOCOL portfolio & resume snapshot',
        snapshot: null,
      },
    ],
  };
}

const ProfileContext = createContext(null);

export function ProfileProvider({ children }) {
  const [profile, setProfile] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DB_STORAGE_KEY) || 'null');
      if (saved && saved.branding) return saved;
    } catch {
      // ignore storage errors
    }
    return createBaselineProfile();
  });

  const [categoryOverrides, setCategoryOverrides] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CAT_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const [adminAuth, setAdminAuth] = useState({
    checked: false,
    serverReachable: false,
    authenticated: false,
    localDevMode: false,
    adminUser: null,
    capabilities: {
      passcodeConfigured: false,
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
          setProfile(pJson.profile);
          persistLocal(pJson.profile);
        }
      }

      if (authRes.ok && authCt.includes('application/json')) {
        const aJson = await authRes.json();
        setAdminAuth((prev) => ({
          ...prev,
          checked: true,
          serverReachable: true,
          authenticated: Boolean(aJson.authenticated),
          adminUser: aJson.adminUser,
          capabilities: aJson.capabilities || prev.capabilities,
          adminState: aJson.adminState || prev.adminState,
        }));
        return;
      }
    } catch {
      // Static vite preview / localhost fallback
    }

    // Load local pending queue / history if static preview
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
  }, [persistLocal]);

  useEffect(() => {
    refreshServerState();
  }, [refreshServerState]);

  const effectiveCertificates = useMemo(() => {
    return (profile.certificates || []).map((c) =>
      categoryOverrides[c.id] ? { ...c, category: categoryOverrides[c.id] } : c
    );
  }, [profile.certificates, categoryOverrides]);

  const effectiveProfile = useMemo(
    () => ({
      ...profile,
      certificates: effectiveCertificates,
    }),
    [profile, effectiveCertificates]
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

  const appendVersionAndPublish = useCallback(
    async (mutatedProfile, summaryText, sourceLabel = 'Admin Dashboard') => {
      const nowIso = new Date().toISOString();
      const nextVerNum = (profile.resumeVersionNumber || 1) + 1;
      const versionTag = `v${nextVerNum}.0`;

      const { resumeVersions: _prevVers, ...snapshotData } = mutatedProfile;
      const nextProfile = {
        ...mutatedProfile,
        resumeVersionNumber: nextVerNum,
        updatedAt: nowIso,
        resumeVersions: [
          {
            version: versionTag,
            timestamp: nowIso,
            summary: summaryText || `Profile & Resume update (${versionTag})`,
            snapshot: snapshotData,
          },
          ...(profile.resumeVersions || []),
        ].slice(0, 12),
      };

      setProfile(nextProfile);
      persistLocal(nextProfile);

      if (adminAuth.serverReachable && adminAuth.authenticated) {
        const res = await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profile: nextProfile,
            historyNote: summaryText,
            historySource: sourceLabel,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Failed to publish to Vercel Blob');
        }
        await refreshServerState();
      } else {
        const nextHist = [
          {
            id: `hist-${Date.now()}`,
            timestamp: nowIso,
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
      }
      return nextProfile;
    },
    [profile, adminAuth, persistLocal, refreshServerState]
  );

  const loginAdmin = useCallback(
    async (credentials) => {
      const payload =
        typeof credentials === 'string'
          ? { passcode: credentials }
          : { email: credentials?.email || '', passcode: credentials?.passcode || credentials?.password || '' };

      if (adminAuth.serverReachable) {
        const res = await fetch('/api/admin/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'login', ...payload }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Invalid credentials');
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
        adminUser: { email: payload.email || 'local-preview@shadow-protocol', via: 'local-preview' },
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
      adminUser: null,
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

      // Server-originated OIDC pending change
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
    setProfile(base);
    persistLocal(base);
    try {
      localStorage.removeItem('shadow_protocol_local_pending_v1');
      localStorage.removeItem('shadow_protocol_local_history_v1');
    } catch {
      // ignore
    }
    if (adminAuth.serverReachable && adminAuth.authenticated) {
      await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: base,
          historyNote: 'Reset portfolio & resume database to baseline verified files.',
          historySource: 'Admin Reset',
        }),
      });
      await refreshServerState();
    }
  }, [adminAuth, persistLocal, refreshServerState]);

  const value = {
    profile: effectiveProfile,
    adminAuth,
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
