import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Unlink,
  Upload,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useProfile } from '../context/ProfileContext';
import { parseLinkedInExportFile } from '../utils/linkedinImportParser';
import { downloadGeneratedResumePdf } from '../utils/resumePdfGenerator';
import {
  BuildingsCrudManager,
  CareerSkillsCrudManager,
  CertificatesCrudManager,
  ProfileContactEditor,
  ProjectsCrudManager,
  ResearchCrudManager,
} from './AdminCrudTabs';

const FIELD_SYNC_MATRIX = [
  { field: 'Full Name (name)', method: 'LinkedIn OAuth 2.0 OIDC (profile)', supported: true },
  { field: 'Profile Picture URL (picture)', method: 'LinkedIn OAuth 2.0 OIDC (profile)', supported: true },
  { field: 'Verified Email (email)', method: 'LinkedIn OAuth 2.0 OIDC (email)', supported: true },
  { field: 'Headline / About / Experience / Skills / Certs', method: 'LinkedIn Export Archive / Supabase CRUD Studio', supported: false },
];

export default function AdminDashboardModal({ open, onClose }) {
  const {
    profile,
    publishedProfile,
    draftProfile,
    hasDraftChanges,
    previewDraftLive,
    setPreviewDraftLive,
    stageDraftChange,
    discardDraft,
    publishDraft,
    effectiveAllBuildings,
    adminAuth,
    backups,
    createManualBackup,
    restoreBackupById,
    uploadAssetFile,
    refreshServerState,
    loginAdmin,
    logoutAdmin,
    appendVersionAndPublish,
    queuePendingChanges,
    reviewChange,
    resetDatabaseToBaseline,
  } = useProfile();

  const [activeTab, setActiveTab] = useState('profile');
  const [passcode, setPasscode] = useState('');
  const [statusMsg, setStatusMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  if (!open) return null;

  const showStatus = (text, kind = 'info') => setStatusMsg({ text, kind });

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      await loginAdmin({ passcode });
      setPasscode('');
      showStatus('Admin session unlocked with role-based permissions.', 'ok');
    } catch (err) {
      showStatus(err.message || 'Authentication failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const applyCrudMutation = async (mutator, summary, asDraft = false) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      if (asDraft) {
        stageDraftChange(mutator);
        showStatus(`Staged "${summary}" into Draft Preview. Toggle "Preview Draft Live" or click "Publish Draft".`, 'info');
      } else {
        const next = mutator(structuredClone(draftProfile || publishedProfile));
        await appendVersionAndPublish(next, summary, 'Admin Control Panel');
        showStatus(`Published: ${summary} (backup created & Supabase updated).`, 'ok');
      }
    } catch (err) {
      showStatus(err.message || 'Save failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const confirmAndDelete = async () => {
    if (!deleteConfirm) return;
    setBusy(true);
    try {
      const next = deleteConfirm.applyDelete(structuredClone(draftProfile || publishedProfile));
      await appendVersionAndPublish(
        next,
        `Deleted ${deleteConfirm.label}`,
        'Admin Control Panel',
        `Safeguard backup before deleting ${deleteConfirm.label}`
      );
      showStatus(`Deleted ${deleteConfirm.label}. A backup snapshot was saved in Backups.`, 'ok');
      setDeleteConfirm(null);
    } catch (err) {
      showStatus(err.message || 'Deletion failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadFile = async (file, folder) => {
    setBusy(true);
    try {
      return await uploadAssetFile(file, folder);
    } finally {
      setBusy(false);
    }
  };

  const handleLinkedInAction = async (action, payload = {}) => {
    if (!adminAuth.serverReachable) {
      showStatus('LinkedIn OAuth 2.0 server calls require Vercel serverless deployment (/api/linkedin/*). Use LinkedIn Export Import below locally.', 'warn');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/linkedin/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
      await refreshServerState();
      showStatus(`LinkedIn action "${action}" completed.`, 'ok');
    } catch (err) {
      showStatus(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleArchiveImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const { imported, changes } = await parseLinkedInExportFile(file, profile);
      if (changes.length === 0) {
        showStatus(`Parsed ${imported.filesDetected.join(', ') || file.name}: everything matches your live portfolio already.`, 'ok');
      } else {
        queuePendingChanges(changes);
        setActiveTab('linkedin');
        showStatus(`Imported ${changes.length} diffs from ${file.name} into Pending Approvals.`, 'ok');
      }
    } catch (err) {
      showStatus(err.message || 'Import failed', 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const pendingChanges = adminAuth.adminState?.pendingChanges || [];
  const syncHistory = adminAuth.adminState?.syncHistory || [];
  const liState = adminAuth.adminState?.linkedin || {};
  const caps = adminAuth.capabilities || {};

  return (
    <div className="sp-modal-overlay" style={{ zIndex: 60 }} onClick={onClose} role="dialog" aria-modal="true">
      <div className="sp-modal-box sp-glass" style={{ maxWidth: 1140 }} onClick={(e) => e.stopPropagation()}>
        <div className="sp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(0, 245, 212, 0.14)', border: '1px solid rgba(0, 245, 212, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00f5d4' }}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>
                SHADOW PROTOCOL // ADMIN CONTROL PANEL (SUPABASE CRUD + RLS)
              </div>
              <h2 className="sp-font-display" style={{ fontSize: 18, fontWeight: 800 }}>
                PORTFOLIO &amp; 3D WORLD ADMIN
              </h2>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {adminAuth.authenticated && (
              <button className="sp-btn" onClick={logoutAdmin}>
                <LogOut size={14} /> Lock Admin
              </button>
            )}
            <button className="sp-btn" onClick={onClose}>
              <X size={16} /> CLOSE [ESC]
            </button>
          </div>
        </div>

        <div className="sp-modal-body" style={{ display: 'grid', gap: 16 }}>
          {statusMsg && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                fontSize: 13,
                border: `1px solid ${statusMsg.kind === 'error' ? '#f43f5e' : statusMsg.kind === 'warn' ? '#f59e0b' : '#00f5d4'}`,
                background: statusMsg.kind === 'error' ? 'rgba(244,63,94,0.14)' : statusMsg.kind === 'warn' ? 'rgba(245,158,11,0.14)' : 'rgba(0,245,212,0.1)',
                color: '#eef6ff',
              }}
            >
              {statusMsg.text}
            </div>
          )}

          {!adminAuth.authenticated ? (
            <div style={{ maxWidth: 480, margin: '18px auto', width: '100%', padding: 24, borderRadius: 16, background: 'rgba(8, 15, 28, 0.94)', border: '1px solid var(--border)', display: 'grid', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Lock size={20} color="#00f5d4" />
                <div>
                  <h3 style={{ fontSize: 17, fontWeight: 700 }}>Admin Authentication Required</h3>
                  <div style={{ fontSize: 12.5, color: '#9ab0c9' }}>
                    Role-based access protected via Supabase Auth &amp; Row Level Security.
                  </div>
                </div>
              </div>

              <div className="sp-badge" style={{ color: adminAuth.serverReachable ? '#00f5d4' : '#fbbf24' }}>
                {adminAuth.serverReachable
                  ? 'Supabase RLS + HttpOnly Server Auth Active'
                  : 'Static Local Preview Mode — Enter preview passcode to test CRUD'}
              </div>

              <form onSubmit={handleLoginSubmit} style={{ display: 'grid', gap: 10 }}>
                <label className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>
                  ADMIN PASSWORD
                </label>
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter admin password..."
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 9, background: '#040812', border: '1px solid var(--border)', color: '#eef6ff' }}
                />
                <button type="submit" disabled={busy} className="sp-btn sp-btn-primary">
                  <KeyRound size={15} /> {busy ? 'Verifying...' : 'Unlock Admin Dashboard'}
                </button>
              </form>
            </div>
          ) : (
            <>
              {/* Draft Preview & Live Publish Safeguard Bar */}
              <div style={{ padding: '11px 14px', borderRadius: 12, background: hasDraftChanges ? 'rgba(245,158,11,0.14)' : 'rgba(10,17,32,0.9)', border: `1px solid ${hasDraftChanges ? '#fbbf24' : 'var(--border-soft)'}`, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="sp-badge" style={{ color: hasDraftChanges ? '#fbbf24' : '#00f5d4' }}>
                    {hasDraftChanges ? 'UNPUBLISHED DRAFT STAGED' : `LIVE PUBLISHED • v${publishedProfile.resumeVersionNumber || 1}.0`}
                  </span>
                  {hasDraftChanges && (
                    <button type="button" className={`sp-btn ${previewDraftLive ? 'sp-btn-primary' : ''}`} style={{ padding: '5px 10px', fontSize: 11 }} onClick={() => setPreviewDraftLive((v) => !v)}>
                      <Eye size={13} /> {previewDraftLive ? 'Previewing Draft in App & 3D' : 'Preview Draft Live'}
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {hasDraftChanges && (
                    <>
                      <button type="button" disabled={busy} className="sp-btn sp-btn-primary" style={{ padding: '6px 12px' }} onClick={() => publishDraft('Published staged CRUD edits')}>
                        <CheckCircle2 size={13} /> Publish Draft to Live
                      </button>
                      <button type="button" disabled={busy} className="sp-btn" style={{ padding: '6px 12px' }} onClick={discardDraft}>
                        Discard Draft
                      </button>
                    </>
                  )}
                  <button type="button" disabled={busy} className="sp-btn" style={{ padding: '6px 11px' }} onClick={() => createManualBackup('Manual Admin Snapshot')}>
                    <Database size={13} /> Create Backup
                  </button>
                </div>
              </div>

              {/* Primary CRUD Navigation Tabs */}
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {[
                  { id: 'profile', label: 'Profile & Resume', icon: <UserCheck size={13} /> },
                  { id: 'certs', label: `Certificates (${profile.certificates?.length || 0})`, icon: <Award size={13} /> },
                  { id: 'projects', label: `Projects (${profile.projects?.length || 0})`, icon: <Cpu size={13} /> },
                  { id: 'research', label: `Research (${profile.research?.length || 0})`, icon: <BookOpen size={13} /> },
                  { id: 'career', label: 'Exp / Edu / Skills / Awards', icon: <Briefcase size={13} /> },
                  { id: 'buildings', label: `3D Buildings (${effectiveAllBuildings.length})`, icon: <Building2 size={13} /> },
                  { id: 'backups', label: `Backups & Versions (${backups.length})`, icon: <Database size={13} /> },
                  { id: 'linkedin', label: `LinkedIn & Log (${pendingChanges.length})`, icon: <Link2 size={13} /> },
                ].map((t) => (
                  <button key={t.id} className={`sp-btn ${activeTab === t.id ? 'sp-btn-primary' : ''}`} style={{ padding: '7px 11px', fontSize: 11.5 }} onClick={() => setActiveTab(t.id)}>
                    {t.icon} {t.label}
                  </button>
                ))}
              </div>

              {activeTab === 'profile' && (
                <ProfileContactEditor profile={profile} onApplyChange={applyCrudMutation} onUploadFile={handleUploadFile} busy={busy} />
              )}

              {activeTab === 'certs' && (
                <CertificatesCrudManager profile={profile} onApplyChange={applyCrudMutation} onUploadFile={handleUploadFile} onRequestDelete={setDeleteConfirm} busy={busy} />
              )}

              {activeTab === 'projects' && (
                <ProjectsCrudManager profile={profile} onApplyChange={applyCrudMutation} onUploadFile={handleUploadFile} onRequestDelete={setDeleteConfirm} busy={busy} />
              )}

              {activeTab === 'research' && (
                <ResearchCrudManager profile={profile} onApplyChange={applyCrudMutation} onUploadFile={handleUploadFile} onRequestDelete={setDeleteConfirm} busy={busy} />
              )}

              {activeTab === 'career' && (
                <CareerSkillsCrudManager profile={profile} onApplyChange={applyCrudMutation} onUploadFile={handleUploadFile} onRequestDelete={setDeleteConfirm} busy={busy} />
              )}

              {activeTab === 'buildings' && (
                <BuildingsCrudManager
                  allBuildings={effectiveAllBuildings}
                  profile={profile}
                  onApplyChange={applyCrudMutation}
                  onRequestDelete={setDeleteConfirm}
                  busy={busy}
                />
              )}

              {activeTab === 'backups' && (
                <div style={{ display: 'grid', gap: 16 }}>
                  <div style={{ padding: 14, borderRadius: 12, background: 'rgba(10,17,32,0.92)', border: '1px solid var(--border-soft)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                    <div>
                      <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>SUPABASE BACKUPS &amp; ATS RESUME VERSIONS</div>
                      <div style={{ fontSize: 13, color: '#9ab0c9' }}>Every publish or deletion creates a rollback backup in `public.portfolio_backups`.</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button className="sp-btn sp-btn-primary" onClick={() => downloadGeneratedResumePdf(profile)}>
                        <Download size={14} /> Download Latest ATS PDF
                      </button>
                      <button className="sp-btn sp-btn-amber" onClick={() => setDeleteConfirm({ label: 'ALL custom edits (Reset to Baseline)', applyDelete: () => { resetDatabaseToBaseline(); return publishedProfile; } })}>
                        <RotateCcw size={14} /> Reset to Baseline
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gap: 8 }}>
                    {backups.map((b) => (
                      <div key={b.id} style={{ padding: 12, borderRadius: 10, background: 'rgba(10,17,32,0.9)', border: '1px solid var(--border-soft)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                        <div>
                          <strong style={{ color: '#00f5d4' }}>{b.version_label}</strong> — {b.reason}
                          <div className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>{new Date(b.created_at).toLocaleString()}</div>
                        </div>
                        <button type="button" disabled={busy} className="sp-btn" onClick={() => restoreBackupById(b.id)}>
                          <RotateCcw size={13} /> Restore Backup
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'linkedin' && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <div style={{ padding: 16, borderRadius: 12, background: 'rgba(10,17,32,0.92)', border: '1px solid rgba(56,189,248,0.35)', display: 'grid', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <strong>{liState.connected ? `Connected: ${liState.name || 'Authorized Account'}` : 'LinkedIn OAuth 2.0 (OIDC)'}</strong>
                      <span className="sp-badge">{liState.connected ? 'Connected' : caps.linkedinOAuthConfigured ? 'Ready' : 'Needs LINKEDIN_CLIENT_ID/SECRET'}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {adminAuth.serverReachable && caps.linkedinOAuthConfigured && (
                        <a href="/api/linkedin/auth" className="sp-btn sp-btn-primary"><Link2 size={13} /> Connect LinkedIn</a>
                      )}
                      <button className="sp-btn" disabled={busy || !liState.connected} onClick={() => handleLinkedInAction('sync_now')}><RefreshCw size={13} /> Sync Now</button>
                      {liState.connected && <button className="sp-btn sp-btn-amber" onClick={() => handleLinkedInAction('disconnect')}><Unlink size={13} /> Disconnect</button>}
                      <label className="sp-btn sp-btn-primary"><Upload size={13} /> Import LinkedIn Archive (.zip/.csv/.json)<input type="file" accept=".zip,.csv,.json" onChange={handleArchiveImport} style={{ display: 'none' }} /></label>
                    </div>
                    {FIELD_SYNC_MATRIX.map((r) => (
                      <div key={r.field} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#9ab0c9' }}>
                        <span>{r.field}</span><span style={{ color: r.supported ? '#00f5d4' : '#fbbf24' }}>{r.method}</span>
                      </div>
                    ))}
                  </div>

                  {pendingChanges.map((chg) => (
                    <div key={chg.id} style={{ padding: 12, borderRadius: 10, background: 'rgba(10,17,32,0.92)', border: '1px solid #fbbf24', display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                      <div><strong>{chg.label}</strong> <span className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>({chg.source})</span></div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="sp-btn sp-btn-primary" onClick={() => reviewChange(chg.id, 'approve')}>Approve</button>
                        <button className="sp-btn" onClick={() => reviewChange(chg.id, 'reject')}>Reject</button>
                      </div>
                    </div>
                  ))}

                  {syncHistory.slice(0, 12).map((h) => (
                    <div key={h.id} style={{ padding: 10, borderRadius: 8, background: 'rgba(10,17,32,0.85)', fontSize: 12.5 }}>
                      <strong style={{ color: '#38bdf8' }}>{h.source}:</strong> {h.summary} <span className="sp-font-mono" style={{ fontSize: 10.5, color: '#9ab0c9' }}>({new Date(h.timestamp).toLocaleString()})</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Deletion Safeguard Confirmation Modal */}
        {deleteConfirm && (
          <div className="sp-modal-overlay" style={{ zIndex: 70 }} onClick={() => setDeleteConfirm(null)}>
            <div className="sp-glass" style={{ maxWidth: 440, padding: 22, borderRadius: 14, borderColor: '#f43f5e' }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#f43f5e', marginBottom: 10 }}>
                <AlertTriangle size={20} />
                <strong className="sp-font-display">CONFIRM PERMANENT DELETION</strong>
              </div>
              <p style={{ fontSize: 13.5, color: '#cbd5e1', lineHeight: 1.55, marginBottom: 16 }}>
                Are you sure you want to permanently remove <strong>{deleteConfirm.label}</strong>? An automatic backup snapshot will be saved in `portfolio_backups` before applying this change.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="sp-btn" onClick={() => setDeleteConfirm(null)}>Cancel</button>
                <button type="button" disabled={busy} className="sp-btn sp-btn-amber" onClick={confirmAndDelete}>
                  <Trash2 size={14} /> Confirm Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
