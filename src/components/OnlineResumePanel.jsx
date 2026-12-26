import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Download, Eye, FileText, History, ShieldCheck } from 'lucide-react';
import { useProfile } from '../context/ProfileContext';
import { createResumeBlobUrl, downloadGeneratedResumePdf } from '../utils/resumePdfGenerator';

export default function OnlineResumePanel({ onResumeAction }) {
  const { profile } = useProfile();
  const [selectedVerIdx, setSelectedVerIdx] = useState(0);
  const [viewMode, setViewMode] = useState('pdf'); // 'pdf' | 'html'
  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);

  const versions = profile.resumeVersions || [];
  const activeVersionMeta = versions[selectedVerIdx] || versions[0] || {
    version: `v${profile.resumeVersionNumber || 1}.0`,
    timestamp: profile.updatedAt,
    summary: 'Current verified resume',
    snapshot: null,
  };

  const targetProfile = useMemo(() => {
    if (selectedVerIdx === 0 || !activeVersionMeta?.snapshot) return profile;
    return {
      ...activeVersionMeta.snapshot,
      resumeVersions: profile.resumeVersions,
    };
  }, [profile, selectedVerIdx, activeVersionMeta]);

  useEffect(() => {
    const url = createResumeBlobUrl(targetProfile, activeVersionMeta);
    setPdfBlobUrl(url);
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [targetProfile, activeVersionMeta]);

  const updatedLabel = activeVersionMeta?.timestamp
    ? new Date(activeVersionMeta.timestamp).toLocaleString()
    : 'Verified';

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Header Controls & Version Picker */}
      <div
        style={{
          padding: 16,
          borderRadius: 12,
          background: 'rgba(10, 17, 32, 0.92)',
          border: '1px solid rgba(0, 245, 212, 0.3)',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
        }}
      >
        <div>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={13} /> DYNAMIC ATS RESUME ENGINE // {activeVersionMeta.version}
          </div>
          <div style={{ fontSize: 12.5, color: '#9ab0c9', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={12} /> Last Synced: <strong style={{ color: '#eef6ff' }}>{updatedLabel}</strong>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            className={`sp-btn ${viewMode === 'pdf' ? 'sp-btn-primary' : ''}`}
            onClick={() => setViewMode('pdf')}
          >
            <FileText size={13} /> ATS PDF Preview
          </button>
          <button
            className={`sp-btn ${viewMode === 'html' ? 'sp-btn-primary' : ''}`}
            onClick={() => setViewMode('html')}
          >
            <Eye size={13} /> Online Web Resume
          </button>
          <button
            className="sp-btn sp-btn-amber"
            onClick={() => {
              downloadGeneratedResumePdf(targetProfile, activeVersionMeta);
              onResumeAction?.();
            }}
          >
            <Download size={14} /> Download {activeVersionMeta.version} PDF
          </button>
          {profile.branding?.resumeUrl && (
            <a
              href={profile.branding.resumeUrl}
              download="Prasad_Sudhir_Thorat_Resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="sp-btn"
              onClick={() => onResumeAction?.()}
            >
              <Download size={14} /> Uploaded Resume PDF
            </a>
          )}
        </div>
      </div>

      {/* Previous Resume Versions Strip */}
      {versions.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9', display: 'flex', alignItems: 'center', gap: 5 }}>
            <History size={13} color="#38bdf8" /> Resume Versions:
          </span>
          {versions.map((v, idx) => (
            <button
              key={`${v.version}-${idx}`}
              className={`sp-btn ${selectedVerIdx === idx ? 'sp-btn-primary' : ''}`}
              style={{ padding: '4px 10px', fontSize: 11 }}
              onClick={() => setSelectedVerIdx(idx)}
              title={v.summary}
            >
              {v.version} ({String(v.timestamp || '').slice(0, 10)})
            </button>
          ))}
        </div>
      )}

      {viewMode === 'pdf' ? (
        <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(56, 189, 248, 0.35)', background: '#070d19' }}>
          {pdfBlobUrl && (
            <iframe
              src={pdfBlobUrl}
              title={`Dynamic ATS Resume ${activeVersionMeta.version}`}
              style={{ width: '100%', height: 470, border: 'none' }}
            />
          )}
        </div>
      ) : (
        /* Clean ATS-Structured Online Web Resume */
        <article
          style={{
            padding: '24px 26px',
            borderRadius: 12,
            background: '#ffffff',
            color: '#0f172a',
            display: 'grid',
            gap: 16,
            lineHeight: 1.5,
          }}
        >
          <header style={{ borderBottom: '2px solid #0f172a', paddingBottom: 10 }}>
            <h3 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a' }}>{targetProfile.branding?.playerName}</h3>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0369a1', marginTop: 2 }}>
              {targetProfile.branding?.subtitle}
            </div>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
              {targetProfile.branding?.email} • {targetProfile.branding?.personalEmail} • {targetProfile.education?.institution}
            </div>
          </header>

          {targetProfile.about && (
            <section>
              <h4 style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', color: '#0f172a', borderBottom: '1px solid #cbd5e1', paddingBottom: 3, marginBottom: 6 }}>
                PROFESSIONAL SUMMARY
              </h4>
              <p style={{ fontSize: 13, color: '#1e293b' }}>{targetProfile.about}</p>
            </section>
          )}

          <section>
            <h4 style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', color: '#0f172a', borderBottom: '1px solid #cbd5e1', paddingBottom: 3, marginBottom: 6 }}>
              EDUCATION
            </h4>
            <div style={{ fontSize: 13, fontWeight: 700 }}>
              {targetProfile.education?.program} — {targetProfile.education?.institution}
            </div>
            <div style={{ fontSize: 12, color: '#475569' }}>
              {targetProfile.education?.currentStatus} | {targetProfile.education?.curriculum}
            </div>
          </section>

          <section>
            <h4 style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', color: '#0f172a', borderBottom: '1px solid #cbd5e1', paddingBottom: 3, marginBottom: 6 }}>
              EXPERIENCE &amp; LEADERSHIP
            </h4>
            <div style={{ display: 'grid', gap: 10 }}>
              {(targetProfile.experience || []).map((exp) => (
                <div key={exp.id}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>
                    {exp.position} — {exp.organization} <span style={{ fontWeight: 500, color: '#475569' }}>({exp.duration})</span>
                  </div>
                  <ul style={{ paddingLeft: 18, fontSize: 12.5, color: '#334155', marginTop: 3 }}>
                    {(exp.responsibilities || []).map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h4 style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', color: '#0f172a', borderBottom: '1px solid #cbd5e1', paddingBottom: 3, marginBottom: 6 }}>
              TECHNICAL SKILLS
            </h4>
            <div style={{ display: 'grid', gap: 4, fontSize: 12.5, color: '#1e293b' }}>
              {(targetProfile.skills || []).map((cat) => (
                <div key={cat.category}>
                  <strong>{cat.category}:</strong> {(cat.skills || []).map((s) => s.name).join(', ')}
                </div>
              ))}
            </div>
          </section>

          <section>
            <h4 style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', color: '#0f172a', borderBottom: '1px solid #cbd5e1', paddingBottom: 3, marginBottom: 6 }}>
              ENGINEERING PROJECTS &amp; RESEARCH
            </h4>
            <div style={{ display: 'grid', gap: 6, fontSize: 12.5, color: '#1e293b' }}>
              {(targetProfile.projects || [])
                .filter((p) => p.statusGroup !== 'Planned concepts')
                .slice(0, 7)
                .map((p) => (
                  <div key={p.id}>
                    <strong>{p.name}</strong> ({p.statusGroup}): {p.description}
                  </div>
                ))}
              {(targetProfile.research || []).map((r) => (
                <div key={r.id}>
                  <strong>Research: {r.title}</strong> — {r.venue} ({r.publicationStatus})
                </div>
              ))}
            </div>
          </section>

          <section>
            <h4 style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', color: '#0f172a', borderBottom: '1px solid #cbd5e1', paddingBottom: 3, marginBottom: 6 }}>
              VERIFIED CERTIFICATIONS ({(targetProfile.certificates || []).length} INDEXED)
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 4, fontSize: 12, color: '#334155' }}>
              {(targetProfile.certificates || []).slice(0, 14).map((c) => (
                <div key={c.id}>• {c.title} ({c.issuer})</div>
              ))}
            </div>
          </section>
        </article>
      )}
    </div>
  );
}
