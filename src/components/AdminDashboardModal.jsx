import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Cloud,
  Download,
  FileSpreadsheet,
  History,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldCheck,
  Unlink,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { useProfile } from '../context/ProfileContext';
import { CERTIFICATION_CATEGORIES } from '../data/portfolioData';
import { parseLinkedInExportFile } from '../utils/linkedinImportParser';
import { downloadGeneratedResumePdf } from '../utils/resumePdfGenerator';

const FIELD_SYNC_MATRIX = [
  { field: 'Full Name (name)', method: 'LinkedIn OAuth 2.0 OIDC (profile)', supported: true },
  { field: 'Profile Picture URL (picture)', method: 'LinkedIn OAuth 2.0 OIDC (profile)', supported: true },
  { field: 'Verified Email (email)', method: 'LinkedIn OAuth 2.0 OIDC (email)', supported: true },
  { field: 'Professional Headline', method: 'Restricted by LinkedIn OIDC -> Official LinkedIn Export / Admin Editor', supported: false },
  { field: 'About / Summary', method: 'Restricted by LinkedIn OIDC -> Official LinkedIn Export / Admin Editor', supported: false },
  { field: 'Work Experience & Roles', method: 'Restricted by LinkedIn OIDC -> Positions.csv Export / Admin Editor', supported: false },
  { field: 'Education History', method: 'Restricted by LinkedIn OIDC -> Official LinkedIn Export / Admin Editor', supported: false },
  { field: 'Skills', method: 'Restricted by LinkedIn OIDC -> Skills.csv Export / Admin Editor', supported: false },
  { field: 'Certifications & Credentials', method: 'Restricted by LinkedIn OIDC -> Certifications.csv + Original File Upload', supported: false },
  { field: 'Projects & Achievements', method: 'Restricted by LinkedIn OIDC -> Projects.csv / Admin Editor', supported: false },
];

