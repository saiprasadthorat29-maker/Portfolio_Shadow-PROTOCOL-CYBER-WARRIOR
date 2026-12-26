import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Cpu,
  Edit3,
  ExternalLink,
  GraduationCap,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import { CERTIFICATION_CATEGORIES } from '../data/portfolioData';
import { renderPdfFileToPreview } from '../utils/pdfPreview';
import CertificateThumb from './CertificateThumb';

const MAX_CERT_BYTES = 10 * 1024 * 1024;
const ALLOWED_CERT_MIME = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

const inputStyle = {
  width: '100%',
  padding: '8px 11px',
  borderRadius: 8,
  background: '#040812',
  border: '1px solid var(--border-soft)',
  color: '#eef6ff',
  fontSize: 13,
};

const cardStyle = {
  padding: 16,
  borderRadius: 12,
  background: 'rgba(10, 17, 32, 0.92)',
  border: '1px solid var(--border-soft)',
  display: 'grid',
  gap: 10,
};

// 1. PROFILE, PHOTOGRAPH, RESUME & CONTACT LINKS CRUD
export function ProfileContactEditor({ profile, onApplyChange, onUploadFile, busy }) {
  const [form, setForm] = useState({
    playerName: profile.branding?.playerName || '',
    playerCallsign: profile.branding?.playerCallsign || '',
    tagline: profile.branding?.tagline || '',
    subtitle: profile.branding?.subtitle || '',
    welcomeText: profile.branding?.welcomeText || '',
    university: profile.branding?.university || '',
    program: profile.branding?.program || '',
    avatarUrl: profile.branding?.avatarUrl || '',
    resumeUrl: profile.branding?.resumeUrl || '/assets/resume/Prasad_Thorat_Resume.pdf',
    email: profile.branding?.email || '',
    personalEmail: profile.branding?.personalEmail || '',
    linkedin: profile.branding?.linkedin || '',
    github: profile.branding?.github || '',
    calendly: profile.branding?.calendly || '',
    about: profile.about || '',
  });

  const [uploadError, setUploadError] = useState(null);

  const handleUploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const uploaded = await onUploadFile(file, 'avatars');
      if (uploaded?.fileUrl) {
        setForm((f) => ({ ...f, avatarUrl: uploaded.fileUrl }));
      }
    } catch (err) {
      setUploadError(err?.message || 'Failed to upload avatar photo.');
    }
    e.target.value = '';
  };

  const supersededResumeUrlsRef = React.useRef(new Set());

  const handleUploadResume = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (file.type !== 'application/pdf') {
      setUploadError('Resume uploads must be valid PDF (.pdf) files.');
      e.target.value = '';
      return;
    }
    if (file.size === 0 || file.size > MAX_CERT_BYTES) {
      setUploadError('Resume PDF size must be between 1 byte and 10 MB.');
      e.target.value = '';
      return;
    }
    try {
      const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
      if (head[0] !== 0x25 || head[1] !== 0x50 || head[2] !== 0x44 || head[3] !== 0x46) {
        setUploadError('Invalid or corrupted PDF file header.');
        e.target.value = '';
        return;
      }
      if (form.resumeUrl && form.resumeUrl.includes('/resumes/')) {
        supersededResumeUrlsRef.current.add(form.resumeUrl);
      }
      const uploaded = await onUploadFile(file, 'resumes');
      if (uploaded?.fileUrl) {
        setForm((f) => ({ ...f, resumeUrl: uploaded.fileUrl }));
      }
    } catch (err) {
      setUploadError(err?.message || 'Failed to upload resume PDF.');
    }
    e.target.value = '';
  };

  const saveForm = async (asDraft) => {
    const obsolete = [...supersededResumeUrlsRef.current].filter((u) => u !== form.resumeUrl);
    await onApplyChange(
      (draft) => {
        draft.branding = {
          ...draft.branding,
          playerName: form.playerName.trim(),
          playerCallsign: form.playerCallsign.trim(),
          tagline: form.tagline.trim(),
          subtitle: form.subtitle.trim(),
          welcomeText: form.welcomeText.trim(),
          university: form.university.trim(),
          program: form.program.trim(),
          avatarUrl: form.avatarUrl.trim(),
          resumeUrl: form.resumeUrl.trim(),
          email: form.email.trim(),
          personalEmail: form.personalEmail.trim(),
          linkedin: form.linkedin.trim(),
          github: form.github.trim(),
          calendly: form.calendly.trim(),
        };
        draft.about = form.about.trim();
        return draft;
      },
      'Updated Profile Info, Welcome Headline, Photo, Resume & Contact Links',
      asDraft,
      obsolete
    );
    if (!asDraft) supersededResumeUrlsRef.current.clear();
  };

  return (
    <div style={cardStyle}>
      <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>
        PROFILE IDENTITY, PHOTOGRAPH, RESUME &amp; CONTACT LINKS
      </div>
      {uploadError && (
        <div role="alert" style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(244,63,94,0.14)', border: '1px solid rgba(244,63,94,0.5)', color: '#fda4af', fontSize: 12.5 }}>
          {uploadError}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 10 }}>
        <div>
          <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>FULL NAME</label>
          <input style={inputStyle} value={form.playerName} onChange={(e) => setForm({ ...form, playerName: e.target.value })} />
        </div>
        <div>
          <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>WELCOME BANNER</label>
          <input style={inputStyle} value={form.welcomeText} onChange={(e) => setForm({ ...form, welcomeText: e.target.value })} />
        </div>
        <div>
          <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>CALLSIGN &amp; TAGLINE</label>
          <input style={inputStyle} value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
        </div>
        <div>
          <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>PROFESSIONAL HEADLINE</label>
          <input style={inputStyle} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
        </div>
        <div>
          <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>UNIVERSITY</label>
          <input style={inputStyle} value={form.university} onChange={(e) => setForm({ ...form, university: e.target.value })} />
        </div>
        <div>
          <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>ACADEMIC EMAIL</label>
          <input style={inputStyle} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>PERSONAL EMAIL</label>
          <input style={inputStyle} value={form.personalEmail} onChange={(e) => setForm({ ...form, personalEmail: e.target.value })} />
        </div>
        <div>
          <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>LINKEDIN URL</label>
          <input style={inputStyle} value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} />
        </div>
        <div>
          <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>GITHUB URL</label>
          <input style={inputStyle} value={form.github} onChange={(e) => setForm({ ...form, github: e.target.value })} />
        </div>
        <div>
          <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>CALENDLY URL</label>
          <input style={inputStyle} value={form.calendly} onChange={(e) => setForm({ ...form, calendly: e.target.value })} />
        </div>
      </div>

      <div>
        <label className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>PROFESSIONAL SUMMARY / ABOUT</label>
        <textarea rows={3} style={inputStyle} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} />
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <label className="sp-btn">
          <Upload size={14} /> Upload Profile Photo
          <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleUploadAvatar} style={{ display: 'none' }} />
        </label>
        <label className="sp-btn">
          <Upload size={14} /> Upload Custom Resume PDF
          <input type="file" accept=".pdf" onChange={handleUploadResume} style={{ display: 'none' }} />
        </label>
        <button type="button" disabled={busy} className="sp-btn" onClick={() => saveForm(true)}>
          <Save size={14} /> Stage to Draft Preview
        </button>
        <button type="button" disabled={busy} className="sp-btn sp-btn-primary" onClick={() => saveForm(false)}>
          <CheckCircle2 size={14} /> Publish Profile Now
        </button>
      </div>
    </div>
  );
}

