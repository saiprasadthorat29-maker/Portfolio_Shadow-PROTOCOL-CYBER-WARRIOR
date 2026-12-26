import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  Github,
  Globe,
  GraduationCap,
  Layers,
  Linkedin,
  Mail,
  Search,
  Shield,
  Sparkles,
  Terminal,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CERTIFICATION_CATEGORIES,
  LINKEDIN_VERIFICATION_REPORT,
} from '../data/portfolioData';
import { useProfile } from '../context/ProfileContext';
import OnlineResumePanel from './OnlineResumePanel';

export default function DistrictModal({
  district,
  certificates: certificatesProp,
  audit,
  activeFloorCategory,
  onSelectFloorCategory,
  onOpenCert,
  onResumeInspected,
  onEnterRecruiterMode,
  onClose,
}) {
  const { profile } = useProfile();
  const BRANDING = profile.branding;
  const EXPERIENCE_DATA = profile.experience || [];
  const EDUCATION_DATA = profile.education || {};
  const RESEARCH_DATA = profile.research || [];
  const PROJECTS_DATA = profile.projects || [];
  const SKILL_MATRIX_DATA = profile.skills || [];
  const ACHIEVEMENT_TIMELINE = profile.achievements || [];
  const certificates = certificatesProp || profile.certificates || [];

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkillCat, setSelectedSkillCat] = useState(() => SKILL_MATRIX_DATA[0]?.category || 'Programming');
  const [cyberTab, setCyberTab] = useState('ops'); // 'ops' | 'skills'
  const [projectStatusFilter, setProjectStatusFilter] = useState('All');
  const [selectedHologramId, setSelectedHologramId] = useState(() => PROJECTS_DATA[0]?.id || 'barber-pro');
  const [embedLivePreview, setEmbedLivePreview] = useState(false);
  const [showAllCertFloors, setShowAllCertFloors] = useState(false);
  const [achievementFilter, setAchievementFilter] = useState('All');
  const [showAuditPanel, setShowAuditPanel] = useState(false);

  const floorCerts = useMemo(() => {
    return certificates.filter((c) => {
      const matchesCat = showAllCertFloors || c.category === activeFloorCategory;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return matchesCat;
      return (
        matchesCat &&
        (c.title.toLowerCase().includes(q) ||
          c.issuer.toLowerCase().includes(q) ||
          (c.skills || []).some((s) => s.toLowerCase().includes(q)))
      );
    });
  }, [certificates, activeFloorCategory, showAllCertFloors, searchQuery]);

  const filteredAchievements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ACHIEVEMENT_TIMELINE.filter((a) => {
      const catMatch =
        achievementFilter === 'All' ||
        a.category.toLowerCase().includes(achievementFilter.toLowerCase());
      if (!catMatch) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.org.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q)
      );
    });
  }, [ACHIEVEMENT_TIMELINE, searchQuery, achievementFilter]);

  if (!district) return null;

  const renderCommandCenter = () => (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Personal Profile Banner */}
      <div
        style={{
          padding: 20,
          borderRadius: 14,
          background: 'rgba(0, 245, 212, 0.08)',
          border: '1px solid rgba(0, 245, 212, 0.3)',
          display: 'flex',
          gap: 20,
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <img
          src={BRANDING.avatarUrl}
          alt={BRANDING.playerName}
          style={{ width: 96, height: 96, borderRadius: 14, objectFit: 'cover', border: '2px solid #00f5d4' }}
        />
        <div style={{ flex: 1, minWidth: 240 }}>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>
            COMMAND CENTER // {BRANDING.tagline}
          </div>
          <h3 style={{ fontSize: 22, fontWeight: 800, marginTop: 3 }}>{BRANDING.playerName}</h3>
          <div style={{ fontSize: 14, color: '#38bdf8', fontWeight: 600 }}>{BRANDING.subtitle}</div>
          <div style={{ fontSize: 13.5, color: '#cbd5e1', marginTop: 6 }}>
            {EDUCATION_DATA.program} — {EDUCATION_DATA.institution} ({EDUCATION_DATA.currentStatus})
          </div>
        </div>
      </div>

      {/* Experience & Leadership */}
      <div>
        <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#f59e0b', marginBottom: 12 }}>
          EXPERIENCE, INTERNSHIP & CAMPUS LEADERSHIP
        </div>
        <div style={{ display: 'grid', gap: 14 }}>
          {EXPERIENCE_DATA.map((exp) => (
            <div
              key={exp.id}
              style={{
                padding: 18,
                borderRadius: 12,
                background: 'rgba(11, 18, 34, 0.92)',
                border: '1px solid rgba(245, 158, 11, 0.28)',
                borderLeft: '4px solid #f59e0b',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <span className="sp-font-mono" style={{ fontSize: 11, color: '#f59e0b' }}>{exp.type}</span>
                  <h4 style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>{exp.position}</h4>
                  <div style={{ fontSize: 14, color: '#00f5d4', fontWeight: 600 }}>{exp.organization}</div>
                </div>
                <span className="sp-badge"><Calendar size={12} /> {exp.duration}</span>
              </div>
              <ul style={{ marginTop: 10, paddingLeft: 18, color: '#cbd5e1', fontSize: 13.5, display: 'grid', gap: 5 }}>
                {exp.responsibilities.map((r, idx) => <li key={idx}>{r}</li>)}
              </ul>
              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                <span className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>Source: {exp.verifiedFrom}</span>
                {exp.evidenceUrl && (
                  <a href={exp.evidenceUrl} target="_blank" rel="noopener noreferrer" className="sp-btn sp-btn-amber">
                    <ExternalLink size={13} /> {exp.evidenceLabel}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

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
          background: 'rgba(16, 185, 129, 0.08)',
          border: '1px solid rgba(16, 185, 129, 0.3)',
        }}
      >
        <div>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#10b981' }}>
            11 INTERACTIVE FLOORS // {certificates.length} VERIFIED CREDENTIALS INDEXED
          </div>
          <div style={{ fontSize: 13.5, color: '#9ab0c9', marginTop: 4 }}>
            Switching floors updates both this holographic gallery and the 3D frames in the Certification Hall forecourt.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className={`sp-btn ${showAllCertFloors ? 'sp-btn-primary' : ''}`}
            onClick={() => setShowAllCertFloors((v) => !v)}
          >
            <Layers size={14} /> {showAllCertFloors ? `Showing All ${certificates.length}` : `Browse All ${certificates.length}`}
          </button>
          <button className="sp-btn sp-btn-amber" onClick={() => setShowAuditPanel((v) => !v)}>
            <Shield size={14} /> {showAuditPanel ? 'Hide Indexing Audit' : 'Asset Indexing & Privacy Audit'}
          </button>
        </div>
      </div>

      {showAuditPanel && (
        <div style={{ padding: 16, borderRadius: 12, background: 'rgba(8, 15, 28, 0.95)', border: '1px solid rgba(245, 158, 11, 0.4)', display: 'grid', gap: 10, fontSize: 13 }}>
          <div className="sp-font-mono" style={{ color: '#fbbf24', fontSize: 12 }}>AUTOMATIC ZIP / PDF / OCR INDEXING AUDIT</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <span className="sp-badge">ZIP Entries Scanned: {audit.totalZipFilesScanned}</span>
            <span className="sp-badge" style={{ color: '#00f5d4' }}>Published Unique Certs: {certificates.length}</span>
            <span className="sp-badge">Duplicates Skipped: {audit.exactDuplicatesSkipped.length + audit.nearDuplicatesSkipped.length}</span>
            <span className="sp-badge">Incomplete Skipped: {audit.emptyOrIncompleteFiles.length}</span>
            <span className="sp-badge" style={{ color: '#fbbf24' }}>Privacy/Third-Party Held: {audit.privacyOrThirdPartyHeld.length}</span>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))', gap: 10 }}>
        {CERTIFICATION_CATEGORIES.map((cat, idx) => {
          const count = certificates.filter((c) => c.category === cat).length;
          const active = !showAllCertFloors && cat === activeFloorCategory;
          return (
            <button
              key={cat}
              onClick={() => {
                setShowAllCertFloors(false);
                onSelectFloorCategory(cat);
              }}
              style={{
                textAlign: 'left',
                padding: '11px 13px',
                borderRadius: 10,
                cursor: 'pointer',
                border: active ? '1px solid #10b981' : '1px solid rgba(148, 163, 184, 0.18)',
                background: active ? 'rgba(16, 185, 129, 0.16)' : 'rgba(11, 18, 34, 0.85)',
                color: active ? '#eef6ff' : '#9ab0c9',
              }}
            >
              <div className="sp-font-mono" style={{ fontSize: 10.5, color: active ? '#34d399' : '#5b718a' }}>
                FLOOR {String(idx + 1).padStart(2, '0')} • {count} {count === 1 ? 'CERT' : 'CERTS'}
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>{cat}</div>
            </button>
          );
        })}
      </div>

      <div style={{ position: 'relative' }}>
        <Search size={16} style={{ position: 'absolute', left: 13, top: 12, color: '#5b718a' }} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search ${activeFloorCategory} by title, issuer, or skill...`}
          style={{ width: '100%', padding: '10px 14px 10px 38px', borderRadius: 10, background: '#050b16', border: '1px solid rgba(148, 163, 184, 0.25)', color: '#eef6ff', fontSize: 13.5 }}
        />
      </div>

      {floorCerts.length === 0 ? (
        <div style={{ padding: 28, borderRadius: 12, border: '1px dashed rgba(148, 163, 184, 0.3)', textAlign: 'center', color: '#9ab0c9' }}>
          No certificates assigned to <strong>{showAllCertFloors ? 'All Floors' : activeFloorCategory}</strong> matching your search.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
          {floorCerts.map((cert) => (
            <div
              key={cert.id}
              style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(16, 185, 129, 0.28)', background: 'rgba(10, 17, 32, 0.92)', display: 'flex', flexDirection: 'column' }}
            >
              <div style={{ height: 155, background: '#040812', position: 'relative', cursor: 'pointer' }} onClick={() => onOpenCert(cert)}>
                <img src={cert.thumbnailUrl} alt={cert.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                {cert.needsReview && (
                  <span className="sp-badge" style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(245, 158, 11, 0.9)', color: '#040812', fontWeight: 700 }}>
                    Review OCR
                  </span>
                )}
              </div>
              <div style={{ padding: 14, flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="sp-font-mono" style={{ fontSize: 10.5, color: '#34d399' }}>{cert.issuer}</div>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: '#eef6ff' }}>{cert.title}</div>
                <div className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9', paddingTop: 2 }}>
                  Issued: {cert.issueDate} • {cert.fileType.toUpperCase()}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 8 }}>
                  <button className="sp-btn sp-btn-primary" style={{ flex: 1, padding: '7px 10px' }} onClick={() => onOpenCert(cert)}>
                    <Eye size={13} /> Preview
                  </button>
                  <a
                    href={cert.fileUrl}
                    download={cert.sourceFilename || `${cert.id}.${cert.fileType === 'pdf' ? 'pdf' : 'jpg'}`}
                    className="sp-btn"
                    style={{ padding: '7px 10px' }}
                    title="Download original certificate"
                  >
                    <Download size={13} />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderAchievementMuseum = () => {
    const timelineCats = ['All', 'Industry', 'Research', 'Leadership', 'Hackathon', 'Award'];
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ padding: '14px 16px', borderRadius: 12, background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#fbbf24' }}>
              CAREER ACHIEVEMENT HALL // VERIFIED PROFESSIONAL TIMELINE
            </div>
            <div style={{ fontSize: 13.5, color: '#cbd5e1', marginTop: 4 }}>
              Chronological record of industry internship, research pre-approvals, campus leadership, and competition recognitions.
            </div>
          </div>
          <span className="sp-badge" style={{ color: '#fbbf24' }}>{ACHIEVEMENT_TIMELINE.length} Verified Milestones</span>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {timelineCats.map((cat) => (
            <button
              key={cat}
              className={`sp-btn ${achievementFilter === cat ? 'sp-btn-primary' : ''}`}
              onClick={() => setAchievementFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 13, top: 12, color: '#5b718a' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search career timeline, awards, hackathons, research, or leadership..."
            style={{ width: '100%', padding: '10px 14px 10px 38px', borderRadius: 10, background: '#050b16', border: '1px solid rgba(251, 191, 36, 0.3)', color: '#eef6ff', fontSize: 13.5 }}
          />
        </div>

        <div style={{ display: 'grid', gap: 14, borderLeft: '2px solid rgba(251, 191, 36, 0.35)', paddingLeft: 16, marginLeft: 6 }}>
          {filteredAchievements.map((item, i) => {
            const linkedCert = item.certId ? certificates.find((c) => c.id === item.certId) : null;
            return (
              <div key={i} style={{ padding: '16px 18px', borderRadius: 12, background: 'rgba(11, 18, 34, 0.92)', border: '1px solid rgba(251, 191, 36, 0.25)', display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="sp-font-mono" style={{ fontSize: 11.5, color: '#fbbf24' }}>{item.date}</span>
                    <span className="sp-badge">{item.category}</span>
                  </div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 6 }}>{item.title}</h3>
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
  };

  const renderResearchLab = () => (
    <div style={{ display: 'grid', gap: 18 }}>
      <div style={{ padding: '14px 16px', borderRadius: 12, background: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.3)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#38bdf8' }}>
            RESEARCH INTELLIGENCE ROOM // ACADEMIC PUBLICATIONS & MANUSCRIPTS
          </div>
          <div style={{ fontSize: 13.5, color: '#cbd5e1', marginTop: 4 }}>
            Verified IEEE OCIT 2026 ANN underwater sensor study, IGI Global pre-approved chapter, and Sanjivani AI-IDS paper.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="sp-badge" style={{ color: '#38bdf8' }}>{RESEARCH_DATA.length} Research Works</span>
          <span className="sp-badge" style={{ color: '#00f5d4' }}>2 AI / Cybersecurity Tracks</span>
        </div>
      </div>
      {RESEARCH_DATA.map((paper) => (
        <div key={paper.id} style={{ borderRadius: 14, background: 'rgba(10, 18, 34, 0.92)', border: '1px solid rgba(56, 189, 248, 0.32)', padding: 20, display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <span className="sp-badge" style={{ color: '#38bdf8' }}><BookOpen size={12} /> {paper.venue}</span>
            <span className="sp-badge" style={{ color: paper.pdfUrl ? '#00f5d4' : '#fbbf24' }}>{paper.publicationStatus}</span>
          </div>
          <h3 style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.4 }}>{paper.title}</h3>
          {paper.evidenceImageUrl && (
            <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(148, 163, 184, 0.2)', maxHeight: 260, background: '#050a14', textAlign: 'center' }}>
              <img src={paper.evidenceImageUrl} alt={paper.title} style={{ maxHeight: 260, maxWidth: '100%', objectFit: 'contain' }} />
            </div>
          )}
          <div>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#5b718a', marginBottom: 6 }}>VERIFIED AUTHORS & AFFILIATIONS</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {paper.authors.map((a, idx) => (
                <span key={idx} className="sp-badge" style={{ borderColor: a.highlight ? '#00f5d4' : 'rgba(148,163,184,0.2)', color: a.highlight ? '#00f5d4' : '#eef6ff' }}>
                  {a.name} ({a.affiliation}){a.orcid ? ` • ORCID ${a.orcid}` : ''}
                </span>
              ))}
            </div>
          </div>
          <div>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#5b718a', marginBottom: 4 }}>ABSTRACT</div>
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
              <span className="sp-badge" style={{ color: '#fbbf24' }}><AlertCircle size={12} /> Full Paper PDF not yet uploaded</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  const renderEducationCampus = () => (
    <div style={{ display: 'grid', gap: 18 }}>
      <div style={{ padding: 20, borderRadius: 14, background: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.35)' }}>
        <div className="sp-font-mono" style={{ fontSize: 11, color: '#22c55e' }}>SANJIVANI UNIVERSITY // SCHOOL OF ENGINEERING & TECHNOLOGY</div>
        <h3 style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>{EDUCATION_DATA.program}</h3>
        <div style={{ fontSize: 14, color: '#9ab0c9', marginTop: 4 }}>{EDUCATION_DATA.institution} • {EDUCATION_DATA.location}</div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
          <span className="sp-badge" style={{ color: '#22c55e' }}>{EDUCATION_DATA.currentStatus}</span>
          <span className="sp-badge">{EDUCATION_DATA.curriculum}</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <div style={{ padding: 18, borderRadius: 12, background: 'rgba(11, 18, 34, 0.9)', border: '1px solid var(--border-soft)' }}>
          <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#22c55e', marginBottom: 12 }}>ACADEMIC TIMELINE</div>
          <div style={{ display: 'grid', gap: 12 }}>
            {EDUCATION_DATA.timeline.map((t, idx) => (
              <div key={idx} style={{ borderLeft: '2px solid #22c55e', paddingLeft: 12 }}>
                <div className="sp-font-mono" style={{ fontSize: 11, color: '#38bdf8' }}>{t.period}</div>
                <div style={{ fontSize: 13.5, color: '#cbd5e1', marginTop: 2 }}>{t.milestone}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ padding: 18, borderRadius: 12, background: 'rgba(11, 18, 34, 0.9)', border: '1px solid var(--border-soft)' }}>
          <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#22c55e', marginBottom: 12 }}>RELEVANT COURSEWORK & LABS</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {EDUCATION_DATA.coursework.map((cw) => (
              <span key={cw} className="sp-badge" style={{ color: '#eef6ff' }}>{cw}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderProjectDevelopmentCenter = () => {
    const groups = ['All', 'Completed and deployed', 'In development', 'Planned concepts'];
    const shown = PROJECTS_DATA.filter((p) =>
      projectStatusFilter === 'All' ? true : p.statusGroup === projectStatusFilter
    );
    const activeHolo = PROJECTS_DATA.find((p) => p.id === selectedHologramId) || shown[0] || PROJECTS_DATA[0];
    const holoColor =
      activeHolo.statusGroup === 'Completed and deployed'
        ? '#00f5d4'
        : activeHolo.statusGroup === 'In development'
        ? '#38bdf8'
        : '#fbbf24';

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Project Hologram System Active Projection */}
        <div
          style={{
            padding: 18,
            borderRadius: 14,
            background: 'radial-gradient(circle at 85% 20%, rgba(168, 85, 247, 0.16), rgba(6, 12, 26, 0.96))',
            border: `1px solid ${holoColor}66`,
            display: 'grid',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#c084fc', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={13} /> PROJECT HOLOGRAM SYSTEM // ACTIVE SCHEMATIC
            </div>
            <span className="sp-badge" style={{ color: holoColor }}>{activeHolo.statusGroup}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              <h3 className="sp-font-display" style={{ fontSize: 20, fontWeight: 800, color: '#eef6ff' }}>{activeHolo.name}</h3>
              <div className="sp-font-mono" style={{ fontSize: 11.5, color: holoColor, marginTop: 3 }}>{activeHolo.status}</div>
              <p style={{ fontSize: 13.5, color: '#cbd5e1', marginTop: 8, lineHeight: 1.6 }}>{activeHolo.description}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                {activeHolo.tech.map((t) => <span key={t} className="sp-badge">{t}</span>)}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 200 }}>
              {activeHolo.githubUrl ? (
                <a href={activeHolo.githubUrl} target="_blank" rel="noopener noreferrer" className="sp-btn">
                  <Github size={14} /> Open GitHub Repository
                </a>
              ) : (
                <span className="sp-badge">No public GitHub repo archived yet</span>
              )}
              {activeHolo.liveUrl ? (
                <>
                  <a href={activeHolo.liveUrl} target="_blank" rel="noopener noreferrer" className="sp-btn sp-btn-primary">
                    <ExternalLink size={14} /> Launch Live Deployment
                  </a>
                  <button className="sp-btn" onClick={() => setEmbedLivePreview((v) => !v)}>
                    <Globe size={14} /> {embedLivePreview ? 'Hide Demo Preview Frame' : 'Preview Live Demo Inline'}
                  </button>
                </>
              ) : (
                <span className="sp-badge" style={{ color: '#fbbf24' }}>No live deployment URL invented</span>
              )}
            </div>
          </div>

          {embedLivePreview && activeHolo.liveUrl && (
            <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(0, 245, 212, 0.35)', background: '#040812' }}>
              <div style={{ padding: '6px 12px', borderBottom: '1px solid rgba(148,163,184,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, fontFamily: 'var(--font-mono)', color: '#9ab0c9' }}>
                <span>LIVE DEMO SANDBOX: {activeHolo.liveUrl}</span>
                <a href={activeHolo.liveUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#00f5d4' }}>Open in New Tab ↗</a>
              </div>
              <iframe src={activeHolo.liveUrl} title={activeHolo.name} style={{ width: '100%', height: 320, border: 'none', background: '#0a0f1c' }} />
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {groups.map((grp) => (
            <button
              key={grp}
              className={`sp-btn ${projectStatusFilter === grp ? 'sp-btn-primary' : ''}`}
              onClick={() => setProjectStatusFilter(grp)}
            >
              {grp}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 14 }}>
          {shown.map((proj) => {
            const statusColor =
              proj.statusGroup === 'Completed and deployed'
                ? '#00f5d4'
                : proj.statusGroup === 'In development'
                ? '#38bdf8'
                : '#fbbf24';
            const isSelected = activeHolo.id === proj.id;
            return (
              <div
                key={proj.id}
                style={{
                  padding: 18,
                  borderRadius: 14,
                  background: isSelected ? 'rgba(168, 85, 247, 0.12)' : 'rgba(11, 18, 34, 0.92)',
                  border: `1px solid ${isSelected ? '#c084fc' : `${statusColor}44`}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <span className="sp-font-mono" style={{ fontSize: 10.5, color: '#c084fc' }}>{proj.category}</span>
                  <span className="sp-badge" style={{ color: statusColor }}>{proj.statusGroup}</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 700 }}>{proj.name}</h3>
                <div className="sp-font-mono" style={{ fontSize: 11, color: statusColor }}>{proj.status}</div>
                <p style={{ fontSize: 13.3, color: '#9ab0c9', lineHeight: 1.55 }}>{proj.description}</p>
                <ul style={{ paddingLeft: 16, fontSize: 12.5, color: '#cbd5e1', display: 'grid', gap: 4 }}>
                  {proj.features.map((f, idx) => <li key={idx}>{f}</li>)}
                </ul>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 'auto', paddingTop: 6 }}>
                  {proj.tech.map((t) => <span key={t} className="sp-badge" style={{ fontSize: 10.5 }}>{t}</span>)}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 6 }}>
                  <button
                    className={`sp-btn ${isSelected ? 'sp-btn-primary' : ''}`}
                    onClick={() => {
                      setSelectedHologramId(proj.id);
                      setEmbedLivePreview(false);
                    }}
                  >
                    <Sparkles size={13} /> {isSelected ? 'Active Hologram' : 'Project Hologram'}
                  </button>
                  {proj.githubUrl && (
                    <a href={proj.githubUrl} target="_blank" rel="noopener noreferrer" className="sp-btn">
                      <Github size={13} /> GitHub
                    </a>
                  )}
                  {proj.liveUrl && (
                    <a href={proj.liveUrl} target="_blank" rel="noopener noreferrer" className="sp-btn sp-btn-primary">
                      <ExternalLink size={13} /> Demo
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

  const renderCybersecurityTrainingCenter = () => {
    const activeCatObj = SKILL_MATRIX_DATA.find((s) => s.category === selectedSkillCat) || SKILL_MATRIX_DATA[0];
    const cyberProjects = PROJECTS_DATA.filter(
      (p) => p.category.toLowerCase().includes('cyber') || ['phishguahrd', 'cybershield', 'logsentinel', 'sentinel-swarm-ai', 'scamshield'].includes(p.id)
    );
    const internExp = EXPERIENCE_DATA.find((e) => e.id === 'internsport');

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Cyber Ops Center Switcher */}
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center', padding: '12px 14px', borderRadius: 12, background: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className={`sp-btn ${cyberTab === 'ops' ? 'sp-btn-primary' : ''}`} onClick={() => setCyberTab('ops')}>
              <Shield size={14} /> Cyber Operations &amp; Security Projects ({cyberProjects.length})
            </button>
            <button className={`sp-btn ${cyberTab === 'skills' ? 'sp-btn-primary' : ''}`} onClick={() => setCyberTab('skills')}>
              <Activity size={14} /> 10-Domain Skill Matrix
            </button>
          </div>
          <span className="sp-badge" style={{ color: '#00f5d4' }}>SOC &amp; Defensive Engineering</span>
        </div>

        {cyberTab === 'ops' ? (
          <div style={{ display: 'grid', gap: 14 }}>
            {internExp && (
              <div style={{ padding: 16, borderRadius: 12, background: 'rgba(11, 18, 34, 0.92)', border: '1px solid rgba(0, 245, 212, 0.35)', borderLeft: '4px solid #00f5d4' }}>
                <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>VERIFIED INDUSTRY EXPERIENCE</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                  <strong style={{ fontSize: 16 }}>{internExp.position} — {internExp.organization}</strong>
                  <span className="sp-badge">{internExp.duration}</span>
                </div>
                <ul style={{ paddingLeft: 18, marginTop: 8, fontSize: 13, color: '#cbd5e1', display: 'grid', gap: 4 }}>
                  {internExp.responsibilities.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
              {cyberProjects.map((proj) => {
                const statusColor = proj.statusGroup === 'Completed and deployed' ? '#00f5d4' : '#38bdf8';
                return (
                  <div key={proj.id} style={{ padding: 16, borderRadius: 12, background: 'rgba(10, 17, 32, 0.92)', border: `1px solid ${statusColor}44`, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                      <span className="sp-font-mono" style={{ fontSize: 10.5, color: '#38bdf8' }}>{proj.category}</span>
                      <span className="sp-badge" style={{ color: statusColor }}>{proj.statusGroup}</span>
                    </div>
                    <h3 style={{ fontSize: 16.5, fontWeight: 700 }}>{proj.name}</h3>
                    <p style={{ fontSize: 13, color: '#9ab0c9', lineHeight: 1.55 }}>{proj.description}</p>
                    <ul style={{ paddingLeft: 16, fontSize: 12.2, color: '#cbd5e1', display: 'grid', gap: 3 }}>
                      {proj.features.map((f, idx) => <li key={idx}>{f}</li>)}
                    </ul>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 'auto', paddingTop: 6 }}>
                      {proj.tech.map((t) => <span key={t} className="sp-badge" style={{ fontSize: 10 }}>{t}</span>)}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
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
        ) : (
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
                      padding: '11px 14px',
                      borderRadius: 10,
                      cursor: 'pointer',
                      border: active ? '1px solid #38bdf8' : '1px solid var(--border-soft)',
                      background: active ? 'rgba(56, 189, 248, 0.14)' : 'rgba(10, 17, 32, 0.85)',
                      color: '#eef6ff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontWeight: 600, fontSize: 13.5 }}>{cat.category}</span>
                    <span className="sp-font-mono" style={{ fontSize: 12, color: cat.proficiency ? '#38bdf8' : '#fbbf24' }}>
                      {cat.proficiency ? `${cat.proficiency}%` : 'Pending'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div style={{ padding: 20, borderRadius: 14, background: 'rgba(10, 17, 32, 0.92)', border: '1px solid rgba(56, 189, 248, 0.35)', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <div className="sp-font-mono" style={{ fontSize: 11, color: '#38bdf8' }}>CYBERSECURITY &amp; TECHNICAL SKILL MATRIX</div>
                <h3 style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>{activeCatObj.category}</h3>
                <div style={{ fontSize: 12.5, color: '#9ab0c9', marginTop: 4 }}>{activeCatObj.evidenceLevel}</div>
              </div>
              <div style={{ display: 'grid', gap: 12 }}>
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
                        <div style={{ width: `${sk.level}%`, height: '100%', background: 'linear-gradient(90deg, #00f5d4, #38bdf8)' }} />
                      </div>
                    )}
                    <div style={{ fontSize: 12.5, color: '#9ab0c9' }}><strong>Verified Evidence:</strong> {sk.evidence}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderRecruitmentHQ = () => (
    <div style={{ display: 'grid', gap: 18 }}>
      <OnlineResumePanel onResumeAction={onResumeInspected} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 16 }}>
        <div style={{ padding: 18, borderRadius: 12, background: 'rgba(11, 18, 34, 0.92)', border: '1px solid var(--border-soft)' }}>
          <div className="sp-font-mono" style={{ fontSize: 11, color: '#f43f5e' }}>RECRUITMENT HEADQUARTERS</div>
          <h3 style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>{BRANDING.playerName}</h3>
          <p style={{ fontSize: 13.5, color: '#9ab0c9', marginTop: 6 }}>{BRANDING.subtitle}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
            <a
              href={BRANDING.resumeUrl || '/assets/resume/Prasad_Thorat_Resume.pdf'}
              download="Prasad_Sudhir_Thorat_Resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="sp-btn"
              onClick={() => onResumeInspected?.()}
            >
              <Download size={14} /> {BRANDING.resumeUrl ? 'Uploaded Resume PDF' : 'Static Archive PDF'}
            </a>
            <button className="sp-btn sp-btn-primary" onClick={onEnterRecruiterMode}>
              <UserCheck size={14} /> Recruiter Summary Mode
            </button>
          </div>
        </div>

        <div style={{ padding: 18, borderRadius: 12, background: 'rgba(11, 18, 34, 0.92)', border: '1px solid var(--border-soft)', display: 'grid', gap: 9 }}>
          <a href={BRANDING.linkedin} target="_blank" rel="noopener noreferrer" className="sp-btn" style={{ justifyContent: 'flex-start' }}>
            <Linkedin size={15} color="#38bdf8" /> LinkedIn Profile
          </a>
          <a href={BRANDING.github} target="_blank" rel="noopener noreferrer" className="sp-btn" style={{ justifyContent: 'flex-start' }}>
            <Github size={15} color="#00f5d4" /> GitHub (prasadthorat25uid-arch)
          </a>
          <a href={`mailto:${BRANDING.email}`} className="sp-btn" style={{ justifyContent: 'flex-start', wordBreak: 'break-all' }}>
            <Mail size={15} color="#fbbf24" /> Work: {BRANDING.email}
          </a>
          <a href={`mailto:${BRANDING.personalEmail}`} className="sp-btn" style={{ justifyContent: 'flex-start', wordBreak: 'break-all' }}>
            <Mail size={15} color="#00f5d4" /> Personal: {BRANDING.personalEmail}
          </a>
          <a href={BRANDING.calendly} target="_blank" rel="noopener noreferrer" className="sp-btn sp-btn-amber" style={{ justifyContent: 'flex-start' }}>
            <Calendar size={15} /> Book 10-Min Calendly Call
          </a>
        </div>
      </div>

      <div style={{ padding: 16, borderRadius: 12, background: 'rgba(10, 17, 32, 0.92)', border: '1px solid rgba(245, 158, 11, 0.35)' }}>
        <div className="sp-font-mono" style={{ fontSize: 11, color: '#fbbf24', marginBottom: 6 }}>
          LINKEDIN CROSS-CHECK AUDIT ({LINKEDIN_VERIFICATION_REPORT.linkedinAccessStatus})
        </div>
        <div style={{ display: 'grid', gap: 6, fontSize: 12.5, color: '#9ab0c9' }}>
          {LINKEDIN_VERIFICATION_REPORT.items.map((it) => (
            <div key={it.item}>
              <strong style={{ color: it.status === 'pending-export' ? '#fbbf24' : '#00f5d4' }}>{it.item}:</strong> {it.source}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const iconMap = {
    'command-center': <Briefcase size={20} />,
    'cybersecurity-center': <Layers size={20} />,
    'project-dev-center': <Cpu size={20} />,
    'research-lab': <BookOpen size={20} />,
    'certification-hall': <Award size={20} />,
    'recruitment-hq': <FileCheck2 size={20} />,
    'education-campus': <GraduationCap size={20} />,
    'achievement-museum': <Trophy size={20} />,
  };

  return (
    <div className="sp-modal-overlay" onClick={onClose}>
      <div className="sp-modal-box sp-glass" onClick={(e) => e.stopPropagation()}>
        <div className="sp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: `${district.color}22`, border: `1px solid ${district.color}88`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: district.color }}>
              {iconMap[district.id] || <Terminal size={20} />}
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
          {district.id === 'command-center' && renderCommandCenter()}
          {district.id === 'cybersecurity-center' && renderCybersecurityTrainingCenter()}
          {district.id === 'project-dev-center' && renderProjectDevelopmentCenter()}
          {district.id === 'research-lab' && renderResearchLab()}
          {district.id === 'certification-hall' && renderCertificationHall()}
          {district.id === 'recruitment-hq' && renderRecruitmentHQ()}
          {district.id === 'education-campus' && renderEducationCampus()}
          {district.id === 'achievement-museum' && renderAchievementMuseum()}
        </div>
      </div>
    </div>
  );
}