export default function AdminDashboardModal({ open, onClose }) {
  const {
    profile,
    adminAuth,
    refreshServerState,
    loginAdmin,
    logoutAdmin,
    appendVersionAndPublish,
    queuePendingChanges,
    reviewChange,
    resetDatabaseToBaseline,
  } = useProfile();

  const [activeTab, setActiveTab] = useState('linkedin'); // 'linkedin' | 'approvals' | 'sections' | 'certs' | 'resume' | 'history'
  const [adminEmail, setAdminEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [statusMsg, setStatusMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  // Manual Section Editor state
  const [headlineDraft, setHeadlineDraft] = useState(profile.branding?.subtitle || '');
  const [aboutDraft, setAboutDraft] = useState(profile.about || '');
  const [expDraft, setExpDraft] = useState({ organization: '', position: '', duration: '', summary: '' });
  const [projDraft, setProjDraft] = useState({
    name: '',
    category: 'Software Engineering',
    statusGroup: 'In development',
    description: '',
    tech: '',
    githubUrl: '',
    liveUrl: '',
  });
  const [achDraft, setAchDraft] = useState({ date: '', title: '', org: '', category: 'Achievement', summary: '' });

  // Certificate Uploader state
  const [certForm, setCertForm] = useState({
    title: '',
    issuer: '',
    issueDate: '',
    expiryDate: '',
    credentialId: '',
    verificationUrl: '',
    category: CERTIFICATION_CATEGORIES[0],
    skills: '',
  });
  const [certFile, setCertFile] = useState(null);

  if (!open) return null;

  const showStatus = (text, kind = 'info') => {
    setStatusMsg({ text, kind });
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      await loginAdmin({ email: adminEmail.trim(), passcode });
      setPasscode('');
      showStatus('Admin session unlocked.', 'ok');
    } catch (err) {
      showStatus(err.message || 'Authentication failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleLinkedInAction = async (action, payload = {}) => {
    if (!adminAuth.serverReachable) {
      showStatus(
        'LinkedIn OAuth 2.0 server calls require the Vercel serverless deployment (/api/linkedin/*). In local preview, use Official LinkedIn Export (.zip/.csv/.json) below.',
        'warn'
      );
      return;
    }
    setBusy(true);
    setStatusMsg(null);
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
    setStatusMsg(null);
    try {
      const { imported, changes } = await parseLinkedInExportFile(file, profile);
      if (changes.length === 0) {
        showStatus(
          `Parsed ${imported.filesDetected.join(', ') || file.name}: all imported entries match your live portfolio already.`,
          'ok'
        );
      } else {
        queuePendingChanges(changes);
        setActiveTab('approvals');
        showStatus(
          `Imported ${changes.length} new/updated items from ${file.name}. Review and approve each change before publishing.`,
          'ok'
        );
      }
    } catch (err) {
      showStatus(err.message || 'Failed to parse LinkedIn export file', 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleSaveHeadlineAbout = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const next = structuredClone(profile);
      next.branding.subtitle = headlineDraft.trim() || next.branding.subtitle;
      next.about = aboutDraft.trim() || next.about;
      await appendVersionAndPublish(next, 'Updated Headline & Professional Summary', 'Admin Section Editor');
      showStatus('Headline & About updated across Portfolio, Recruiter Mode, and ATS PDF Resume.', 'ok');
    } catch (err) {
      showStatus(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddExperience = async (e) => {
    e.preventDefault();
    if (!expDraft.organization.trim() || !expDraft.position.trim()) return;
    setBusy(true);
    try {
      const next = structuredClone(profile);
      next.experience = [
        {
          id: `exp-${Date.now()}`,
          organization: expDraft.organization.trim(),
          position: expDraft.position.trim(),
          duration: expDraft.duration.trim() || 'Verified Update',
          type: 'Admin Verified Role',
          verifiedFrom: 'Admin Dashboard Entry',
          responsibilities: [expDraft.summary.trim()].filter(Boolean),
        },
        ...(next.experience || []),
      ];
      await appendVersionAndPublish(next, `Added Experience: ${expDraft.position} (${expDraft.organization})`, 'Admin Editor');
      setExpDraft({ organization: '', position: '', duration: '', summary: '' });
      showStatus('Experience added and new ATS Resume version published.', 'ok');
    } catch (err) {
      showStatus(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddProject = async (e) => {
    e.preventDefault();
    if (!projDraft.name.trim()) return;
    setBusy(true);
    try {
      const next = structuredClone(profile);
      next.projects = [
        {
          id: `proj-${Date.now()}`,
          name: projDraft.name.trim(),
          category: projDraft.category.trim() || 'Engineering Project',
          statusGroup: projDraft.statusGroup,
          status: projDraft.statusGroup,
          description: projDraft.description.trim() || 'Added via Admin Dashboard.',
          tech: projDraft.tech.split(',').map((s) => s.trim()).filter(Boolean),
          githubUrl: projDraft.githubUrl.trim() || null,
          liveUrl: projDraft.liveUrl.trim() || null,
          features: [projDraft.description.trim()].filter(Boolean),
        },
        ...(next.projects || []),
      ];
      await appendVersionAndPublish(next, `Added Project: ${projDraft.name}`, 'Admin Editor');
      setProjDraft({ name: '', category: 'Software Engineering', statusGroup: 'In development', description: '', tech: '', githubUrl: '', liveUrl: '' });
      showStatus('Project added to Project Hologram Lab, Recruiter Mode, and Resume.', 'ok');
    } catch (err) {
      showStatus(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddAchievement = async (e) => {
    e.preventDefault();
    if (!achDraft.title.trim() || !achDraft.org.trim()) return;
    setBusy(true);
    try {
      const next = structuredClone(profile);
      next.achievements = [
        {
          date: achDraft.date.trim() || new Date().toISOString().slice(0, 10),
          title: achDraft.title.trim(),
          org: achDraft.org.trim(),
          category: achDraft.category.trim() || 'Achievement',
          certId: null,
          summary: achDraft.summary.trim() || achDraft.title.trim(),
        },
        ...(next.achievements || []),
      ];
      await appendVersionAndPublish(next, `Added Achievement: ${achDraft.title}`, 'Admin Editor');
      setAchDraft({ date: '', title: '', org: '', category: 'Achievement', summary: '' });
      showStatus('Achievement published to Career Achievement Hall & Resume.', 'ok');
    } catch (err) {
      showStatus(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadCertificate = async (e) => {
    e.preventDefault();
    if (!certForm.title.trim() || !certForm.issuer.trim()) {
      showStatus('Certificate title and issuing organization are required.', 'error');
      return;
    }
    if (!certFile) {
      showStatus('Please attach the original certificate file (PDF, JPG, PNG, or WEBP).', 'error');
      return;
    }

    setBusy(true);
    setStatusMsg(null);
    try {
      let uploadedMeta = null;

      if (adminAuth.serverReachable && adminAuth.capabilities.blobStorageConfigured) {
        const fd = new FormData();
        fd.append('file', certFile);
        const upRes = await fetch('/api/upload-cert', { method: 'POST', body: fd });
        const upJson = await upRes.json().catch(() => ({}));
        if (!upRes.ok) throw new Error(upJson.error || 'Server upload failed');
        uploadedMeta = upJson;
      } else {
        // Local preview Data URL for browser verification without exposing external servers
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Failed to read selected file'));
          reader.readAsDataURL(certFile);
        });
        uploadedMeta = {
          fileUrl: dataUrl,
          fileType: certFile.type === 'application/pdf' ? 'pdf' : 'image',
          sourceFilename: certFile.name,
        };
      }

      const newCert = {
        id: `uploaded-${Date.now()}`,
        title: certForm.title.trim(),
        issuer: certForm.issuer.trim(),
        issueDate: certForm.issueDate.trim() || new Date().toISOString().slice(0, 10),
        expiryDate: certForm.expiryDate.trim() || null,
        credentialId: certForm.credentialId.trim() || null,
        verificationUrl: certForm.verificationUrl.trim() || null,
        category: certForm.category,
        skills: certForm.skills.split(',').map((s) => s.trim()).filter(Boolean),
        fileType: uploadedMeta.fileType,
        fileUrl: uploadedMeta.fileUrl,
        thumbnailUrl: uploadedMeta.fileType === 'image' ? uploadedMeta.fileUrl : '/assets/profile-avatar.jpg',
        sourceFilename: uploadedMeta.sourceFilename,
        needsReview: false,
      };

      const next = structuredClone(profile);
      next.certificates = [newCert, ...(next.certificates || [])];
      await appendVersionAndPublish(next, `Uploaded verified certificate: ${newCert.title}`, 'Certificate Uploader');

      setCertForm({
        title: '',
        issuer: '',
        issueDate: '',
        expiryDate: '',
        credentialId: '',
        verificationUrl: '',
        category: CERTIFICATION_CATEGORIES[0],
        skills: '',
      });
      setCertFile(null);
      showStatus(`Certificate "${newCert.title}" added to Certification Hall, Recruiter Mode, and ATS Resume.`, 'ok');
    } catch (err) {
      showStatus(err.message || 'Certificate upload failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const pendingChanges = adminAuth.adminState?.pendingChanges || [];
  const syncHistory = adminAuth.adminState?.syncHistory || [];
  const liState = adminAuth.adminState?.linkedin || {};
  const caps = adminAuth.capabilities || {};

  return (
    <div className="sp-modal-overlay" style={{ zIndex: 60 }} onClick={onClose} role="dialog" aria-modal="true">
      <div className="sp-modal-box sp-glass" style={{ maxWidth: 1060 }} onClick={(e) => e.stopPropagation()}>
        <div className="sp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(0, 245, 212, 0.14)', border: '1px solid rgba(0, 245, 212, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00f5d4' }}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>
                PRIVATE ADMIN CONTROL // LINKEDIN &amp; RESUME SYNC ENGINE
              </div>
              <h2 className="sp-font-display" style={{ fontSize: 18, fontWeight: 800 }}>
                ADMIN SYNC DASHBOARD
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

        <div className="sp-modal-body" style={{ display: 'grid', gap: 18 }}>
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
            /* Admin Sign-In Gate */
            <div style={{ maxWidth: 520, margin: '18px auto', width: '100%', padding: 24, borderRadius: 16, background: 'rgba(8, 15, 28, 0.94)', border: '1px solid var(--border)', display: 'grid', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Lock size={20} color="#00f5d4" />
                <div>
                  <h3 style={{ fontSize: 17, fontWeight: 700 }}>Admin Authentication Required</h3>
                  <div style={{ fontSize: 12.5, color: '#9ab0c9' }}>
                    Restricted to Prasad Sudhir Thorat. Sensitive changes require approval before publishing.
                  </div>
                </div>
              </div>

              <div className="sp-badge" style={{ color: adminAuth.serverReachable ? '#00f5d4' : '#fbbf24' }}>
                {adminAuth.serverReachable
                  ? 'Vercel Server Security Active (HMAC HttpOnly Cookie + Private Blob)'
                  : 'Static Local Preview Mode — No Server API on 4173; browser storage active'}
              </div>

              <form onSubmit={handleLoginSubmit} style={{ display: 'grid', gap: 10 }}>
                <label className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>
                  SUPABASE ADMIN EMAIL (OPTIONAL — LEAVE BLANK FOR PASSCODE)
                </label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="saiprasadthorat29@gmail.com (optional for Supabase login)"
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 9, background: '#040812', border: '1px solid var(--border)', color: '#eef6ff' }}
                />
                <label className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>
                  PASSWORD / ADMIN PASSCODE
                </label>
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={adminAuth.serverReachable ? 'Enter password or admin passcode...' : 'Enter local preview passcode...'}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 9, background: '#040812', border: '1px solid var(--border)', color: '#eef6ff' }}
                />
                <button type="submit" disabled={busy} className="sp-btn sp-btn-primary">
                  <KeyRound size={15} /> {busy ? 'Verifying...' : 'Unlock Admin Dashboard'}
                </button>
              </form>

              {adminAuth.serverReachable && caps.linkedinOAuthConfigured && (
                <a href="/api/linkedin/auth?purpose=admin_login" className="sp-btn">
                  <Link2 size={15} color="#38bdf8" /> Sign In with Authorized LinkedIn Account (OIDC)
                </a>
              )}
            </div>
          ) : (
            /* Authenticated Admin Control Plane */
            <>
              {/* Admin Section Tabs */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[
                  { id: 'linkedin', label: 'LinkedIn API & Import' },
                  { id: 'approvals', label: `Pending Approvals (${pendingChanges.length})` },
                  { id: 'sections', label: 'Manage Resume Sections' },
                  { id: 'certs', label: `Upload Certificate (${profile.certificates?.length || 0})` },
                  { id: 'resume', label: `Resume Versions (${profile.resumeVersions?.length || 1})` },
                  { id: 'history', label: `Sync History (${syncHistory.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    className={`sp-btn ${activeTab === t.id ? 'sp-btn-primary' : ''}`}
                    onClick={() => setActiveTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {activeTab === 'linkedin' && (
                <div style={{ display: 'grid', gap: 16 }}>
                  {/* Official OAuth 2.0 Connection Card */}
                  <div style={{ padding: 18, borderRadius: 14, background: 'rgba(10, 17, 32, 0.94)', border: '1px solid rgba(56, 189, 248, 0.35)', display: 'grid', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                      <div>
                        <div className="sp-font-mono" style={{ fontSize: 11, color: '#38bdf8' }}>
                          OFFICIAL LINKEDIN OAUTH 2.0 + OPENID CONNECT
                        </div>
                        <h3 style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>
                          {liState.connected ? `Connected: ${liState.name || liState.email}` : 'LinkedIn OAuth Not Connected'}
                        </h3>
                      </div>
                      <span className="sp-badge" style={{ color: liState.connected ? '#00f5d4' : '#fbbf24' }}>
                        {liState.connected ? 'OIDC Active' : caps.linkedinOAuthConfigured ? 'Ready to Connect' : 'Needs LinkedIn Client ID/Secret on Server'}
                      </span>
                    </div>

                    <div style={{ fontSize: 13, color: '#9ab0c9', lineHeight: 1.6 }}>
                      Requested Scopes: <strong style={{ color: '#eef6ff' }}>openid, profile, email</strong> (`GET /v2/userinfo`). Standard LinkedIn Developer apps do not expose Headline, Experience, Education, Skills, Certifications, or Projects via API. Redirect URI:{' '}
                      <code style={{ color: '#00f5d4' }}>{caps.linkedinRedirectUri || '/api/linkedin/callback'}</code>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      {adminAuth.serverReachable ? (
                        caps.linkedinOAuthConfigured ? (
                          <a href="/api/linkedin/auth" className="sp-btn sp-btn-primary">
                            <Link2 size={14} /> {liState.connected ? 'Reconnect LinkedIn' : 'Connect LinkedIn Account'}
                          </a>
                        ) : (
                          <span className="sp-badge" style={{ color: '#fbbf24', padding: '7px 12px' }}>
                            Add LINKEDIN_CLIENT_ID &amp; LINKEDIN_CLIENT_SECRET in Vercel Env Vars to enable OAuth button
                          </span>
                        )
                      ) : (
                        <span className="sp-badge" style={{ color: '#fbbf24', padding: '7px 12px' }}>
                          OAuth requires Vercel deployment; use Official LinkedIn Archive Import below locally
                        </span>
                      )}

                      <button className="sp-btn" disabled={busy || !liState.connected} onClick={() => handleLinkedInAction('sync_now')}>
                        <RefreshCw size={14} /> Sync Now (OIDC)
                      </button>
                      {liState.connected && (
                        <button className="sp-btn sp-btn-amber" disabled={busy} onClick={() => handleLinkedInAction('disconnect')}>
                          <Unlink size={14} /> Disconnect LinkedIn
                        </button>
                      )}
                    </div>

                    {/* Automatic Schedule */}
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', paddingTop: 6, borderTop: '1px solid var(--border-soft)' }}>
                      <span className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>
                        <Clock size={12} style={{ verticalAlign: 'middle' }} /> Auto OIDC Cron Schedule:
                      </span>
                      {['manual', 'daily', 'weekly'].map((sched) => (
                        <button
                          key={sched}
                          className={`sp-btn ${(liState.schedule || 'manual') === sched ? 'sp-btn-primary' : ''}`}
                          style={{ padding: '4px 10px', fontSize: 11 }}
                          disabled={busy || !adminAuth.serverReachable}
                          onClick={() => handleLinkedInAction('update_schedule', { schedule: sched })}
                        >
                          {sched.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Official LinkedIn Data Export Fallback */}
                  <div style={{ padding: 18, borderRadius: 14, background: 'rgba(10, 17, 32, 0.94)', border: '1px solid rgba(16, 185, 129, 0.35)', display: 'grid', gap: 10 }}>
                    <div className="sp-font-mono" style={{ fontSize: 11, color: '#10b981', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <FileSpreadsheet size={14} /> OFFICIAL FALLBACK SYNC // LINKEDIN DATA EXPORT IMPORTER
                    </div>
                    <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.55 }}>
                      Download your official LinkedIn data archive (<code>LinkedIn → Settings &amp; Privacy → Data Privacy → Get a copy of your data</code>) and upload the <strong>.zip</strong>, <strong>.csv</strong> (<code>Profile.csv</code>, <code>Positions.csv</code>, <code>Certifications.csv</code>, <code>Skills.csv</code>, <code>Projects.csv</code>), or <strong>.json</strong> file here. Every detected diff enters Pending Approvals before publishing.
                    </p>
                    <label className="sp-btn sp-btn-primary" style={{ width: 'fit-content' }}>
                      <Upload size={14} /> Import LinkedIn Export (.zip / .csv / .json)
                      <input type="file" accept=".zip,.csv,.json" onChange={handleArchiveImport} style={{ display: 'none' }} />
                    </label>
                  </div>

                  {/* Honest Field Synchronization Matrix */}
                  <div style={{ padding: 16, borderRadius: 14, background: 'rgba(7, 13, 25, 0.94)', border: '1px solid var(--border-soft)' }}>
                    <div className="sp-font-mono" style={{ fontSize: 11, color: '#fbbf24', marginBottom: 10 }}>
                      HONEST PERMISSION &amp; FIELD SYNCHRONIZATION MATRIX
                    </div>
                    <div style={{ display: 'grid', gap: 6 }}>
                      {FIELD_SYNC_MATRIX.map((row) => (
                        <div key={row.field} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '7px 10px', borderRadius: 8, background: 'rgba(15, 23, 42, 0.6)', fontSize: 12.5 }}>
                          <strong style={{ color: '#eef6ff' }}>{row.field}</strong>
                          <span className="sp-font-mono" style={{ fontSize: 11, color: row.supported ? '#00f5d4' : '#fbbf24' }}>
                            {row.method}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'approvals' && (
                <div style={{ display: 'grid', gap: 12 }}>
                  {pendingChanges.length === 0 ? (
                    <div style={{ padding: 28, textAlign: 'center', borderRadius: 12, border: '1px dashed var(--border-soft)', color: '#9ab0c9' }}>
                      No pending profile changes awaiting approval. Sync via LinkedIn OAuth or upload an Official LinkedIn Export to queue updates.
                    </div>
                  ) : (
                    pendingChanges.map((chg) => (
                      <div key={chg.id} style={{ padding: 16, borderRadius: 12, background: 'rgba(10, 17, 32, 0.92)', border: '1px solid rgba(251, 191, 36, 0.35)', display: 'grid', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                          <strong>{chg.label}</strong>
                          <span className="sp-badge" style={{ color: '#fbbf24' }}>{chg.source}</span>
                        </div>
                        <div style={{ fontSize: 12.5, color: '#9ab0c9' }}>
                          <div><strong>Current:</strong> {typeof chg.oldValue === 'string' ? chg.oldValue || '(empty)' : JSON.stringify(chg.oldValue || 'None')}</div>
                          <div style={{ color: '#00f5d4', marginTop: 4 }}>
                            <strong>Proposed:</strong> {typeof chg.newValue === 'string' ? chg.newValue : JSON.stringify(chg.newValue).slice(0, 240)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button className="sp-btn sp-btn-primary" disabled={busy} onClick={() => reviewChange(chg.id, 'approve')}>
                            <CheckCircle2 size={14} /> Approve &amp; Publish
                          </button>
                          <button className="sp-btn" disabled={busy} onClick={() => reviewChange(chg.id, 'reject')}>
                            <XCircle size={14} /> Reject
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'sections' && (
                <div style={{ display: 'grid', gap: 18 }}>
                  <form onSubmit={handleSaveHeadlineAbout} style={{ padding: 16, borderRadius: 12, background: 'rgba(10, 17, 32, 0.92)', border: '1px solid var(--border-soft)', display: 'grid', gap: 10 }}>
                    <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>HEADLINE &amp; PROFESSIONAL SUMMARY</div>
                    <input
                      value={headlineDraft}
                      onChange={(e) => setHeadlineDraft(e.target.value)}
                      placeholder="Professional headline..."
                      style={{ padding: '9px 12px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }}
                    />
                    <textarea
                      rows={3}
                      value={aboutDraft}
                      onChange={(e) => setAboutDraft(e.target.value)}
                      placeholder="About / Summary..."
                      style={{ padding: '9px 12px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }}
                    />
                    <button type="submit" disabled={busy} className="sp-btn sp-btn-primary" style={{ width: 'fit-content' }}>
                      <CheckCircle2 size={14} /> Publish Headline &amp; Summary Update
                    </button>
                  </form>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 14 }}>
                    <form onSubmit={handleAddExperience} style={{ padding: 16, borderRadius: 12, background: 'rgba(10, 17, 32, 0.92)', border: '1px solid var(--border-soft)', display: 'grid', gap: 8 }}>
                      <div className="sp-font-mono" style={{ fontSize: 11, color: '#f59e0b' }}>ADD EXPERIENCE</div>
                      <input value={expDraft.position} onChange={(e) => setExpDraft({ ...expDraft, position: e.target.value })} placeholder="Role / Position *" style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                      <input value={expDraft.organization} onChange={(e) => setExpDraft({ ...expDraft, organization: e.target.value })} placeholder="Organization *" style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                      <input value={expDraft.duration} onChange={(e) => setExpDraft({ ...expDraft, duration: e.target.value })} placeholder="Duration (e.g. Jan 2027 – Mar 2027)" style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                      <input value={expDraft.summary} onChange={(e) => setExpDraft({ ...expDraft, summary: e.target.value })} placeholder="Key responsibility" style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                      <button type="submit" disabled={busy} className="sp-btn"><Plus size={14} /> Add Experience</button>
                    </form>

                    <form onSubmit={handleAddProject} style={{ padding: 16, borderRadius: 12, background: 'rgba(10, 17, 32, 0.92)', border: '1px solid var(--border-soft)', display: 'grid', gap: 8 }}>
                      <div className="sp-font-mono" style={{ fontSize: 11, color: '#a855f7' }}>ADD PROJECT</div>
                      <input value={projDraft.name} onChange={(e) => setProjDraft({ ...projDraft, name: e.target.value })} placeholder="Project Name *" style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                      <select value={projDraft.statusGroup} onChange={(e) => setProjDraft({ ...projDraft, statusGroup: e.target.value })} style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }}>
                        <option value="Completed and deployed">Completed and deployed</option>
                        <option value="In development">In development</option>
                        <option value="Planned concepts">Planned concepts</option>
                      </select>
                      <input value={projDraft.tech} onChange={(e) => setProjDraft({ ...projDraft, tech: e.target.value })} placeholder="Tech stack (comma-separated)" style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                      <input value={projDraft.githubUrl} onChange={(e) => setProjDraft({ ...projDraft, githubUrl: e.target.value })} placeholder="GitHub Repo URL (optional)" style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                      <input value={projDraft.description} onChange={(e) => setProjDraft({ ...projDraft, description: e.target.value })} placeholder="Concise description" style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                      <button type="submit" disabled={busy} className="sp-btn"><Plus size={14} /> Add Project</button>
                    </form>

                    <form onSubmit={handleAddAchievement} style={{ padding: 16, borderRadius: 12, background: 'rgba(10, 17, 32, 0.92)', border: '1px solid var(--border-soft)', display: 'grid', gap: 8 }}>
                      <div className="sp-font-mono" style={{ fontSize: 11, color: '#fbbf24' }}>ADD ACHIEVEMENT</div>
                      <input value={achDraft.title} onChange={(e) => setAchDraft({ ...achDraft, title: e.target.value })} placeholder="Achievement Title *" style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                      <input value={achDraft.org} onChange={(e) => setAchDraft({ ...achDraft, org: e.target.value })} placeholder="Organization *" style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                      <input value={achDraft.date} onChange={(e) => setAchDraft({ ...achDraft, date: e.target.value })} placeholder="Date (YYYY-MM-DD)" style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                      <input value={achDraft.summary} onChange={(e) => setAchDraft({ ...achDraft, summary: e.target.value })} placeholder="Summary" style={{ padding: '8px 10px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                      <button type="submit" disabled={busy} className="sp-btn"><Plus size={14} /> Add Achievement</button>
                    </form>
                  </div>
                </div>
              )}

              {activeTab === 'certs' && (
                <form onSubmit={handleUploadCertificate} style={{ padding: 18, borderRadius: 14, background: 'rgba(10, 17, 32, 0.92)', border: '1px solid rgba(16, 185, 129, 0.35)', display: 'grid', gap: 12 }}>
                  <div className="sp-font-mono" style={{ fontSize: 11, color: '#10b981' }}>
                    UPLOAD ORIGINAL CERTIFICATE (UPDATES CERTIFICATION HALL + RECRUITER MODE + ATS PDF RESUME)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 10 }}>
                    <input value={certForm.title} onChange={(e) => setCertForm({ ...certForm, title: e.target.value })} placeholder="Certificate Title *" style={{ padding: '9px 12px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                    <input value={certForm.issuer} onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })} placeholder="Issuing Organization *" style={{ padding: '9px 12px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                    <input value={certForm.issueDate} onChange={(e) => setCertForm({ ...certForm, issueDate: e.target.value })} placeholder="Issue Date (YYYY-MM-DD)" style={{ padding: '9px 12px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                    <input value={certForm.credentialId} onChange={(e) => setCertForm({ ...certForm, credentialId: e.target.value })} placeholder="Credential ID (optional)" style={{ padding: '9px 12px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                    <input value={certForm.verificationUrl} onChange={(e) => setCertForm({ ...certForm, verificationUrl: e.target.value })} placeholder="Verification URL (https://...)" style={{ padding: '9px 12px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                    <select value={certForm.category} onChange={(e) => setCertForm({ ...certForm, category: e.target.value })} style={{ padding: '9px 12px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }}>
                      {CERTIFICATION_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <input value={certForm.skills} onChange={(e) => setCertForm({ ...certForm, skills: e.target.value })} placeholder="Skills acquired (comma-separated)" style={{ padding: '9px 12px', borderRadius: 8, background: '#040812', border: '1px solid var(--border-soft)', color: '#eef6ff' }} />
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    <label className="sp-btn">
                      <Upload size={14} /> {certFile ? certFile.name : 'Choose Original Certificate (PDF/JPG/PNG)'}
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setCertFile(e.target.files?.[0] || null)} style={{ display: 'none' }} />
                    </label>
                    <button type="submit" disabled={busy} className="sp-btn sp-btn-primary">
                      <Award size={14} /> {busy ? 'Uploading...' : 'Verify & Publish Certificate'}
                    </button>
                  </div>
                </form>
              )}

              {activeTab === 'resume' && (
                <div style={{ display: 'grid', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                    <div>
                      <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>
                        RESUME VERSIONS ({profile.resumeVersions?.length || 1} STORED)
                      </div>
                      <div style={{ fontSize: 13, color: '#9ab0c9' }}>
                        Latest build: <strong>v{profile.resumeVersionNumber || 1}.0</strong> • Updated {new Date(profile.updatedAt).toLocaleString()}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="sp-btn sp-btn-primary" onClick={() => downloadGeneratedResumePdf(profile)}>
                        <Download size={14} /> Download Latest ATS PDF
                      </button>
                      <button className="sp-btn" onClick={resetDatabaseToBaseline}>
                        <RotateCcw size={14} /> Reset to Baseline
                      </button>
                    </div>
                  </div>
                  {(profile.resumeVersions || []).map((v, i) => (
                    <div key={`${v.version}-${i}`} style={{ padding: 14, borderRadius: 10, background: 'rgba(10, 17, 32, 0.9)', border: '1px solid var(--border-soft)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                      <div>
                        <strong style={{ color: '#00f5d4' }}>{v.version}</strong> — {v.summary}
                        <div className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9', marginTop: 2 }}>{new Date(v.timestamp).toLocaleString()}</div>
                      </div>
                      <button
                        className="sp-btn"
                        onClick={() => downloadGeneratedResumePdf(v.snapshot ? { ...v.snapshot, resumeVersions: profile.resumeVersions } : profile, v)}
                      >
                        <Download size={13} /> Download {v.version}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'history' && (
                <div style={{ display: 'grid', gap: 8 }}>
                  {syncHistory.length === 0 ? (
                    <div style={{ padding: 24, textAlign: 'center', color: '#9ab0c9' }}>No sync events recorded yet.</div>
                  ) : (
                    syncHistory.map((item) => (
                      <div key={item.id} style={{ padding: 12, borderRadius: 10, background: 'rgba(10, 17, 32, 0.9)', border: '1px solid var(--border-soft)', fontSize: 13 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ color: '#38bdf8' }}>{item.source}</strong>
                          <span className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>{new Date(item.timestamp).toLocaleString()}</span>
                        </div>
                        <div style={{ color: '#cbd5e1', marginTop: 4 }}>{item.summary}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