// 2. CERTIFICATES FULL CRUD MANAGER
export function CertificatesCrudManager({ profile, onApplyChange, onUploadFile, onRequestDelete, busy }) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [editingId, setEditingId] = useState(null);
  const [draftFile, setDraftFile] = useState(null);
  const [draftPreview, setDraftPreview] = useState(null);
  const [renderingPdf, setRenderingPdf] = useState(false);
  const [uploadStage, setUploadStage] = useState('');
  const [formError, setFormError] = useState(null);
  const [form, setForm] = useState({
    title: '',
    issuer: '',
    issueDate: '',
    expiryDate: '',
    credentialId: '',
    description: '',
    verificationUrl: '',
    category: CERTIFICATION_CATEGORIES[0],
    skills: '',
    fileUrl: '',
    thumbnailUrl: '',
    fileType: 'image',
    sourceFilename: '',
  });

  const certs = profile.certificates || [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certs.filter((c) => {
      if (catFilter !== 'All' && c.category !== catFilter) return false;
      if (!q) return true;
      return (
        (c.title || '').toLowerCase().includes(q) ||
        (c.issuer || '').toLowerCase().includes(q) ||
        (c.credentialId || '').toLowerCase().includes(q) ||
        (c.skills || []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [certs, search, catFilter]);

  const resetForm = () => {
    setEditingId(null);
    setDraftFile(null);
    setDraftPreview(null);
    setRenderingPdf(false);
    setUploadStage('');
    setFormError(null);
    setForm({
      title: '',
      issuer: '',
      issueDate: '',
      expiryDate: '',
      credentialId: '',
      description: '',
      verificationUrl: '',
      category: CERTIFICATION_CATEGORIES[0],
      skills: '',
      fileUrl: '',
      thumbnailUrl: '',
      fileType: 'image',
      sourceFilename: '',
    });
  };

  const startEdit = (cert) => {
    setEditingId(cert.id);
    setDraftFile(null);
    setUploadStage('');
    const safeThumb =
      cert.thumbnailUrl && !String(cert.thumbnailUrl).includes('profile-avatar')
        ? cert.thumbnailUrl
        : cert.fileType === 'image'
        ? cert.fileUrl
        : null;
    setDraftPreview(safeThumb ? { dataUrl: safeThumb, previewFile: null } : null);
    setForm({
      title: cert.title || '',
      issuer: cert.issuer || '',
      issueDate: cert.issueDate || '',
      expiryDate: cert.expiryDate || '',
      credentialId: cert.credentialId || '',
      description: cert.description || cert.reviewReason || '',
      verificationUrl: cert.verificationUrl || '',
      category: cert.category || CERTIFICATION_CATEGORIES[0],
      skills: (cert.skills || []).join(', '),
      fileUrl: cert.fileUrl || '',
      thumbnailUrl: cert.thumbnailUrl || '',
      fileType: cert.fileType || 'image',
      sourceFilename: cert.sourceFilename || '',
    });
  };

  const handleSelectCertFile = async (e) => {
    const file = e.target.files?.[0] || null;
    e.target.value = '';
    setFormError(null);
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImage =
      ALLOWED_CERT_MIME.has(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);

    if (!isPdf && !isImage) {
      setFormError('Invalid file type. Only JPG, JPEG, PNG, WEBP, or PDF certificates are allowed.');
      return;
    }
    if (file.size <= 0 || file.size > MAX_CERT_BYTES) {
      setFormError('File size must be between 1 byte and 10 MB.');
      return;
    }

    setDraftFile(file);
    if (isPdf) {
      setRenderingPdf(true);
      try {
        const rendered = await renderPdfFileToPreview(file);
        setDraftPreview(rendered);
      } catch (err) {
        setFormError(err?.message || 'Unable to render PDF Page-1 preview photo.');
        setDraftPreview(null);
      } finally {
        setRenderingPdf(false);
      }
    } else {
      const reader = new FileReader();
      reader.onload = () => setDraftPreview({ dataUrl: reader.result, previewFile: null });
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (asDraft) => {
    setFormError(null);
    if (!form.title.trim() || !form.issuer.trim()) {
      setFormError('Certificate Title and Issuing Organization are required.');
      return;
    }
    try {
      let fileMeta = {
        fileUrl: form.fileUrl,
        thumbnailUrl:
          form.thumbnailUrl && !String(form.thumbnailUrl).includes('profile-avatar')
            ? form.thumbnailUrl
            : form.fileType === 'image'
            ? form.fileUrl
            : null,
        fileType: form.fileType,
        sourceFilename: form.sourceFilename,
      };

      if (draftFile) {
        setUploadStage('Uploading certificate document...');
        const up = await onUploadFile(draftFile, 'certificates');
        let resolvedThumb = up.fileType === 'image' ? up.fileUrl : null;

        if (up.fileType === 'pdf') {
          let previewObj = draftPreview;
          if (!previewObj?.previewFile) {
            setUploadStage('Generating Page-1 PDF preview...');
            previewObj = await renderPdfFileToPreview(draftFile).catch(() => null);
          }
          if (previewObj?.previewFile) {
            setUploadStage('Uploading PDF Page-1 preview image...');
            const thumbUp = await onUploadFile(previewObj.previewFile, 'certificates').catch(() => null);
            resolvedThumb = thumbUp?.fileUrl || previewObj.dataUrl || null;
          } else if (previewObj?.dataUrl) {
            resolvedThumb = previewObj.dataUrl;
          }
        }

        fileMeta = {
          fileUrl: up.fileUrl,
          thumbnailUrl: resolvedThumb,
          fileType: up.fileType,
          sourceFilename: up.sourceFilename,
        };
      } else if (!fileMeta.fileUrl) {
        setFormError('Attach a certificate PDF or image before creating a new certificate.');
        return;
      }

      setUploadStage('Saving certificate record...');
      const uniqueId = editingId || `cert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const record = {
        id: uniqueId,
        title: form.title.trim(),
        issuer: form.issuer.trim(),
        issueDate: form.issueDate.trim() || new Date().toISOString().slice(0, 10),
        expiryDate: form.expiryDate.trim() || null,
        credentialId: form.credentialId.trim() || null,
        description: form.description.trim() || null,
        verificationUrl: form.verificationUrl.trim() || null,
        category: form.category,
        skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
        fileType: fileMeta.fileType,
        fileUrl: fileMeta.fileUrl,
        thumbnailUrl: fileMeta.thumbnailUrl || null,
        sourceFilename: fileMeta.sourceFilename,
        needsReview: false,
      };

      onApplyChange(
        (draft) => {
          if (editingId) {
            draft.certificates = (draft.certificates || []).map((c) => (c.id === editingId ? { ...c, ...record } : c));
          } else {
            draft.certificates = [record, ...(draft.certificates || [])];
          }
          return draft;
        },
        `${editingId ? 'Updated' : 'Added'} certificate: ${record.title}`,
        asDraft
      );
      resetForm();
    } catch (err) {
      setUploadStage('');
      setFormError(err?.message || 'Unable to save certificate.');
    }
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={cardStyle}>
        <div className="sp-font-mono" style={{ fontSize: 11, color: '#10b981' }}>
          {editingId ? `EDITING CERTIFICATE (${editingId})` : 'ADD NEW VERIFIED CERTIFICATE'}
        </div>
        {formError && (
          <div role="alert" style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(244,63,94,0.14)', border: '1px solid rgba(244,63,94,0.5)', color: '#fda4af', fontSize: 12.5 }}>
            {formError}
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 10 }}>
          <input style={inputStyle} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Certificate Title *" />
          <input style={inputStyle} value={form.issuer} onChange={(e) => setForm({ ...form, issuer: e.target.value })} placeholder="Issuing Organization *" />
          <input style={inputStyle} value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} placeholder="Issue Date (YYYY-MM-DD)" />
          <input style={inputStyle} value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} placeholder="Expiry Date (optional)" />
          <input style={inputStyle} value={form.credentialId} onChange={(e) => setForm({ ...form, credentialId: e.target.value })} placeholder="Credential ID" />
          <input style={inputStyle} value={form.verificationUrl} onChange={(e) => setForm({ ...form, verificationUrl: e.target.value })} placeholder="Verification URL (https://...)" />
          <select style={inputStyle} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CERTIFICATION_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input style={inputStyle} value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="Skills (comma-separated)" />
        </div>
        <input style={inputStyle} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description / Notes (optional)" />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <label className="sp-btn">
            <Upload size={14} /> {draftFile ? draftFile.name : editingId ? 'Replace Certificate File (PDF/Image)' : 'Upload Certificate File (PDF/Image) *'}
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleSelectCertFile} style={{ display: 'none' }} />
          </label>
          <button type="button" disabled={busy || renderingPdf} className="sp-btn" onClick={() => handleSave(true)}>
            <Save size={14} /> Stage Draft
          </button>
          <button type="button" disabled={busy || renderingPdf} className="sp-btn sp-btn-primary" onClick={() => handleSave(false)}>
            <Award size={14} /> {renderingPdf ? 'Rendering PDF Preview...' : editingId ? 'Update & Publish' : 'Add & Publish'}
          </button>
          {editingId && (
            <button type="button" className="sp-btn" onClick={resetForm}>Cancel Edit</button>
          )}
          {(draftFile || form.fileUrl) && (
            <button
              type="button"
              className="sp-btn"
              onClick={() => {
                setDraftFile(null);
                setDraftPreview(null);
                setForm((prev) => ({ ...prev, fileUrl: '', thumbnailUrl: '' }));
              }}
            >
              Remove Attached File
            </button>
          )}
        </div>
        {(renderingPdf || uploadStage || draftPreview?.dataUrl) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 10px', borderRadius: 10, background: '#050b16', border: '1px solid rgba(16, 185, 129, 0.35)' }}>
            {renderingPdf || uploadStage ? (
              <span className="sp-font-mono" style={{ fontSize: 11.5, color: '#00f5d4' }}>
                {uploadStage || 'Rendering PDF Page-1 preview photo...'}
              </span>
            ) : (
              <>
                <img
                  src={draftPreview.dataUrl}
                  alt="Uploaded Certificate Preview"
                  style={{ width: 96, height: 68, objectFit: 'contain', borderRadius: 6, border: '1px solid rgba(0,245,212,0.4)', background: '#020611' }}
                />
                <div style={{ fontSize: 12, color: '#cbd5e1' }}>
                  <div className="sp-font-mono" style={{ fontSize: 10.5, color: '#10b981' }}>
                    CERTIFICATE PREVIEW PHOTO READY
                  </div>
                  <div>Displayed independently for this certificate across Admin, Public Vault &amp; 3D Hologram Frames.</div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Search & Filter Certificate Catalog */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <Search size={14} style={{ position: 'absolute', left: 11, top: 11, color: '#5b718a' }} />
          <input style={{ ...inputStyle, paddingLeft: 32 }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search certificates by title, issuer, credential ID, skill..." />
        </div>
        <select style={{ ...inputStyle, width: 'auto' }} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All 11 Categories ({certs.length})</option>
          {CERTIFICATION_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div style={{ display: 'grid', gap: 10, maxHeight: 380, overflowY: 'auto' }}>
        {filtered.map((cert) => (
          <div key={cert.id} style={{ ...cardStyle, padding: 12, gridTemplateColumns: '76px 1fr auto', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 76, height: 54, borderRadius: 6, overflow: 'hidden', border: '1px solid rgba(16,185,129,0.35)' }}>
              <CertificateThumb cert={cert} />
            </div>
            <div>
              <div className="sp-font-mono" style={{ fontSize: 10.5, color: '#10b981' }}>{cert.category} • {cert.issueDate} • {(cert.fileType || 'img').toUpperCase()}</div>
              <strong style={{ fontSize: 14 }}>{cert.title}</strong>
              <div style={{ fontSize: 12.5, color: '#9ab0c9' }}>
                {cert.issuer} {cert.credentialId ? `• ID: ${cert.credentialId}` : ''}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className="sp-btn" style={{ padding: '6px 10px' }} onClick={() => startEdit(cert)}>
                <Edit3 size={13} /> Edit
              </button>
              <button
                type="button"
                className="sp-btn sp-btn-amber"
                style={{ padding: '6px 10px' }}
                onClick={() =>
                  onRequestDelete({
                    label: `Certificate "${cert.title}"`,
                    applyDelete: (draft) => {
                      draft.certificates = (draft.certificates || []).filter((c) => c.id !== cert.id);
                      return draft;
                    },
                  })
                }
              >
                <Trash2 size={13} /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 3. PROJECTS FULL CRUD MANAGER
export function ProjectsCrudManager({ profile, onApplyChange, onUploadFile, onRequestDelete, busy }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editingId, setEditingId] = useState(null);
  const [shotFile, setShotFile] = useState(null);
  const [formError, setFormError] = useState(null);
  const [form, setForm] = useState({
    name: '',
    category: 'Cybersecurity & AI',
    statusGroup: 'In development',
    status: 'In Development',
    description: '',
    tech: '',
    features: '',
    githubUrl: '',
    liveUrl: '',
    screenshotUrl: '',
  });

  const projects = profile.projects || [];
  const filtered = projects.filter((p) => {
    if (statusFilter !== 'All' && p.statusGroup !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || (p.tech || []).some((t) => t.toLowerCase().includes(q));
  });

  const startEdit = (proj) => {
    setEditingId(proj.id);
    setShotFile(null);
    setForm({
      name: proj.name || '',
      category: proj.category || '',
      statusGroup: proj.statusGroup || 'In development',
      status: proj.status || '',
      description: proj.description || '',
      tech: (proj.tech || []).join(', '),
      features: (proj.features || []).join('\n'),
      githubUrl: proj.githubUrl || '',
      liveUrl: proj.liveUrl || '',
      screenshotUrl: proj.screenshotUrl || '',
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setShotFile(null);
    setForm({ name: '', category: 'Cybersecurity & AI', statusGroup: 'In development', status: 'In Development', description: '', tech: '', features: '', githubUrl: '', liveUrl: '', screenshotUrl: '' });
  };

  const handleSave = async (asDraft) => {
    if (!form.name.trim()) return;
    try {
      let screenshotUrl = form.screenshotUrl.trim() || null;
      if (shotFile) {
        const up = await onUploadFile(shotFile, 'projects');
        screenshotUrl = up.fileUrl;
      }
    const rec = {
      id: editingId || `proj-${Date.now()}`,
      name: form.name.trim(),
      category: form.category.trim() || 'Engineering Project',
      statusGroup: form.statusGroup,
      status: form.status.trim() || form.statusGroup,
      description: form.description.trim(),
      tech: form.tech.split(',').map((s) => s.trim()).filter(Boolean),
      features: form.features.split('\n').map((s) => s.trim()).filter(Boolean),
      githubUrl: form.githubUrl.trim() || null,
      liveUrl: form.liveUrl.trim() || null,
      screenshotUrl,
    };
    onApplyChange(
      (draft) => {
        if (editingId) {
          draft.projects = (draft.projects || []).map((p) => (p.id === editingId ? rec : p));
        } else {
          draft.projects = [rec, ...(draft.projects || [])];
        }
        return draft;
      },
      `${editingId ? 'Updated' : 'Added'} project: ${rec.name}`,
      asDraft
    );
    resetForm();
    } catch (err) {
      setFormError(err?.message || 'Unable to save project.');
    }
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={cardStyle}>
        <div className="sp-font-mono" style={{ fontSize: 11, color: '#a855f7' }}>
          {editingId ? `EDIT PROJECT (${editingId})` : 'ADD NEW PROJECT'}
        </div>
        {formError && (
          <div role="alert" style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(244,63,94,0.14)', border: '1px solid rgba(244,63,94,0.5)', color: '#fda4af', fontSize: 12.5 }}>
            {formError}
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 10 }}>
          <input style={inputStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Project Name *" />
          <input style={inputStyle} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Category" />
          <select style={inputStyle} value={form.statusGroup} onChange={(e) => setForm({ ...form, statusGroup: e.target.value })}>
            <option value="Completed and deployed">Completed and deployed</option>
            <option value="In development">In development</option>
            <option value="Planned concepts">Planned concepts</option>
          </select>
          <input style={inputStyle} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} placeholder="Status text (e.g. Deployed on Vercel)" />
          <input style={inputStyle} value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} placeholder="GitHub Repo URL" />
          <input style={inputStyle} value={form.liveUrl} onChange={(e) => setForm({ ...form, liveUrl: e.target.value })} placeholder="Verified Live URL (optional)" />
        </div>
        <input style={inputStyle} value={form.tech} onChange={(e) => setForm({ ...form, tech: e.target.value })} placeholder="Technologies (comma-separated)" />
        <textarea rows={2} style={inputStyle} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Project description..." />
        <textarea rows={2} style={inputStyle} value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder="Key features (one per line)" />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <label className="sp-btn">
            <Upload size={14} /> {shotFile ? shotFile.name : 'Upload Screenshot (optional)'}
            <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setShotFile(e.target.files?.[0] || null)} style={{ display: 'none' }} />
          </label>
          <button type="button" disabled={busy} className="sp-btn" onClick={() => handleSave(true)}><Save size={14} /> Stage Draft</button>
          <button type="button" disabled={busy} className="sp-btn sp-btn-primary" onClick={() => handleSave(false)}><Cpu size={14} /> {editingId ? 'Update & Publish' : 'Add & Publish'}</button>
          {editingId && <button type="button" className="sp-btn" onClick={resetForm}>Cancel</button>}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input style={{ ...inputStyle, flex: 1, minWidth: 200 }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search projects..." />
        <select style={{ ...inputStyle, width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All ({projects.length})</option>
          <option value="Completed and deployed">Completed &amp; Deployed</option>
          <option value="In development">In Development</option>
          <option value="Planned concepts">Planned Concepts</option>
        </select>
      </div>

      <div style={{ display: 'grid', gap: 10, maxHeight: 340, overflowY: 'auto' }}>
        {filtered.map((p) => (
          <div key={p.id} style={{ ...cardStyle, padding: 12, gridTemplateColumns: '1fr auto', alignItems: 'center' }}>
            <div>
              <span className="sp-font-mono" style={{ fontSize: 10.5, color: '#a855f7' }}>{p.statusGroup}</span>
              <div style={{ fontWeight: 700, fontSize: 14.5 }}>{p.name}</div>
              <div style={{ fontSize: 12, color: '#9ab0c9' }}>{(p.tech || []).join(' • ')}</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="sp-btn" style={{ padding: '6px 10px' }} onClick={() => startEdit(p)}><Edit3 size={13} /> Edit</button>
              <button type="button" className="sp-btn sp-btn-amber" style={{ padding: '6px 10px' }} onClick={() => onRequestDelete({
                label: `Project "${p.name}"`,
                applyDelete: (draft) => { draft.projects = (draft.projects || []).filter((x) => x.id !== p.id); return draft; },
              })}><Trash2 size={13} /> Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 4. RESEARCH PAPERS CRUD MANAGER
export function ResearchCrudManager({ profile, onApplyChange, onUploadFile, onRequestDelete, busy }) {
  const [editingId, setEditingId] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [imgFile, setImgFile] = useState(null);
  const [form, setForm] = useState({
    title: '',
    venue: '',
    publicationStatus: '',
    doi: '',
    abstract: '',
    abstractNote: '',
    tags: '',
    authorsText: '',
    pdfUrl: '',
    evidenceImageUrl: '',
  });

  const papers = profile.research || [];

  const startEdit = (r) => {
    setEditingId(r.id);
    setPdfFile(null);
    setImgFile(null);
    setForm({
      title: r.title || '',
      venue: r.venue || '',
      publicationStatus: r.publicationStatus || '',
      doi: r.doi || '',
      abstract: r.abstract || '',
      abstractNote: r.abstractNote || '',
      tags: (r.tags || []).join(', '),
      authorsText: (r.authors || []).map((a) => `${a.name} (${a.affiliation || ''})`).join('; '),
      pdfUrl: r.pdfUrl || '',
      evidenceImageUrl: r.evidenceImageUrl || '',
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setPdfFile(null);
    setImgFile(null);
    setForm({ title: '', venue: '', publicationStatus: '', doi: '', abstract: '', abstractNote: '', tags: '', authorsText: '', pdfUrl: '', evidenceImageUrl: '' });
  };

  const handleSave = async (asDraft) => {
    if (!form.title.trim()) return;
    try {
      let pdfUrl = form.pdfUrl.trim() || null;
      let evidenceImageUrl = form.evidenceImageUrl.trim() || null;
      if (pdfFile) pdfUrl = (await onUploadFile(pdfFile, 'research')).fileUrl;
      if (imgFile) evidenceImageUrl = (await onUploadFile(imgFile, 'research')).fileUrl;

      const existing = papers.find((p) => p.id === editingId);
      const parsedAuthors = form.authorsText
        ? form.authorsText.split(';').map((chunk) => {
            const m = chunk.trim().match(/^(.+?)\s*\((.+)\)$/);
            return m ? { name: m[1].trim(), affiliation: m[2].trim() } : { name: chunk.trim(), affiliation: '' };
          }).filter((a) => a.name)
        : existing?.authors || [{ name: profile.branding?.playerName || 'Prasad Sudhir Thorat', affiliation: 'Sanjivani University', highlight: true }];

      const rec = {
        id: editingId || `res-${Date.now()}`,
        title: form.title.trim(),
        venue: form.venue.trim(),
        publicationStatus: form.publicationStatus.trim(),
        doi: form.doi.trim() || null,
        abstract: form.abstract.trim(),
        abstractNote: form.abstractNote.trim(),
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        authors: parsedAuthors,
        pdfUrl,
        evidenceImageUrl,
      };

      onApplyChange(
        (draft) => {
          if (editingId) draft.research = (draft.research || []).map((r) => (r.id === editingId ? rec : r));
          else draft.research = [rec, ...(draft.research || [])];
          return draft;
        },
        `${editingId ? 'Updated' : 'Added'} research manuscript: ${rec.title}`,
        asDraft
      );
      resetForm();
    } catch {
      // handled gracefully
    }
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={cardStyle}>
        <div className="sp-font-mono" style={{ fontSize: 11, color: '#38bdf8' }}>
          {editingId ? `EDIT RESEARCH PAPER (${editingId})` : 'ADD RESEARCH PAPER / MANUSCRIPT'}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 10 }}>
          <input style={inputStyle} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Paper Title *" />
          <input style={inputStyle} value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} placeholder="Conference / Journal Venue" />
          <input style={inputStyle} value={form.publicationStatus} onChange={(e) => setForm({ ...form, publicationStatus: e.target.value })} placeholder="Publication Status" />
          <input style={inputStyle} value={form.doi} onChange={(e) => setForm({ ...form, doi: e.target.value })} placeholder="DOI (leave blank if unissued)" />
        </div>
        <input style={inputStyle} value={form.authorsText} onChange={(e) => setForm({ ...form, authorsText: e.target.value })} placeholder="Authors separated by semicolon: Name (Affiliation); ..." />
        <input style={inputStyle} value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="Tags (comma-separated)" />
        <textarea rows={3} style={inputStyle} value={form.abstract} onChange={(e) => setForm({ ...form, abstract: e.target.value })} placeholder="Abstract..." />
        <input style={inputStyle} value={form.abstractNote} onChange={(e) => setForm({ ...form, abstractNote: e.target.value })} placeholder="Verification / Status Note" />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <label className="sp-btn"><Upload size={14} /> {pdfFile ? pdfFile.name : 'Upload / Replace PDF'}<input type="file" accept=".pdf" onChange={(e) => setPdfFile(e.target.files?.[0] || null)} style={{ display: 'none' }} /></label>
          <label className="sp-btn"><Upload size={14} /> {imgFile ? imgFile.name : 'Upload Evidence Image'}<input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setImgFile(e.target.files?.[0] || null)} style={{ display: 'none' }} /></label>
          <button type="button" disabled={busy} className="sp-btn" onClick={() => handleSave(true)}><Save size={14} /> Stage Draft</button>
          <button type="button" disabled={busy} className="sp-btn sp-btn-primary" onClick={() => handleSave(false)}><BookOpen size={14} /> {editingId ? 'Update & Publish' : 'Add & Publish'}</button>
          {editingId && <button type="button" className="sp-btn" onClick={resetForm}>Cancel</button>}
        </div>
      </div>

      <div style={{ display: 'grid', gap: 10 }}>
        {papers.map((r) => (
          <div key={r.id} style={{ ...cardStyle, padding: 12, gridTemplateColumns: '1fr auto', alignItems: 'center' }}>
            <div>
              <div className="sp-font-mono" style={{ fontSize: 10.5, color: '#38bdf8' }}>{r.venue}</div>
              <strong style={{ fontSize: 14 }}>{r.title}</strong>
              <div style={{ fontSize: 12, color: '#9ab0c9' }}>{r.publicationStatus}</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="sp-btn" style={{ padding: '6px 10px' }} onClick={() => startEdit(r)}><Edit3 size={13} /> Edit</button>
              <button type="button" className="sp-btn sp-btn-amber" style={{ padding: '6px 10px' }} onClick={() => onRequestDelete({
                label: `Research paper "${r.title}"`,
                applyDelete: (draft) => { draft.research = (draft.research || []).filter((x) => x.id !== r.id); return draft; },
              })}><Trash2 size={13} /> Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 5. EXPERIENCE, EDUCATION, SKILLS & ACHIEVEMENTS CRUD MANAGER
export function CareerSkillsCrudManager({ profile, onApplyChange, onUploadFile, onRequestDelete, busy }) {
  const [sub, setSub] = useState('experience'); // 'experience' | 'education' | 'skills' | 'achievements'

  // Experience
  const [expEditId, setExpEditId] = useState(null);
  const [expForm, setExpForm] = useState({ organization: '', position: '', duration: '', type: 'Industry Internship', responsibilities: '', evidenceUrl: '', evidenceLabel: '' });
  const [expFile, setExpFile] = useState(null);

  // Education
  const [eduForm, setEduForm] = useState({
    institution: profile.education?.institution || '',
    school: profile.education?.school || '',
    location: profile.education?.location || '',
    program: profile.education?.program || '',
    curriculum: profile.education?.curriculum || '',
    currentStatus: profile.education?.currentStatus || '',
    courseworkText: (profile.education?.coursework || []).join(', '),
  });
  const [milestoneDraft, setMilestoneDraft] = useState({ period: '', milestone: '' });

  // Skills
  const [selectedDomainIdx, setSelectedDomainIdx] = useState(0);
  const [skillForm, setSkillForm] = useState({ name: '', level: '85', evidence: '' });

  // Achievements
  const [achEditIdx, setAchEditIdx] = useState(null);
  const [achForm, setAchForm] = useState({ date: '', title: '', org: '', category: 'Achievement', summary: '', fileUrl: '' });
  const [achFile, setAchFile] = useState(null);

  const saveExp = async (asDraft) => {
    if (!expForm.organization.trim() || !expForm.position.trim()) return;
    try {
      let evidenceUrl = expForm.evidenceUrl.trim() || null;
      if (expFile) evidenceUrl = (await onUploadFile(expFile, 'certificates')).fileUrl;
      const rec = {
        id: expEditId || `exp-${Date.now()}`,
        organization: expForm.organization.trim(),
        position: expForm.position.trim(),
        duration: expForm.duration.trim(),
        type: expForm.type.trim(),
        verifiedFrom: 'Admin Control Panel',
        responsibilities: expForm.responsibilities.split('\n').map((s) => s.trim()).filter(Boolean),
        evidenceUrl,
        evidenceLabel: expForm.evidenceLabel.trim() || (evidenceUrl ? 'View Evidence' : null),
      };
      onApplyChange((draft) => {
        if (expEditId) draft.experience = (draft.experience || []).map((x) => (x.id === expEditId ? rec : x));
        else draft.experience = [rec, ...(draft.experience || [])];
        return draft;
      }, `${expEditId ? 'Updated' : 'Added'} experience: ${rec.position}`, asDraft);
      setExpEditId(null);
      setExpFile(null);
      setExpForm({ organization: '', position: '', duration: '', type: 'Industry Internship', responsibilities: '', evidenceUrl: '', evidenceLabel: '' });
    } catch {
      // handled gracefully
    }
  };

  const saveEdu = (asDraft) => {
    onApplyChange((draft) => {
      draft.education = {
        ...draft.education,
        institution: eduForm.institution.trim(),
        school: eduForm.school.trim(),
        location: eduForm.location.trim(),
        program: eduForm.program.trim(),
        curriculum: eduForm.curriculum.trim(),
        currentStatus: eduForm.currentStatus.trim(),
        coursework: eduForm.courseworkText.split(',').map((s) => s.trim()).filter(Boolean),
      };
      return draft;
    }, 'Updated Education & Coursework details', asDraft);
  };

  const saveAch = async (asDraft) => {
    if (!achForm.title.trim() || !achForm.org.trim()) return;
    try {
      let fileUrl = achForm.fileUrl.trim() || null;
      if (achFile) fileUrl = (await onUploadFile(achFile, 'achievements')).fileUrl;
      const rec = {
        date: achForm.date.trim() || new Date().toISOString().slice(0, 10),
        title: achForm.title.trim(),
        org: achForm.org.trim(),
        category: achForm.category.trim() || 'Achievement',
        summary: achForm.summary.trim(),
        certId: null,
        fileUrl,
      };
      onApplyChange((draft) => {
        if (achEditIdx !== null) {
          draft.achievements = (draft.achievements || []).map((a, idx) => (idx === achEditIdx ? { ...a, ...rec } : a));
        } else {
          draft.achievements = [rec, ...(draft.achievements || [])];
        }
        return draft;
      }, `${achEditIdx !== null ? 'Updated' : 'Added'} achievement: ${rec.title}`, asDraft);
      setAchEditIdx(null);
      setAchFile(null);
      setAchForm({ date: '', title: '', org: '', category: 'Achievement', summary: '', fileUrl: '' });
    } catch {
      // handled gracefully
    }
  };

  const activeSkillDomain = (profile.skills || [])[selectedDomainIdx] || (profile.skills || [])[0];

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className={`sp-btn ${sub === 'experience' ? 'sp-btn-primary' : ''}`} onClick={() => setSub('experience')}><Briefcase size={13} /> Experience &amp; Internships ({profile.experience?.length || 0})</button>
        <button type="button" className={`sp-btn ${sub === 'education' ? 'sp-btn-primary' : ''}`} onClick={() => setSub('education')}><GraduationCap size={13} /> Education</button>
        <button type="button" className={`sp-btn ${sub === 'skills' ? 'sp-btn-primary' : ''}`} onClick={() => setSub('skills')}><Layers size={13} /> Skills ({profile.skills?.length || 0})</button>
        <button type="button" className={`sp-btn ${sub === 'achievements' ? 'sp-btn-primary' : ''}`} onClick={() => setSub('achievements')}><Trophy size={13} /> Achievements ({profile.achievements?.length || 0})</button>
      </div>

      {sub === 'experience' && (
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={cardStyle}>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#f59e0b' }}>{expEditId ? 'EDIT EXPERIENCE / INTERNSHIP' : 'ADD EXPERIENCE / INTERNSHIP'}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 8 }}>
              <input style={inputStyle} value={expForm.position} onChange={(e) => setExpForm({ ...expForm, position: e.target.value })} placeholder="Position *" />
              <input style={inputStyle} value={expForm.organization} onChange={(e) => setExpForm({ ...expForm, organization: e.target.value })} placeholder="Organization *" />
              <input style={inputStyle} value={expForm.duration} onChange={(e) => setExpForm({ ...expForm, duration: e.target.value })} placeholder="Duration" />
              <input style={inputStyle} value={expForm.type} onChange={(e) => setExpForm({ ...expForm, type: e.target.value })} placeholder="Type (e.g. Industry Internship)" />
            </div>
            <textarea rows={2} style={inputStyle} value={expForm.responsibilities} onChange={(e) => setExpForm({ ...expForm, responsibilities: e.target.value })} placeholder="Responsibilities (one per line)" />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <label className="sp-btn"><Upload size={13} /> {expFile ? expFile.name : 'Upload Evidence PDF/Image'}<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setExpFile(e.target.files?.[0] || null)} style={{ display: 'none' }} /></label>
              <button type="button" disabled={busy} className="sp-btn" onClick={() => saveExp(true)}><Save size={13} /> Stage Draft</button>
              <button type="button" disabled={busy} className="sp-btn sp-btn-primary" onClick={() => saveExp(false)}><Plus size={13} /> {expEditId ? 'Update & Publish' : 'Add & Publish'}</button>
            </div>
          </div>
          {(profile.experience || []).map((exp) => (
            <div key={exp.id} style={{ ...cardStyle, padding: 12, gridTemplateColumns: '1fr auto', alignItems: 'center' }}>
              <div><strong>{exp.position}</strong> — <span style={{ color: '#00f5d4' }}>{exp.organization}</span> <span className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>({exp.duration})</span></div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="sp-btn" style={{ padding: '5px 9px' }} onClick={() => { setExpEditId(exp.id); setExpForm({ organization: exp.organization, position: exp.position, duration: exp.duration, type: exp.type || '', responsibilities: (exp.responsibilities || []).join('\n'), evidenceUrl: exp.evidenceUrl || '', evidenceLabel: exp.evidenceLabel || '' }); }}>Edit</button>
                <button type="button" className="sp-btn sp-btn-amber" style={{ padding: '5px 9px' }} onClick={() => onRequestDelete({ label: `Experience "${exp.position} at ${exp.organization}"`, applyDelete: (d) => { d.experience = (d.experience || []).filter((x) => x.id !== exp.id); return d; } })}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {sub === 'education' && (
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={cardStyle}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 8 }}>
              <input style={inputStyle} value={eduForm.institution} onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })} placeholder="Institution" />
              <input style={inputStyle} value={eduForm.program} onChange={(e) => setEduForm({ ...eduForm, program: e.target.value })} placeholder="Degree Program" />
              <input style={inputStyle} value={eduForm.currentStatus} onChange={(e) => setEduForm({ ...eduForm, currentStatus: e.target.value })} placeholder="Current Status" />
              <input style={inputStyle} value={eduForm.curriculum} onChange={(e) => setEduForm({ ...eduForm, curriculum: e.target.value })} placeholder="Curriculum" />
            </div>
            <textarea rows={2} style={inputStyle} value={eduForm.courseworkText} onChange={(e) => setEduForm({ ...eduForm, courseworkText: e.target.value })} placeholder="Coursework (comma-separated)" />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="sp-btn" onClick={() => saveEdu(true)}>Stage Draft</button>
              <button type="button" className="sp-btn sp-btn-primary" onClick={() => saveEdu(false)}>Publish Education</button>
            </div>
          </div>
          <div style={cardStyle}>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#22c55e' }}>ACADEMIC TIMELINE MILESTONES</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input style={{ ...inputStyle, width: 160 }} value={milestoneDraft.period} onChange={(e) => setMilestoneDraft({ ...milestoneDraft, period: e.target.value })} placeholder="Period (e.g. 2027)" />
              <input style={{ ...inputStyle, flex: 1 }} value={milestoneDraft.milestone} onChange={(e) => setMilestoneDraft({ ...milestoneDraft, milestone: e.target.value })} placeholder="Milestone description" />
              <button type="button" className="sp-btn sp-btn-primary" onClick={() => { if (!milestoneDraft.milestone.trim()) return; onApplyChange((d) => { d.education.timeline = [{ period: milestoneDraft.period, milestone: milestoneDraft.milestone }, ...(d.education.timeline || [])]; return d; }, 'Added education milestone', false); setMilestoneDraft({ period: '', milestone: '' }); }}>Add</button>
            </div>
            {(profile.education?.timeline || []).map((t, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12.5 }}>
                <span><strong style={{ color: '#22c55e' }}>{t.period}:</strong> {t.milestone}</span>
                <button type="button" className="sp-btn sp-btn-amber" style={{ padding: '4px 8px' }} onClick={() => onRequestDelete({ label: `Milestone "${t.period}"`, applyDelete: (d) => { d.education.timeline = (d.education.timeline || []).filter((_, i) => i !== idx); return d; } })}>Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {sub === 'skills' && activeSkillDomain && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <select style={{ ...inputStyle, width: 'auto' }} value={selectedDomainIdx} onChange={(e) => setSelectedDomainIdx(Number(e.target.value))}>
              {(profile.skills || []).map((cat, idx) => <option key={cat.category} value={idx}>{cat.category} ({cat.proficiency ?? 'Pending'}%)</option>)}
            </select>
            <input style={{ ...inputStyle, flex: 1 }} value={skillForm.name} onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })} placeholder="New Skill Name" />
            <input style={{ ...inputStyle, width: 90 }} value={skillForm.level} onChange={(e) => setSkillForm({ ...skillForm, level: e.target.value })} placeholder="%" />
            <input style={{ ...inputStyle, flex: 1 }} value={skillForm.evidence} onChange={(e) => setSkillForm({ ...skillForm, evidence: e.target.value })} placeholder="Verified evidence" />
            <button type="button" className="sp-btn sp-btn-primary" onClick={() => {
              if (!skillForm.name.trim()) return;
              const lvl = skillForm.level ? Math.max(0, Math.min(100, Number(skillForm.level))) : null;
              onApplyChange((d) => {
                d.skills[selectedDomainIdx].skills = [...(d.skills[selectedDomainIdx].skills || []), { name: skillForm.name.trim(), level: Number.isFinite(lvl) ? lvl : null, evidence: skillForm.evidence.trim() || 'Admin Verified' }];
                return d;
              }, `Added skill: ${skillForm.name}`, false);
              setSkillForm({ name: '', level: '85', evidence: '' });
            }}>Add Skill</button>
          </div>
          {(activeSkillDomain.skills || []).map((sk, idx) => (
            <div key={sk.name + idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <span><strong>{sk.name}</strong> ({sk.level ?? 'Pending'}%) — <span style={{ color: '#9ab0c9' }}>{sk.evidence}</span></span>
              <button type="button" className="sp-btn sp-btn-amber" style={{ padding: '4px 8px' }} onClick={() => onRequestDelete({
                label: `Skill "${sk.name}"`,
                applyDelete: (d) => { d.skills[selectedDomainIdx].skills = d.skills[selectedDomainIdx].skills.filter((_, i) => i !== idx); return d; },
              })}>Delete</button>
            </div>
          ))}
        </div>
      )}

      {sub === 'achievements' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={cardStyle}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 8 }}>
              <input style={inputStyle} value={achForm.title} onChange={(e) => setAchForm({ ...achForm, title: e.target.value })} placeholder="Achievement Title *" />
              <input style={inputStyle} value={achForm.org} onChange={(e) => setAchForm({ ...achForm, org: e.target.value })} placeholder="Organization *" />
              <input style={inputStyle} value={achForm.date} onChange={(e) => setAchForm({ ...achForm, date: e.target.value })} placeholder="Date (YYYY-MM-DD)" />
              <input style={inputStyle} value={achForm.category} onChange={(e) => setAchForm({ ...achForm, category: e.target.value })} placeholder="Category (Hackathon, Award...)" />
            </div>
            <input style={inputStyle} value={achForm.summary} onChange={(e) => setAchForm({ ...achForm, summary: e.target.value })} placeholder="Summary" />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <label className="sp-btn"><Upload size={13} /> {achFile ? achFile.name : 'Upload Achievement Document'}<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setAchFile(e.target.files?.[0] || null)} style={{ display: 'none' }} /></label>
              <button type="button" disabled={busy} className="sp-btn" onClick={() => saveAch(true)}>Stage Draft</button>
              <button type="button" disabled={busy} className="sp-btn sp-btn-primary" onClick={() => saveAch(false)}>{achEditIdx !== null ? 'Update & Publish' : 'Add & Publish'}</button>
            </div>
          </div>
          {(profile.achievements || []).map((a, idx) => (
            <div key={idx} style={{ ...cardStyle, padding: 12, gridTemplateColumns: '1fr auto', alignItems: 'center' }}>
              <div><strong style={{ fontSize: 13.5 }}>{a.title}</strong> — <span style={{ color: '#fbbf24' }}>{a.date}</span> ({a.org})</div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="sp-btn" style={{ padding: '5px 9px' }} onClick={() => { setAchEditIdx(idx); setAchForm({ date: a.date, title: a.title, org: a.org, category: a.category, summary: a.summary || '', fileUrl: a.fileUrl || '' }); }}>Edit</button>
                <button type="button" className="sp-btn sp-btn-amber" style={{ padding: '5px 9px' }} onClick={() => onRequestDelete({ label: `Achievement "${a.title}"`, applyDelete: (d) => { d.achievements = (d.achievements || []).filter((_, i) => i !== idx); return d; } })}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 6. 3D BUILDINGS, CREATE NEW BUILDING, NAMES, INTERIORS & DISPLAYED CONTENT MANAGER
export function BuildingsCrudManager({ allBuildings, profile, onApplyChange, onRequestDelete, busy }) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(allBuildings[0]?.id || 'command-center');
  const [showCreate, setShowCreate] = useState(false);

  const [newB, setNewB] = useState({
    name: '',
    shortName: '',
    subtitle: '',
    style: 'glass-tower',
    color: '#00f5d4',
    posX: '88',
    posZ: '-58',
    width: '16',
    height: '26',
    depth: '16',
    doorYaw: '0',
    stationLabel: 'CUSTOM BUILDING TERMINAL',
    stationMessage: 'Welcome to this custom SHADOW PROTOCOL facility.',
  });

  const selected = allBuildings.find((b) => b.id === selectedId) || allBuildings[0];
  const [form, setForm] = useState({
    name: selected?.name || '',
    shortName: selected?.shortName || '',
    subtitle: selected?.subtitle || '',
    color: selected?.color || '#00f5d4',
    stationLabel: selected?.stationLabel || '',
    stationMessage: selected?.stationMessage || '',
  });

  const handleSelectBuilding = (b) => {
    setSelectedId(b.id);
    setForm({
      name: b.name || '',
      shortName: b.shortName || '',
      subtitle: b.subtitle || '',
      color: b.color || '#00f5d4',
      stationLabel: b.stationLabel || '',
      stationMessage: b.stationMessage || '',
    });
  };

  const filteredList = allBuildings.filter((b) =>
    !search.trim() || b.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const handleCreateBuilding = (asDraft) => {
    if (!newB.name.trim()) return;
    const x = Math.max(-105, Math.min(105, Number(newB.posX) || 0));
    const z = Math.max(-105, Math.min(105, Number(newB.posZ) || 0));
    const w = Math.max(10, Math.min(34, Number(newB.width) || 16));
    const h = Math.max(12, Math.min(60, Number(newB.height) || 26));
    const d = Math.max(10, Math.min(34, Number(newB.depth) || 16));
    const yaw = Number(newB.doorYaw) || 0;
    const id = `custom-bldg-${Date.now()}`;

    const record = {
      id,
      isCustom: true,
      name: newB.name.trim(),
      shortName: (newB.shortName.trim() || newB.name.trim().slice(0, 12)).toUpperCase(),
      subtitle: newB.subtitle.trim() || 'SHADOW PROTOCOL CUSTOM FACILITY',
      color: newB.color || '#00f5d4',
      style: newB.style || 'glass-tower',
      position: [x, 0, z],
      size: [w, h, d],
      portal: [x + (d / 2 + 4) * Math.sin(yaw), 0, z + (d / 2 + 4) * Math.cos(yaw)],
      doorYaw: yaw,
      stationLabel: newB.stationLabel.trim() || 'BUILDING TERMINAL',
      stationMessage: newB.stationMessage.trim() || `Inside ${newB.name.trim()}`,
    };

    onApplyChange((draft) => {
      draft.customBuildings = [record, ...(draft.customBuildings || [])];
      return draft;
    }, `Added new 3D Building "${record.name}" at (${x}, ${z})`, asDraft);

    setSelectedId(id);
    setForm({
      name: record.name,
      shortName: record.shortName,
      subtitle: record.subtitle,
      color: record.color,
      stationLabel: record.stationLabel,
      stationMessage: record.stationMessage,
    });
    setShowCreate(false);
    setNewB((prev) => ({ ...prev, name: '', shortName: '', subtitle: '' }));
  };

  const saveBuilding = (asDraft) => {
    onApplyChange((draft) => {
      if (selected?.isCustom) {
        draft.customBuildings = (draft.customBuildings || []).map((cb) =>
          cb.id === selectedId
            ? {
                ...cb,
                name: form.name.trim() || cb.name,
                shortName: form.shortName.trim() || cb.shortName,
                subtitle: form.subtitle.trim() || cb.subtitle,
                color: form.color || cb.color,
                stationLabel: form.stationLabel.trim() || cb.stationLabel,
                stationMessage: form.stationMessage.trim() || cb.stationMessage,
              }
            : cb
        );
      } else {
        draft.buildings = {
          ...(draft.buildings || {}),
          [selectedId]: {
            name: form.name.trim() || selected.name,
            shortName: form.shortName.trim() || selected.shortName,
            subtitle: form.subtitle.trim() || selected.subtitle,
            color: form.color || selected.color,
            ...(selected.stationLabel !== undefined || form.stationLabel
              ? { stationLabel: form.stationLabel.trim(), stationMessage: form.stationMessage.trim() }
              : {}),
          },
        };
      }
      return draft;
    }, `Updated 3D Building "${form.name}" signage & interior content`, asDraft);
  };

  const resetBuilding = () => {
    onApplyChange((draft) => {
      const nextB = { ...(draft.buildings || {}) };
      delete nextB[selectedId];
      draft.buildings = nextB;
      return draft;
    }, `Restored default signage/interior for building ${selectedId}`, false);
  };

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {/* Top Action Bar to Create Brand-New Walkable 3D Building */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#00f5d4' }}>
          ALL 3D CITY BUILDINGS ({allBuildings.length}) — EDIT EXISTING OR CONSTRUCT NEW 3D BUILDINGS
        </div>
        <button
          type="button"
          className={`sp-btn ${showCreate ? 'sp-btn-amber' : 'sp-btn-primary'}`}
          onClick={() => setShowCreate((v) => !v)}
        >
          <Plus size={14} /> {showCreate ? 'Close New Building Builder' : 'Add New 3D Building'}
        </button>
      </div>

      {showCreate && (
        <div style={{ ...cardStyle, borderColor: 'rgba(0, 245, 212, 0.5)' }}>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>
            NEW WALKABLE 3D BUILDING CONSTRUCTOR (ANIMATED DOORS + FURNISHED INTERIOR + SERVICE ROBOT)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 8 }}>
            <input style={inputStyle} value={newB.name} onChange={(e) => setNewB({ ...newB, name: e.target.value })} placeholder="Building Name * (e.g. AI Innovation Lab)" />
            <input style={inputStyle} value={newB.shortName} onChange={(e) => setNewB({ ...newB, shortName: e.target.value })} placeholder="Map Short Name (e.g. AI LAB)" />
            <input style={inputStyle} value={newB.subtitle} onChange={(e) => setNewB({ ...newB, subtitle: e.target.value })} placeholder="Wall Billboard Subtitle" />
            <select style={inputStyle} value={newB.style} onChange={(e) => setNewB({ ...newB, style: e.target.value })}>
              <option value="glass-tower">Glass Cyber Tower</option>
              <option value="office">Corporate Office</option>
              <option value="datacenter">Server Vault / Data Center</option>
              <option value="apartment">Smart Apartments</option>
              <option value="retail">Tech Showroom</option>
              <option value="cafe">Cyber Lounge / Cafe</option>
            </select>
            <input style={inputStyle} type="number" value={newB.posX} onChange={(e) => setNewB({ ...newB, posX: e.target.value })} placeholder="World X (-105..105)" title="World X Coordinate" />
            <input style={inputStyle} type="number" value={newB.posZ} onChange={(e) => setNewB({ ...newB, posZ: e.target.value })} placeholder="World Z (-105..105)" title="World Z Coordinate" />
            <input style={inputStyle} type="number" value={newB.width} onChange={(e) => setNewB({ ...newB, width: e.target.value })} placeholder="Width (10..34m)" title="Building Width (m)" />
            <input style={inputStyle} type="number" value={newB.height} onChange={(e) => setNewB({ ...newB, height: e.target.value })} placeholder="Height (12..60m)" title="Building Height (m)" />
            <input style={inputStyle} type="number" value={newB.depth} onChange={(e) => setNewB({ ...newB, depth: e.target.value })} placeholder="Depth (10..34m)" title="Building Depth (m)" />
            <select style={inputStyle} value={newB.doorYaw} onChange={(e) => setNewB({ ...newB, doorYaw: e.target.value })}>
              <option value="0">Door Faces South (+Z)</option>
              <option value={String(Math.PI)}>Door Faces North (-Z)</option>
              <option value={String(Math.PI / 2)}>Door Faces East (+X)</option>
              <option value={String(-Math.PI / 2)}>Door Faces West (-X)</option>
            </select>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="sp-font-mono" style={{ fontSize: 10.5, color: '#9ab0c9' }}>COLOR:</span>
              <input type="color" value={newB.color} onChange={(e) => setNewB({ ...newB, color: e.target.value })} style={{ width: 42, height: 32, border: 'none', background: 'transparent', cursor: 'pointer' }} />
            </div>
          </div>
          <input style={inputStyle} value={newB.stationLabel} onChange={(e) => setNewB({ ...newB, stationLabel: e.target.value })} placeholder="Interior Terminal Label" />
          <input style={inputStyle} value={newB.stationMessage} onChange={(e) => setNewB({ ...newB, stationMessage: e.target.value })} placeholder="Interior Terminal Display Message" />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" disabled={busy} className="sp-btn" onClick={() => handleCreateBuilding(true)}>
              <Save size={13} /> Stage Draft Building
            </button>
            <button type="button" disabled={busy} className="sp-btn sp-btn-primary" onClick={() => handleCreateBuilding(false)}>
              <Plus size={14} /> Build &amp; Publish to 3D City
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 14 }}>
        <div style={{ ...cardStyle, maxHeight: 420, overflowY: 'auto' }}>
          <input style={inputStyle} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search all ${allBuildings.length} 3D buildings...`} />
          {filteredList.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => handleSelectBuilding(b)}
              style={{
                textAlign: 'left',
                padding: '8px 10px',
                borderRadius: 8,
                border: b.id === selectedId ? `1px solid ${b.color}` : '1px solid var(--border-soft)',
                background: b.id === selectedId ? 'rgba(0,245,212,0.1)' : 'rgba(5,10,20,0.75)',
                color: '#eef6ff',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 13 }}>
                {b.name} {b.isCustom && <span style={{ fontSize: 10, color: '#00f5d4' }}>[CUSTOM]</span>}
              </div>
              <div className="sp-font-mono" style={{ fontSize: 10, color: b.color }}>{b.id}</div>
            </button>
          ))}
        </div>

        <div style={cardStyle}>
          <div className="sp-font-mono" style={{ fontSize: 11, color: form.color }}>
            <Building2 size={13} style={{ verticalAlign: 'middle' }} /> 3D BUILDING &amp; INTERIOR DISPLAY EDITOR
          </div>
          <input style={inputStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="3D Building Name" />
          <input style={inputStyle} value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} placeholder="Map Short Name" />
          <input style={inputStyle} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} placeholder="Exterior Billboard / Wall Subtitle" />
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>NEON ACCENT COLOR:</span>
            <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} style={{ width: 46, height: 32, border: 'none', background: 'transparent', cursor: 'pointer' }} />
          </div>
          <input style={inputStyle} value={form.stationLabel} onChange={(e) => setForm({ ...form, stationLabel: e.target.value })} placeholder="Interior Kiosk Prompt Label (for city buildings)" />
          <textarea rows={2} style={inputStyle} value={form.stationMessage} onChange={(e) => setForm({ ...form, stationMessage: e.target.value })} placeholder="Interior Kiosk / Room Display Content" />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" disabled={busy} className="sp-btn" onClick={() => saveBuilding(true)}><Save size={13} /> Stage Draft</button>
            <button type="button" disabled={busy} className="sp-btn sp-btn-primary" onClick={() => saveBuilding(false)}><CheckCircle2 size={13} /> Update 3D World Now</button>
            {profile.buildings?.[selectedId] && !selected?.isCustom && (
              <button type="button" className="sp-btn" onClick={resetBuilding}><RotateCcw size={13} /> Default</button>
            )}
            {selected?.isCustom && onRequestDelete && (
              <button
                type="button"
                className="sp-btn sp-btn-amber"
                onClick={() =>
                  onRequestDelete({
                    label: `Custom 3D Building "${selected.name}"`,
                    applyDelete: (d) => {
                      d.customBuildings = (d.customBuildings || []).filter((cb) => cb.id !== selectedId);
                      return d;
                    },
                  })
                }
              >
                <Trash2 size={13} /> Delete Building
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
