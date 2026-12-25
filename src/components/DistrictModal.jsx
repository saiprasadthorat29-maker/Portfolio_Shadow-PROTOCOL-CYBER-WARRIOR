import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FileCheck2,
  Github,
  GraduationCap,
  Layers,
  Linkedin,
  Mail,
  Search,
  Shield,
  Terminal,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENT_TIMELINE,
  BRANDING,
  CERTIFICATION_CATEGORIES,
  EDUCATION_DATA,
  EXPERIENCE_DATA,
  LINKEDIN_VERIFICATION_REPORT,
  PROJECTS_DATA,
  RESEARCH_DATA,
  SKILL_MATRIX_DATA,
} from '../data/portfolioData';

export default function DistrictModal({
  district,
  certificates,
  audit,
  activeFloorCategory,
  onSelectFloorCategory,
  onOpenCert,
  onEnterRecruiterMode,
  onClose,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkillCat, setSelectedSkillCat] = useState(SKILL_MATRIX_DATA[0].category);
  const [projectFilter, setProjectFilter] = useState('All');
  const [showAuditPanel, setShowAuditPanel] = useState(false);

  const floorCerts = useMemo(() => {
    return certificates.filter((c) => {
      const matchesCat = c.category === activeFloorCategory;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return matchesCat;
      return (
        matchesCat &&
        (c.title.toLowerCase().includes(q) ||
          c.issuer.toLowerCase().includes(q) ||
          c.skills.some((s) => s.toLowerCase().includes(q)))
      );
    });
  }, [certificates, activeFloorCategory, searchQuery]);

  const filteredAchievements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ACHIEVEMENT_TIMELINE;
    return ACHIEVEMENT_TIMELINE.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.org.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  if (!district) return null;

  const renderCertificationHall = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 12,
          alignItems: 'center',
          padding: '14px 16px',
          borderRadius: 12,
          background: 'rgba(0, 245, 212, 0.06)',
          border: '1px solid rgba(0, 245, 212, 0.25)',
        }}
      >
        <div>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>
            11 INTERACTIVE FLOORS // {certificates.length} VERIFIED CREDENTIALS INDEXED
          </div>
          <div style={{ fontSize: 13.5, color: '#9ab0c9', marginTop: 4 }}>
            Selecting a floor updates both this terminal and the physical 3D holographic frames outside in Certification Hall Courtyard.
          </div>
        </div>
        <button className="sp-btn sp-btn-amber" onClick={() => setShowAuditPanel((v) => !v)}>
          <Shield size={14} /> {showAuditPanel ? 'Hide Indexing & Privacy Audit' : 'Asset Indexing & Privacy Audit'}
        </button>
      </div>

      {showAuditPanel && (
        <div
          style={{
            padding: 16,
            borderRadius: 12,
            background: 'rgba(8, 15, 28, 0.95)',
            border: '1px solid rgba(245, 158, 11, 0.4)',
            display: 'grid',
            gap: 10,
            fontSize: 13,
          }}
        >
          <div className="sp-font-mono" style={{ color: '#fbbf24', fontSize: 12 }}>
            AUTOMATIC ZIP / PDF / OCR INDEXING AUDIT REPORT
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <span className="sp-badge">ZIP Entries Scanned: {audit.totalZipFilesScanned}</span>
            <span className="sp-badge" style={{ color: '#00f5d4' }}>Published Unique Certs: {certificates.length}</span>
            <span className="sp-badge">Exact SHA-256 Duplicates Skipped: {audit.exactDuplicatesSkipped.length}</span>
            <span className="sp-badge">Near-Duplicates Consolidated: {audit.nearDuplicatesSkipped.length}</span>
            <span className="sp-badge">0-Byte/Incomplete Skipped: {audit.emptyOrIncompleteFiles.length}</span>
            <span className="sp-badge" style={{ color: '#fbbf24' }}>Privacy/Third-Party Held: {audit.privacyOrThirdPartyHeld.length}</span>
          </div>
          <div style={{ color: '#9ab0c9', fontSize: 12 }}>
            <strong>Privacy & Integrity Protection:</strong> Third-party certificates (e.g. Rohan Bhalekar SIESM, Sanskar Kulkarni email), 0-byte files (`internship.pdf`, `certificate_THORAT_PRASAD_SUDHIR.pdf`), and personal number documents were held back automatically. {audit.uncertainOcrFlagged.length} items with low/sparse OCR text are flagged for manual review.
          </div>
        </div>
      )}

      {/* 11 Floor Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))', gap: 10 }}>
        {CERTIFICATION_CATEGORIES.map((cat, idx) => {
          const count = certificates.filter((c) => c.category === cat).length;
          const active = cat === activeFloorCategory;
          return (
            <button
              key={cat}
              onClick={() => onSelectFloorCategory(cat)}
              style={{
                textAlign: 'left',
                padding: '11px 13px',
                borderRadius: 10,
                cursor: 'pointer',
                border: active ? '1px solid #00f5d4' : '1px solid rgba(148, 163, 184, 0.18)',
                background: active ? 'rgba(0, 245, 212, 0.14)' : 'rgba(11, 18, 34, 0.85)',
                color: active ? '#eef6ff' : '#9ab0c9',
                transition: 'all 0.15s ease',
              }}
            >
              <div className="sp-font-mono" style={{ fontSize: 10.5, color: active ? '#00f5d4' : '#5b718a' }}>
                FLOOR {String(idx + 1).padStart(2, '0')} • {count} {count === 1 ? 'CERT' : 'CERTS'}
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>{cat}</div>
            </button>
          );
        })}
      </div>

      {/* Search within Floor */}
      <div style={{ position: 'relative' }}>
        <Search size={16} style={{ position: 'absolute', left: 13, top: 12, color: '#5b718a' }} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search ${activeFloorCategory} by title, issuer, or skill...`}
          style={{
            width: '100%',
            padding: '10px 14px 10px 38px',
            borderRadius: 10,
            background: '#050b16',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            color: '#eef6ff',
            fontSize: 13.5,
          }}
        />
      </div>

      {/* Certificate Hologram Cards */}
      {floorCerts.length === 0 ? (
        <div
          style={{
            padding: 28,
            borderRadius: 12,
            border: '1px dashed rgba(148, 163, 184, 0.3)',
            textAlign: 'center',
            color: '#9ab0c9',
          }}
        >
          No certificates currently assigned to <strong>{activeFloorCategory}</strong>. You can reassign any certificate into this floor inside its viewer, or upload new files via the asset indexer.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
          {floorCerts.map((cert) => (
            <div
              key={cert.id}
              onClick={() => onOpenCert(cert)}
              style={{
                cursor: 'pointer',
                borderRadius: 12,
                overflow: 'hidden',
                border: '1px solid rgba(0, 245, 212, 0.24)',
                background: 'rgba(10, 17, 32, 0.92)',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.15s ease',
              }}
            >
              <div style={{ height: 155, background: '#040812', position: 'relative', overflow: 'hidden' }}>
                <img
                  src={cert.thumbnailUrl}
                  alt={cert.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                {cert.needsReview && (
                  <span
                    className="sp-badge"
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      background: 'rgba(245, 158, 11, 0.9)',
                      color: '#040812',
                      fontWeight: 700,
                    }}
                  >
                    Review OCR
                  </span>
                )}
              </div>
              <div style={{ padding: 14, flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="sp-font-mono" style={{ fontSize: 10.5, color: '#00f5d4' }}>
                  {cert.issuer}
                </div>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: '#eef6ff', lineHeight: 1.35 }}>
                  {cert.title}
                </div>
                <div className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9', marginTop: 'auto', paddingTop: 6 }}>
                  Issued: {cert.issueDate}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderAchievementMuseum = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ position: 'relative' }}>
        <Search size={16} style={{ position: 'absolute', left: 13, top: 12, color: '#5b718a' }} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search awards, hackathons, research recognitions, or leadership..."
          style={{
            width: '100%',
            padding: '10px 14px 10px 38px',
            borderRadius: 10,
            background: '#050b16',
            border: '1px solid rgba(251, 191, 36, 0.3)',
            color: '#eef6ff',
            fontSize: 13.5,
          }}
        />
      </div>

      <div style={{ display: 'grid', gap: 14 }}>
        {filteredAchievements.map((item, i) => {
          const linkedCert = item.certId ? certificates.find((c) => c.id === item.certId) : null;
          return (
            <div
              key={i}
              style={{
                padding: '16px 18px',
                borderRadius: 12,
                background: 'rgba(11, 18, 34, 0.9)',
                border: '1px solid rgba(251, 191, 36, 0.25)',
                borderLeft: '4px solid #fbbf24',
                display: 'flex',
                justifyContent: 'space-between',
                gap: 16,
                flexWrap: 'wrap',
                alignItems: 'center',
              }}
            >
              <div style={{ flex: 1, minWidth: 260 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="sp-font-mono" style={{ fontSize: 11.5, color: '#fbbf24' }}>
                    {item.date}
                  </span>
                  <span className="sp-badge">{item.category}</span>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 6, color: '#eef6ff' }}>{item.title}</h3>
                <div style={{ fontSize: 13, color: '#38bdf8', marginTop: 2 }}>{item.org}</div>
                <p style={{ fontSize: 13.5, color: '#9ab0c9', marginTop: 6 }}>{item.summary}</p>
              </div>
              {linkedCert ? (
                <button className="sp-btn sp-btn-amber" onClick={() => onOpenCert(linkedCert)}>
                  <Trophy size={14} /> View Evidence
                </button>
              ) : item.fileUrl ? (
                <a href={item.fileUrl} target="_blank" rel="noopener noreferrer" className="sp-btn sp-btn-amber">
                  <ExternalLink size={14} /> View Evidence PDF
                </a>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderResearchCenter = () => (
    <div style={{ display: 'grid', gap: 18 }}>
      {RESEARCH_DATA.map((paper) => (
        <div
          key={paper.id}
          style={{
            borderRadius: 14,
            background: 'rgba(10, 18, 34, 0.92)',
            border: '1px solid rgba(56, 189, 248, 0.32)',
            padding: 20,
            display: 'grid',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <span className="sp-badge" style={{ color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.4)' }}>
              <BookOpen size={12} /> {paper.venue}
            </span>
            <span className="sp-badge" style={{ color: paper.pdfUrl ? '#00f5d4' : '#fbbf24' }}>
              {paper.publicationStatus}
            </span>
          </div>

          <h3 style={{ fontSize: 18, fontWeight: 700, color: '#eef6ff', lineHeight: 1.4 }}>{paper.title}</h3>

          {paper.evidenceImageUrl && (
            <div
              style={{
                borderRadius: 10,
                overflow: 'hidden',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                maxHeight: 280,
                background: '#050a14',
                textAlign: 'center',
              }}
            >
              <img
                src={paper.evidenceImageUrl}
                alt={paper.title}
                style={{ maxHeight: 280, maxWidth: '100%', objectFit: 'contain' }}
              />
            </div>
          )}

          <div>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#5b718a', marginBottom: 6 }}>
              VERIFIED AUTHORS & AFFILIATIONS
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {paper.authors.map((a, idx) => (
                <span
                  key={idx}
                  className="sp-badge"
                  style={{
                    borderColor: a.highlight ? '#00f5d4' : 'rgba(148,163,184,0.2)',
                    color: a.highlight ? '#00f5d4' : '#eef6ff',
                  }}
                >
                  {a.name} ({a.affiliation}){a.orcid ? ` • ORCID ${a.orcid}` : ''}
                </span>
              ))}
            </div>
          </div>

          <div>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#5b718a', marginBottom: 4 }}>
              ABSTRACT
            </div>
            <p style={{ fontSize: 13.8, color: '#cbd5e1', lineHeight: 1.65 }}>{paper.abstract}</p>
            <div style={{ fontSize: 12, color: '#fbbf24', marginTop: 6 }}>{paper.abstractNote}</div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <span className="sp-badge">DOI: {paper.doi || 'Not yet issued / awaiting uploaded publication record'}</span>
            {paper.pdfUrl ? (
              <a href={paper.pdfUrl} target="_blank" rel="noopener noreferrer" className="sp-btn sp-btn-primary">
                <Download size={14} /> Open / Download Verified PDF
              </a>
            ) : (
              <span className="sp-badge" style={{ color: '#fbbf24' }}>
                <AlertCircle size={12} /> Full Paper PDF not yet uploaded
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  const renderExperienceHQ = () => (
    <div style={{ display: 'grid', gap: 16 }}>
      {EXPERIENCE_DATA.map((exp) => (
        <div
          key={exp.id}
          style={{
            padding: 20,
            borderRadius: 14,
            background: 'rgba(11, 18, 34, 0.92)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderLeft: '4px solid #f59e0b',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <span className="sp-font-mono" style={{ fontSize: 11, color: '#f59e0b' }}>
                {exp.type}
              </span>
              <h3 style={{ fontSize: 18, fontWeight: 700, marginTop: 3 }}>{exp.position}</h3>
              <div style={{ fontSize: 14.5, color: '#00f5d4', fontWeight: 600 }}>{exp.organization}</div>
            </div>
            <span className="sp-badge" style={{ height: 'fit-content', color: '#eef6ff' }}>
              <Calendar size={12} /> {exp.duration}
            </span>
          </div>

          <ul style={{ marginTop: 12, paddingLeft: 18, color: '#cbd5e1', fontSize: 13.8, display: 'grid', gap: 6 }}>
            {exp.responsibilities.map((r, idx) => (
              <li key={idx}>{r}</li>
            ))}
          </ul>

          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <span className="sp-font-mono" style={{ fontSize: 11.5, color: '#9ab0c9' }}>
              Source: {exp.verifiedFrom}
            </span>
            {exp.evidenceUrl && (
              <a
                href={exp.evidenceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sp-btn sp-btn-amber"
              >
                <ExternalLink size={14} /> {exp.evidenceLabel}
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  const renderEducationCampus = () => (
    <div style={{ display: 'grid', gap: 18 }}>
      <div
        style={{
          padding: 20,
          borderRadius: 14,
          background: 'rgba(16, 185, 129, 0.08)',
          border: '1px solid rgba(16, 185, 129, 0.35)',
        }}
      >
        <div className="sp-font-mono" style={{ fontSize: 11, color: '#10b981' }}>
          SANJIVANI UNIVERSITY // SCHOOL OF ENGINEERING & TECHNOLOGY
        </div>
        <h3 style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>{EDUCATION_DATA.program}</h3>
        <div style={{ fontSize: 14, color: '#9ab0c9', marginTop: 4 }}>
          {EDUCATION_DATA.institution} • {EDUCATION_DATA.location}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
          <span className="sp-badge" style={{ color: '#10b981' }}>{EDUCATION_DATA.currentStatus}</span>
          <span className="sp-badge">{EDUCATION_DATA.curriculum}</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <div style={{ padding: 18, borderRadius: 12, background: 'rgba(11, 18, 34, 0.9)', border: '1px solid var(--border-soft)' }}>
          <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#10b981', marginBottom: 12 }}>
            ACADEMIC TIMELINE
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            {EDUCATION_DATA.timeline.map((t, idx) => (
              <div key={idx} style={{ borderLeft: '2px solid #10b981', paddingLeft: 12 }}>
                <div className="sp-font-mono" style={{ fontSize: 11, color: '#38bdf8' }}>{t.period}</div>
                <div style={{ fontSize: 13.5, color: '#cbd5e1', marginTop: 2 }}>{t.milestone}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ padding: 18, borderRadius: 12, background: 'rgba(11, 18, 34, 0.9)', border: '1px solid var(--border-soft)' }}>
          <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#10b981', marginBottom: 12 }}>
            RELEVANT COURSEWORK & LABS
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {EDUCATION_DATA.coursework.map((cw) => (
              <span key={cw} className="sp-badge" style={{ color: '#eef6ff' }}>{cw}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderProjectLab = () => {
    const categories = ['All', 'Cybersecurity', 'Web & Campus', 'Hardware / Pending'];
    const shown = PROJECTS_DATA.filter((p) => {
      if (projectFilter === 'All') return true;
      if (projectFilter === 'Cybersecurity') return p.category.toLowerCase().includes('cyber');
      if (projectFilter === 'Web & Campus') {
        return (
          p.category.toLowerCase().includes('web') ||
          p.category.toLowerCase().includes('saas') ||
          p.category.toLowerCase().includes('campus')
        );
      }
      return p.status.toLowerCase().includes('awaiting') || p.status.toLowerCase().includes('initialized');
    });

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              className={`sp-btn ${projectFilter === cat ? 'sp-btn-primary' : ''}`}
              onClick={() => setProjectFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 14 }}>
          {shown.map((proj) => {
            const isPending = proj.status.toLowerCase().includes('awaiting') || proj.status.toLowerCase().includes('initialized');
            return (
              <div
                key={proj.id}
                style={{
                  padding: 18,
                  borderRadius: 14,
                  background: 'rgba(11, 18, 34, 0.92)',
                  border: isPending
                    ? '1px dashed rgba(245, 158, 11, 0.45)'
                    : '1px solid rgba(168, 85, 247, 0.35)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <span className="sp-font-mono" style={{ fontSize: 11, color: '#c084fc' }}>
                    {proj.category}
                  </span>
                  <span className="sp-badge" style={{ color: isPending ? '#fbbf24' : '#00f5d4' }}>
                    {proj.status}
                  </span>
                </div>

                <h3 style={{ fontSize: 17, fontWeight: 700, color: '#eef6ff' }}>{proj.name}</h3>
                <p style={{ fontSize: 13.3, color: '#9ab0c9', lineHeight: 1.55 }}>{proj.description}</p>

                <ul style={{ paddingLeft: 16, fontSize: 12.5, color: '#cbd5e1', display: 'grid', gap: 4 }}>
                  {proj.features.map((f, idx) => (
                    <li key={idx}>{f}</li>
                  ))}
                </ul>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 'auto', paddingTop: 6 }}>
                  {proj.tech.map((t) => (
                    <span key={t} className="sp-badge" style={{ fontSize: 10.5 }}>{t}</span>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 6 }}>
                  {proj.githubUrl && (
                    <a href={proj.githubUrl} target="_blank" rel="noopener noreferrer" className="sp-btn">
                      <Github size={13} /> GitHub Repo
                    </a>
                  )}
                  {proj.liveUrl && (
                    <a href={proj.liveUrl} target="_blank" rel="noopener noreferrer" className="sp-btn sp-btn-primary">
                      <ExternalLink size={13} /> Live Demo
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderSkillMatrix = () => {
    const activeCatObj = SKILL_MATRIX_DATA.find((s) => s.category === selectedSkillCat) || SKILL_MATRIX_DATA[0];
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
        <div style={{ display: 'grid', gap: 8 }}>
          {SKILL_MATRIX_DATA.map((cat) => {
            const active = cat.category === selectedSkillCat;
            return (
              <button
                key={cat.category}
                onClick={() => setSelectedSkillCat(cat.category)}
                style={{
                  textAlign: 'left',
                  padding: '12px 14px',
                  borderRadius: 10,
                  cursor: 'pointer',
                  border: active ? '1px solid #22d3ee' : '1px solid var(--border-soft)',
                  background: active ? 'rgba(34, 211, 238, 0.14)' : 'rgba(10, 17, 32, 0.85)',
                  color: '#eef6ff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontWeight: 600, fontSize: 13.5 }}>{cat.category}</span>
                <span className="sp-font-mono" style={{ fontSize: 12, color: cat.proficiency ? '#22d3ee' : '#fbbf24' }}>
                  {cat.proficiency ? `${cat.proficiency}%` : 'Pending'}
                </span>
              </button>
            );
          })}
        </div>

        <div
          style={{
            padding: 20,
            borderRadius: 14,
            background: 'rgba(10, 17, 32, 0.92)',
            border: '1px solid rgba(34, 211, 238, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#22d3ee' }}>
              NEURAL SKILL NODE // EVIDENCE-VERIFIED
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>{activeCatObj.category}</h3>
            <div style={{ fontSize: 12.5, color: '#9ab0c9', marginTop: 4 }}>{activeCatObj.evidenceLevel}</div>
          </div>

          <div style={{ display: 'grid', gap: 14 }}>
            {activeCatObj.skills.map((sk) => (
              <div key={sk.name} style={{ padding: 14, borderRadius: 10, background: 'rgba(5, 11, 22, 0.85)', border: '1px solid var(--border-soft)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: 14.5 }}>{sk.name}</span>
                  <span className="sp-font-mono" style={{ fontSize: 12, color: sk.level ? '#00f5d4' : '#fbbf24' }}>
                    {sk.level ? `${sk.level}%` : 'Unrated — Upload Files'}
                  </span>
                </div>
                {sk.level && (
                  <div style={{ height: 7, borderRadius: 99, background: 'rgba(148, 163, 184, 0.16)', overflow: 'hidden', marginBottom: 8 }}>
                    <div
                      style={{
                        width: `${sk.level}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #00f5d4, #38bdf8)',
                      }}
                    />
                  </div>
                )}
                <div style={{ fontSize: 12.5, color: '#9ab0c9' }}>
                  <strong>Verified Evidence:</strong> {sk.evidence}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderResumeTerminal = () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
      <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(244, 63, 94, 0.35)', background: '#070d19' }}>
        <iframe
          src="/assets/resume/Prasad_Thorat_Resume.pdf#view=FitH"
          title="Prasad Thorat Resume PDF"
          style={{ width: '100%', height: 470, border: 'none' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ padding: 18, borderRadius: 12, background: 'rgba(11, 18, 34, 0.92)', border: '1px solid var(--border-soft)' }}>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#f43f5e' }}>
            VERIFIED CYBER WARRIOR DOSSIER
          </div>
          <h3 style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>{BRANDING.playerName}</h3>
          <p style={{ fontSize: 13.5, color: '#9ab0c9', marginTop: 6 }}>{BRANDING.subtitle}</p>
          <p style={{ fontSize: 13, color: '#cbd5e1', marginTop: 6 }}>{BRANDING.university}</p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
            <a href="/assets/resume/Prasad_Thorat_Resume.pdf" download="Prasad_Sudhir_Thorat_Resume.pdf" className="sp-btn sp-btn-primary">
              <Download size={14} /> Download PDF Resume
            </a>
            <a href="/assets/resume/Prasad_Thorat_Resume.jpeg" download="Prasad_Sudhir_Thorat_Resume.jpeg" className="sp-btn">
              <Download size={14} /> Visual Resume (JPEG)
            </a>
          </div>
        </div>

        <div style={{ padding: 18, borderRadius: 12, background: 'rgba(11, 18, 34, 0.92)', border: '1px solid var(--border-soft)', display: 'grid', gap: 10 }}>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#5b718a' }}>DIRECT LINKS</div>
          <a href={BRANDING.linkedin} target="_blank" rel="noopener noreferrer" className="sp-btn">
            <Linkedin size={14} /> LinkedIn Profile
          </a>
          <a href={BRANDING.github} target="_blank" rel="noopener noreferrer" className="sp-btn">
            <Github size={14} /> GitHub Repositories
          </a>
          <a href={`mailto:${BRANDING.email}`} className="sp-btn">
            <Mail size={14} /> Work: {BRANDING.email}
          </a>
          <a href={`mailto:${BRANDING.personalEmail}`} className="sp-btn">
            <Mail size={14} /> Personal: {BRANDING.personalEmail}
          </a>
          <a href={BRANDING.calendly} target="_blank" rel="noopener noreferrer" className="sp-btn sp-btn-amber">
            <Calendar size={14} /> Book 30-Min Calendly Call
          </a>
        </div>
      </div>
    </div>
  );

  const renderContactPortal = () => (
    <div style={{ display: 'grid', gap: 18 }}>
      <div
        style={{
          padding: 22,
          borderRadius: 14,
          background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.14), rgba(0, 245, 212, 0.08))',
          border: '1px solid rgba(236, 72, 153, 0.35)',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          alignItems: 'center',
        }}
      >
        <div>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#f472b6' }}>
            RECRUITMENT & COLLABORATION PORTAL
          </div>
          <h3 style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>Connect with {BRANDING.playerName}</h3>
          <p style={{ fontSize: 14, color: '#cbd5e1', marginTop: 4 }}>
            Open to Cybersecurity, Applied AI, and Software Engineering internships & research collaborations.
          </p>
        </div>
        <button className="sp-btn sp-btn-primary" onClick={onEnterRecruiterMode}>
          <UserCheck size={15} /> Switch to Recruiter Mode
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <a href={BRANDING.linkedin} target="_blank" rel="noopener noreferrer" className="sp-btn" style={{ padding: 16, justifyContent: 'flex-start' }}>
          <Linkedin size={18} color="#38bdf8" /> LinkedIn
        </a>
        <a href={BRANDING.github} target="_blank" rel="noopener noreferrer" className="sp-btn" style={{ padding: 16, justifyContent: 'flex-start' }}>
          <Github size={18} color="#00f5d4" /> GitHub (25 Repos)
        </a>
        <a href={`mailto:${BRANDING.email}`} className="sp-btn" style={{ padding: 16, justifyContent: 'flex-start' }}>
          <Mail size={18} color="#fbbf24" /> Work: {BRANDING.email}
        </a>
        <a href={`mailto:${BRANDING.personalEmail}`} className="sp-btn" style={{ padding: 16, justifyContent: 'flex-start' }}>
          <Mail size={18} color="#00f5d4" /> Personal: {BRANDING.personalEmail}
        </a>
        <a href={BRANDING.calendly} target="_blank" rel="noopener noreferrer" className="sp-btn" style={{ padding: 16, justifyContent: 'flex-start' }}>
          <Calendar size={18} color="#f472b6" /> Calendly (30 min)
        </a>
      </div>

      {/* LinkedIn Cross-Check Verification Audit */}
      <div
        style={{
          padding: 18,
          borderRadius: 12,
          background: 'rgba(10, 17, 32, 0.92)',
          border: '1px solid rgba(245, 158, 11, 0.35)',
        }}
      >
        <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#fbbf24', marginBottom: 8 }}>
          LINKEDIN PROFILE CROSS-CHECK REPORT ({LINKEDIN_VERIFICATION_REPORT.linkedinAccessStatus})
        </div>
        <p style={{ fontSize: 13, color: '#9ab0c9', marginBottom: 12 }}>
          {LINKEDIN_VERIFICATION_REPORT.linkedinNote}
        </p>
        <div style={{ display: 'grid', gap: 8 }}>
          {LINKEDIN_VERIFICATION_REPORT.items.map((it) => (
            <div
              key={it.item}
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: 'rgba(5, 11, 22, 0.85)',
                border: '1px solid var(--border-soft)',
                fontSize: 12.8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <strong style={{ color: '#eef6ff' }}>{it.item}</strong>
                <span
                  className="sp-badge"
                  style={{ color: it.status === 'pending-export' ? '#fbbf24' : '#00f5d4' }}
                >
                  {it.status === 'pending-export' ? 'Pending LinkedIn Export' : 'Verified'}
                </span>
              </div>
              <div style={{ color: '#9ab0c9', marginTop: 4 }}>{it.source}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const iconMap = {
    'certification-hall': <Award size={20} />,
    'achievement-museum': <Trophy size={20} />,
    'research-center': <BookOpen size={20} />,
    'experience-hq': <Briefcase size={20} />,
    'education-campus': <GraduationCap size={20} />,
    'project-lab': <Cpu size={20} />,
    'skill-matrix': <Layers size={20} />,
    'resume-terminal': <FileCheck2 size={20} />,
    'contact-portal': <Terminal size={20} />,
  };

  return (
    <div className="sp-modal-overlay" onClick={onClose}>
      <div className="sp-modal-box sp-glass" onClick={(e) => e.stopPropagation()}>
        <div className="sp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                background: `${district.color}22`,
                border: `1px solid ${district.color}88`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: district.color,
              }}
            >
              {iconMap[district.id] || <CheckCircle2 size={20} />}
            </div>
            <div>
              <div className="sp-font-mono" style={{ fontSize: 11, color: district.color }}>
                SHADOW PROTOCOL // {district.subtitle.toUpperCase()}
              </div>
              <h2 className="sp-font-display" style={{ fontSize: 19, fontWeight: 800 }}>
                {district.name.toUpperCase()}
              </h2>
            </div>
          </div>
          <button className="sp-btn" onClick={onClose}>
            <X size={16} /> EXIT BUILDING [ESC]
          </button>
        </div>

        <div className="sp-modal-body">
          {district.id === 'certification-hall' && renderCertificationHall()}
          {district.id === 'achievement-museum' && renderAchievementMuseum()}
          {district.id === 'research-center' && renderResearchCenter()}
          {district.id === 'experience-hq' && renderExperienceHQ()}
          {district.id === 'education-campus' && renderEducationCampus()}
          {district.id === 'project-lab' && renderProjectLab()}
          {district.id === 'skill-matrix' && renderSkillMatrix()}
          {district.id === 'resume-terminal' && renderResumeTerminal()}
          {district.id === 'contact-portal' && renderContactPortal()}
        </div>
      </div>
    </div>
  );
}
