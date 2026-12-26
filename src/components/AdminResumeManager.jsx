import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Database,
  Download,
  Eye,
  FileCode2,
  FileText,
  History,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { createResumeBlobUrl, downloadGeneratedResumePdf } from '../utils/resumePdfGenerator';
import { getActiveResumeMeta } from '../utils/resumeVersionControl';

/**
 * Private Admin-Only Resume & Version Manager:
 * - Only mounted inside authenticated AdminDashboardModal.
 * - Supports uploading/replacing active PDF resume with validation & preview BEFORE publishing.
 * - Allows editing resume summary/headline/contact content and previewing BOTH PDF and Word (.docx).
 * - Exposes Format Selection (1. Download as PDF .pdf, 2. Download as Word .docx) strictly to Admin.
 * - Tracks active vs outdated versions & manages the latest 5 rollback backups in Supabase.
 */
export default function AdminResumeManager({
  profile,
  backups,
  busy,
  onApplyChange,
  onUploadFile,
  onCreateBackup,
  onRestoreBackup,
  onRunCleanup,
  onRequestReset,
}) {
  const activeMeta = getActiveResumeMeta(profile);
  const versions = profile.resumeVersions || [];
  const supersededUploadsRef = React.useRef(new Set());

  const [form, setForm] = useState({
    playerName: profile.branding?.playerName || '',
    subtitle: profile.branding?.subtitle || '',
    university: profile.branding?.university || '',
    email: profile.branding?.email || '',
    personalEmail: profile.branding?.personalEmail || '',
    linkedin: profile.branding?.linkedin || '',
    github: profile.branding?.github || '',
    calendly: profile.branding?.calendly || '',
    resumeUrl: profile.branding?.resumeUrl || '/assets/resume/Prasad_Thorat_Resume.pdf',
    about: profile.about || '',
  });

  useEffect(() => {
    setForm({
      playerName: profile.branding?.playerName || '',
      subtitle: profile.branding?.subtitle || '',
      university: profile.branding?.university || '',
      email: profile.branding?.email || '',
      personalEmail: profile.branding?.personalEmail || '',
      linkedin: profile.branding?.linkedin || '',
      github: profile.branding?.github || '',
      calendly: profile.branding?.calendly || '',
      resumeUrl: profile.branding?.resumeUrl || '/assets/resume/Prasad_Thorat_Resume.pdf',
      about: profile.about || '',
    });
  }, [profile]);

  const [previewFormat, setPreviewFormat] = useState('pdf'); // 'pdf' | 'docx'
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [docxBusy, setDocxBusy] = useState(false);
  const [resumeUploadError, setResumeUploadError] = useState(null);
  const [resumeUploadStatus, setResumeUploadStatus] = useState('');
  const [cleanupResult, setCleanupResult] = useState(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);

  const previewProfile = useMemo(
    () => ({
      ...profile,
      branding: {
        ...profile.branding,
        playerName: form.playerName,
        subtitle: form.subtitle,
        university: form.university,
        email: form.email,
        personalEmail: form.personalEmail,
        linkedin: form.linkedin,
        github: form.github,
        calendly: form.calendly,
        resumeUrl: form.resumeUrl,
      },
      about: form.about,
    }),
    [profile, form]
  );

  useEffect(() => {
    const url = createResumeBlobUrl(previewProfile, activeMeta);
    setPdfBlobUrl(url);
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [previewProfile, activeMeta]);

  const handleUploadReplacementPdf = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeUploadError(null);
    setResumeUploadStatus('');

    if (file.type !== 'application/pdf') {
      setResumeUploadError('Validation rejected: Resume uploads must be valid PDF (.pdf) documents.');
      e.target.value = '';
      return;
    }
    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      setResumeUploadError('Validation rejected: PDF file size must be between 1 byte and 10 MB.');
      e.target.value = '';
      return;
    }

    try {
      // Client-side %PDF magic byte check before touching server
      const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
      if (head[0] !== 0x25 || head[1] !== 0x50 || head[2] !== 0x44 || head[3] !== 0x46) {
        setResumeUploadError('Validation rejected: Invalid PDF header signature.');
        e.target.value = '';
        return;
      }

      if (form.resumeUrl && form.resumeUrl.includes('/resumes/')) {
        supersededUploadsRef.current.add(form.resumeUrl);
      }

      const uploaded = await onUploadFile(file, 'resumes');
      if (uploaded?.fileUrl) {
        setForm((prev) => ({ ...prev, resumeUrl: uploaded.fileUrl }));
        setResumeUploadStatus(
          `Uploaded "${file.name}" (${(file.size / 1024).toFixed(1)} KB). Preview & click "Publish New Active Version" to activate and prune old files.`
        );
      }
    } catch (err) {
      setResumeUploadError(err?.message || 'Resume upload failed.');
    }
    e.target.value = '';
  };

  const handlePublishVersion = async (asDraft = false) => {
    const obsoleteList = [...supersededUploadsRef.current].filter((u) => u !== form.resumeUrl);
    await onApplyChange(
      (draft) => {
        draft.branding = {
          ...draft.branding,
          playerName: form.playerName.trim(),
          subtitle: form.subtitle.trim(),
          university: form.university.trim(),
          email: form.email.trim(),
          personalEmail: form.personalEmail.trim(),
          linkedin: form.linkedin.trim(),
          github: form.github.trim(),
          calendly: form.calendly.trim(),
          resumeUrl: form.resumeUrl.trim(),
        };
        draft.about = form.about.trim();
        return draft;
      },
      `Published ATS Resume update (superseded ${activeMeta.version})`,
      asDraft,
      obsoleteList
    );
    if (!asDraft) {
      supersededUploadsRef.current.clear();
      setResumeUploadStatus('');
    }
  };

  const handleAdminDownloadPdf = () => {
    downloadGeneratedResumePdf(previewProfile, activeMeta);
    setDownloadMenuOpen(false);
  };

  const handleAdminDownloadDocx = async () => {
    setDocxBusy(true);
    try {
      const { downloadGeneratedResumeDocx } = await import('../utils/resumeDocxGenerator');
      await downloadGeneratedResumeDocx(previewProfile, activeMeta);
      setDownloadMenuOpen(false);
    } catch (err) {
      setResumeUploadError(err?.message || 'Word (.docx) export failed.');
    } finally {
      setDocxBusy(false);
    }
  };

  const handleTriggerCleanup = async () => {
    if (!onRunCleanup) return;
    try {
      const res = await onRunCleanup();
      setCleanupResult(res?.cleanup || { keptBackups: Math.min(backups.length, 5), deletedBackupIds: [], deletedResumeFiles: [] });
    } catch (err) {
      setResumeUploadError(err?.message || 'Cleanup failed.');
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '8px 11px',
    borderRadius: 8,
    background: '#040812',
    border: '1px solid var(--border-soft)',
    color: '#eef6ff',
    fontSize: 13,
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Active ATS Version Status + Admin-Only Download Format Selector */}
      <div
        style={{
          padding: 16,
          borderRadius: 12,
          background: 'rgba(10, 17, 32, 0.94)',
          border: '1px solid rgba(0, 245, 212, 0.35)',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
        }}
      >
        <div>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={14} /> LATEST ACTIVE ATS RESUME // {activeMeta.version} (ACTIVE)
          </div>
          <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 4, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span>
              <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Published: <strong>{activeMeta.timestamp ? new Date(activeMeta.timestamp).toLocaleString() : 'Verified'}</strong>
            </span>
            <span>•</span>
            <span>Rollback Retention: <strong>{Math.min(backups.length, 5)} / 5 max</strong></span>
          </div>
        </div>

        {/* Admin-Only Download Format Selection (PDF & Word .docx) */}
        <div style={{ position: 'relative', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="sp-btn sp-btn-amber"
            onClick={() => setDownloadMenuOpen((v) => !v)}
          >
            <Download size={14} /> Download Resume (PDF / Word)
          </button>

          {downloadMenuOpen && (
            <div
              role="menu"
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 8px)',
                minWidth: 270,
                padding: 12,
                borderRadius: 12,
                background: 'rgba(6, 12, 24, 0.98)',
                border: '1px solid rgba(245, 158, 11, 0.5)',
                boxShadow: '0 18px 40px rgba(0, 0, 0, 0.6)',
                zIndex: 40,
                display: 'grid',
                gap: 8,
              }}
            >
              <div className="sp-font-mono" style={{ fontSize: 10.5, color: '#fbbf24' }}>
                ADMIN DOWNLOAD FORMAT SELECTION
              </div>
              <button
                type="button"
                className="sp-btn sp-btn-primary"
                style={{ justifyContent: 'flex-start', width: '100%' }}
                onClick={handleAdminDownloadPdf}
              >
                <FileText size={14} /> 1. Download as PDF (.pdf)
              </button>
              <button
                type="button"
                disabled={docxBusy}
                className="sp-btn sp-btn-amber"
                style={{ justifyContent: 'flex-start', width: '100%' }}
                onClick={handleAdminDownloadDocx}
              >
                <FileCode2 size={14} /> {docxBusy ? 'Generating Word (.docx)...' : '2. Download as Word (.docx)'}
              </button>
              {form.resumeUrl && (
                <a
                  href={form.resumeUrl}
                  download={`Prasad_Thorat_Uploaded_${activeMeta.version}.pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sp-btn"
                  style={{ justifyContent: 'flex-start', width: '100%', fontSize: 11.5 }}
                >
                  <Download size={13} /> Uploaded PDF Source
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {resumeUploadError && (
        <div role="alert" style={{ padding: '9px 13px', borderRadius: 8, background: 'rgba(244,63,94,0.14)', border: '1px solid rgba(244,63,94,0.55)', color: '#fda4af', fontSize: 12.5 }}>
          {resumeUploadError}
        </div>
      )}
      {resumeUploadStatus && (
        <div style={{ padding: '9px 13px', borderRadius: 8, background: 'rgba(0,245,212,0.1)', border: '1px solid rgba(0,245,212,0.45)', color: '#6ee7b7', fontSize: 12.5 }}>
          {resumeUploadStatus}
        </div>
      )}

      {/* Resume Content Editor & Replace PDF Control */}
      <div
        style={{
          padding: 16,
          borderRadius: 12,
          background: 'rgba(10, 17, 32, 0.92)',
          border: '1px solid var(--border-soft)',
          display: 'grid',
          gap: 12,
        }}
      >
        <div className="sp-font-mono" style={{ fontSize: 11, color: '#38bdf8' }}>
          EDIT RESUME CONTENT &amp; REPLACE ACTIVE PDF
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: 10 }}>
          <div>
            <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>FULL NAME</label>
            <input style={inputStyle} value={form.playerName} onChange={(e) => setForm({ ...form, playerName: e.target.value })} />
          </div>
          <div>
            <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>PROFESSIONAL HEADLINE</label>
            <input style={inputStyle} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
          </div>
          <div>
            <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>LINKEDIN URL</label>
            <input style={inputStyle} value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} />
          </div>
          <div>
            <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>GITHUB URL</label>
            <input style={inputStyle} value={form.github} onChange={(e) => setForm({ ...form, github: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>PROFESSIONAL SUMMARY</label>
          <textarea rows={3} style={inputStyle} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} />
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <label className="sp-btn">
            <Upload size={14} /> Upload &amp; Replace PDF Resume
            <input type="file" accept=".pdf,application/pdf" onChange={handleUploadReplacementPdf} style={{ display: 'none' }} />
          </label>
          <button type="button" disabled={busy} className="sp-btn" onClick={() => handlePublishVersion(true)}>
            <Save size={14} /> Stage Draft
          </button>
          <button type="button" disabled={busy} className="sp-btn sp-btn-primary" onClick={() => handlePublishVersion(false)}>
            <CheckCircle2 size={14} /> Publish New Active Version
          </button>
        </div>
      </div>

      {/* Live Preview Before Publishing (Both PDF and Word .docx Layouts) */}
      <div
        style={{
          padding: 16,
          borderRadius: 12,
          background: 'rgba(10, 17, 32, 0.92)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          display: 'grid',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>
            DOCUMENT PREVIEW BEFORE PUBLISHING // {previewFormat === 'pdf' ? 'ATS PDF (.pdf)' : 'MICROSOFT WORD (.docx)'}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`sp-btn ${previewFormat === 'pdf' ? 'sp-btn-primary' : ''}`}
              style={{ padding: '6px 11px', fontSize: 11.5 }}
              onClick={() => setPreviewFormat('pdf')}
            >
              <FileText size={13} /> Preview PDF (.pdf)
            </button>
            <button
              type="button"
              className={`sp-btn ${previewFormat === 'docx' ? 'sp-btn-amber' : ''}`}
              style={{ padding: '6px 11px', fontSize: 11.5 }}
              onClick={() => setPreviewFormat('docx')}
            >
              <Eye size={13} /> Preview Word (.docx)
            </button>
          </div>
        </div>

        {previewFormat === 'pdf' ? (
          <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border-soft)', background: '#050b16' }}>
            {pdfBlobUrl && (
              <iframe
                src={pdfBlobUrl}
                title="Admin ATS PDF Preview"
                style={{ width: '100%', height: 390, border: 'none' }}
              />
            )}
          </div>
        ) : (
          <div
            style={{
              padding: '20px 24px',
              borderRadius: 10,
              background: '#ffffff',
              color: '#0f172a',
              maxHeight: 390,
              overflowY: 'auto',
              fontFamily: 'Calibri, system-ui, sans-serif',
              display: 'grid',
              gap: 10,
            }}
          >
            <div style={{ borderBottom: '2px solid #0f172a', paddingBottom: 8 }}>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{previewProfile.branding?.playerName}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#0369a1' }}>{previewProfile.branding?.subtitle}</div>
              <div style={{ fontSize: 11.5, color: '#475569', marginTop: 3 }}>
                {previewProfile.branding?.linkedin} • {previewProfile.branding?.github}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, borderBottom: '1px solid #cbd5e1', marginBottom: 4 }}>
                PROFESSIONAL SUMMARY (WORD .DOCX OUTPUT)
              </div>
              <p style={{ fontSize: 12.5, lineHeight: 1.5 }}>{previewProfile.about}</p>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, borderBottom: '1px solid #cbd5e1', marginBottom: 4 }}>
                INCLUDED SECTIONS
              </div>
              <div style={{ fontSize: 12, color: '#334155', display: 'grid', gap: 3 }}>
                <div>• Education: {previewProfile.education?.program} — {previewProfile.education?.institution}</div>
                <div>• Experience Entries: {(previewProfile.experience || []).length}</div>
                <div>• Skill Domains: {(previewProfile.skills || []).length}</div>
                <div>• Projects (Completed/Active): {(previewProfile.projects || []).filter((p) => p.statusGroup !== 'Planned concepts').length}</div>
                <div>• Research Papers: {(previewProfile.research || []).length}</div>
                <div>• Verified Certifications: {(previewProfile.certificates || []).length}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Automatic Cleanup & Active vs Outdated Version Tracker */}
      <div
        style={{
          padding: 16,
          borderRadius: 12,
          background: 'rgba(10, 17, 32, 0.92)',
          border: '1px solid var(--border-soft)',
          display: 'grid',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4', display: 'flex', alignItems: 'center', gap: 6 }}>
            <History size={13} /> VERSION TRACKER (1 ACTIVE + OUTDATED LOG)
          </div>
          <button type="button" disabled={busy} className="sp-btn" style={{ padding: '6px 11px', fontSize: 11 }} onClick={handleTriggerCleanup}>
            <Sparkles size={13} color="#00f5d4" /> Verify &amp; Prune Old Versions / Files
          </button>
        </div>

        {cleanupResult && (
          <div style={{ fontSize: 12, color: '#6ee7b7', padding: '7px 10px', borderRadius: 8, background: 'rgba(16,185,129,0.1)' }}>
            Cleanup verified: kept {cleanupResult.keptBackups ?? 5} latest rollback backups; pruned {(cleanupResult.deletedBackupIds || []).length} old backups &amp; {(cleanupResult.deletedResumeFiles || []).length} obsolete resume files.
          </div>
        )}

        <div style={{ display: 'grid', gap: 6 }}>
          {versions.map((v, idx) => {
            const isActive = v.status === 'active' || (idx === 0 && v.status !== 'outdated');
            return (
              <div
                key={`${v.version}-${idx}`}
                style={{
                  padding: '9px 12px',
                  borderRadius: 9,
                  background: isActive ? 'rgba(0, 245, 212, 0.08)' : 'rgba(5, 11, 22, 0.72)',
                  border: `1px solid ${isActive ? 'rgba(0, 245, 212, 0.45)' : 'var(--border-soft)'}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 8,
                  alignItems: 'center',
                }}
              >
                <div style={{ fontSize: 12.5 }}>
                  <strong style={{ color: isActive ? '#00f5d4' : '#94a3b8' }}>{v.version}</strong>{' '}
                  <span
                    className="sp-badge"
                    style={{
                      marginLeft: 6,
                      color: isActive ? '#00f5d4' : '#f59e0b',
                      borderColor: isActive ? 'rgba(0,245,212,0.4)' : 'rgba(245,158,11,0.35)',
                    }}
                  >
                    {isActive ? 'ACTIVE' : 'OUTDATED'}
                  </span>{' '}
                  <span style={{ color: '#cbd5e1', marginLeft: 6 }}>{v.summary}</span>
                </div>
                <div className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>
                  {v.timestamp ? new Date(v.timestamp).toLocaleString() : v.publicationDate}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Supabase Rollback Backups (Latest 5 Retained Automatically) */}
      <div
        style={{
          padding: 16,
          borderRadius: 12,
          background: 'rgba(10, 17, 32, 0.92)',
          border: '1px solid var(--border-soft)',
          display: 'grid',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Database size={13} /> SUPABASE ROLLBACK BACKUPS (`public.portfolio_backups`)
            </div>
            <div style={{ fontSize: 12.5, color: '#9ab0c9', marginTop: 2 }}>
              Automatically keeps the latest 5 verified rollback backups. Never deletes backups if an upload or publish fails.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" disabled={busy} className="sp-btn" onClick={() => onCreateBackup('Manual Admin Snapshot')}>
              <Database size={13} /> Create Backup
            </button>
            <button type="button" disabled={busy} className="sp-btn sp-btn-amber" onClick={onRequestReset}>
              <Trash2 size={13} /> Reset to Baseline
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 8 }}>
          {backups.slice(0, 5).map((b, idx) => (
            <div
              key={b.id}
              style={{
                padding: 11,
                borderRadius: 9,
                background: 'rgba(5, 11, 22, 0.85)',
                border: '1px solid var(--border-soft)',
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
                alignItems: 'center',
              }}
            >
              <div>
                <strong style={{ color: '#00f5d4' }}>{b.version_label}</strong>{' '}
                <span className="sp-badge" style={{ marginLeft: 4 }}>#{idx + 1}</span> — {b.reason}
                <div className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>
                  {new Date(b.created_at).toLocaleString()}
                </div>
              </div>
              <button type="button" disabled={busy} className="sp-btn" onClick={() => onRestoreBackup(b.id)}>
                <RotateCcw size={13} /> Restore Backup
              </button>
            </div>
          ))}
          {backups.length === 0 && (
            <div style={{ fontSize: 12.5, color: '#9ab0c9' }}>
              No rollback backups recorded yet. Publishing an update automatically saves the prior version here.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
