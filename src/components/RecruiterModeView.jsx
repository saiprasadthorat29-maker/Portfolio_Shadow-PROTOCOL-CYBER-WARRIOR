import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  Download,
  ExternalLink,
  Gamepad2,
  Github,
  GraduationCap,
  Linkedin,
  Mail,
  Search,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import {
  CERTIFICATION_CATEGORIES,
  LINKEDIN_VERIFICATION_REPORT,
} from '../data/portfolioData';
import { useProfile } from '../context/ProfileContext';
import { downloadGeneratedResumePdf } from '../utils/resumePdfGenerator';
import OnlineResumePanel from './OnlineResumePanel';
import CertificateThumb from './CertificateThumb';

export default function RecruiterModeView({
  certificates: certificatesProp,
  audit,
  onOpenCert,
  onOpenAdmin,
  onReturnToCity,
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

  const [selectedCat, setSelectedCat] = useState('All');
  const [search, setSearch] = useState('');

  const filteredCerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certificates.filter((c) => {
      const catOk = selectedCat === 'All' || c.category === selectedCat;
      if (!catOk) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.issuer.toLowerCase().includes(q) ||
        (c.skills || []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [certificates, selectedCat, search]);

  return (
    <div className="sp-recruiter-shell">
      {/* Sticky Top Header + Section Navigation */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'rgba(5, 9, 18, 0.94)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(0, 245, 212, 0.2)',
        }}
      >
        <nav
          style={{
            padding: '12px 4vw',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="sp-pulse-dot" />
            <span className="sp-font-display" style={{ fontSize: 13.5, fontWeight: 800, color: '#00f5d4' }}>
              SHADOW PROTOCOL // RECRUITER MODE
            </span>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              className="sp-btn"
              onClick={() => downloadGeneratedResumePdf(profile)}
              title={`Download Dynamic ATS Resume v${profile.resumeVersionNumber || 1}.0`}
            >
              <Download size={14} /> ATS Resume v{profile.resumeVersionNumber || 1}.0
            </button>
            <a href={BRANDING.calendly} target="_blank" rel="noopener noreferrer" className="sp-btn sp-btn-amber">
              <Calendar size={14} /> Schedule Call
            </a>
            {onOpenAdmin && (
              <button className="sp-btn" onClick={onOpenAdmin}>
                <ShieldCheck size={14} color="#00f5d4" /> Admin Sync
              </button>
            )}
            <button className="sp-btn sp-btn-primary" onClick={onReturnToCity}>
              <Gamepad2 size={15} /> Enter 3D City: SHADOW PROTOCOL
            </button>
          </div>
        </nav>

        {/* Conventional Section Navigation Bar */}
        <div
          style={{
            padding: '8px 4vw',
            borderTop: '1px solid rgba(148,163,184,0.12)',
            background: 'rgba(7, 13, 25, 0.78)',
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          {[
            { id: '#rec-overview', label: 'Overview & Contact' },
            { id: '#rec-resume', label: `ATS Resume v${profile.resumeVersionNumber || 1}.0` },
            { id: '#rec-experience', label: 'Experience & Education' },
            { id: '#rec-research', label: 'Research Intelligence' },
            { id: '#rec-projects', label: 'Project Holograms' },
            { id: '#rec-skills', label: 'Skill Matrix' },
            { id: '#rec-certificates', label: `Certificates (${certificates.length})` },
            { id: '#rec-achievements', label: 'Career Timeline' },
          ].map((item) => (
            <a key={item.id} href={item.id} className="sp-btn" style={{ padding: '4px 9px', fontSize: 10.5 }}>
              {item.label}
            </a>
          ))}
        </div>
      </header>

      <main style={{ maxWidth: 1180, margin: '0 auto', padding: '26px 4vw 72px', display: 'grid', gap: 44, minWidth: 0 }}>
        {/* Hero Profile */}
        <section
          id="rec-overview"
          className="sp-glass"
          style={{
            padding: '22px 20px',
            borderRadius: 18,
            display: 'flex',
            gap: 22,
            alignItems: 'center',
            flexWrap: 'wrap',
            minWidth: 0,
          }}
        >
          <img
            src={BRANDING.avatarUrl}
            alt={BRANDING.playerName}
            style={{ width: 120, height: 120, borderRadius: 16, objectFit: 'cover', border: '2px solid #00f5d4' }}
          />
          <div style={{ flex: 1, minWidth: 'min(100%, 240px)' }}>
            <div className="sp-font-mono" style={{ fontSize: 12, color: '#00f5d4' }}>
              {BRANDING.cityName} • {BRANDING.playerCallsign}
            </div>
            <h1 className="sp-font-display" style={{ fontSize: 'clamp(24px, 3.5vw, 38px)', fontWeight: 900, marginTop: 4 }}>
              {BRANDING.playerName}
            </h1>
            <p style={{ fontSize: 15.5, color: '#38bdf8', marginTop: 4, fontWeight: 600 }}>{BRANDING.subtitle}</p>
            <p style={{ fontSize: 14, color: '#9ab0c9', marginTop: 8, maxWidth: '68ch' }}>
              {profile.about}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
              <a href={BRANDING.linkedin} target="_blank" rel="noopener noreferrer" className="sp-btn">
                <Linkedin size={14} /> LinkedIn
              </a>
              <a href={BRANDING.github} target="_blank" rel="noopener noreferrer" className="sp-btn">
                <Github size={14} /> GitHub
              </a>
              <a href={`mailto:${BRANDING.email}`} className="sp-btn" style={{ wordBreak: 'break-all' }}>
                <Mail size={14} /> Work: {BRANDING.email}
              </a>
              <a href={`mailto:${BRANDING.personalEmail}`} className="sp-btn" style={{ wordBreak: 'break-all' }}>
                <Mail size={14} /> Personal: {BRANDING.personalEmail}
              </a>
              <a href={BRANDING.calendly} target="_blank" rel="noopener noreferrer" className="sp-btn sp-btn-amber">
                <Calendar size={14} /> Calendly (10 min)
              </a>
            </div>
          </div>
        </section>

        {/* Quick Stats */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: 12 }}>
          {[
            { label: 'Verified Certificates', value: certificates.length, color: '#00f5d4' },
            { label: 'Public GitHub Repos', value: '25', color: '#a855f7' },
            { label: 'Research Manuscripts', value: RESEARCH_DATA.length, color: '#38bdf8' },
            { label: 'Experience & Leadership', value: EXPERIENCE_DATA.length, color: '#f59e0b' },
          ].map((st) => (
            <div key={st.label} className="sp-glass" style={{ padding: '18px 20px', borderRadius: 14 }}>
              <div className="sp-font-display" style={{ fontSize: 28, fontWeight: 900, color: st.color }}>{st.value}</div>
              <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#9ab0c9', marginTop: 4 }}>{st.label}</div>
            </div>
          ))}
        </section>

        {/* Online Professional Resume & Version History */}
        <section id="rec-resume">
          <div className="sp-font-mono" style={{ fontSize: 12, color: '#00f5d4', marginBottom: 14 }}>
            ONLINE PROFESSIONAL RESUME &amp; VERSION HISTORY
          </div>
          <OnlineResumePanel />
        </section>

        {/* Experience & Education */}
        <section id="rec-experience" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 18 }}>
          <div className="sp-glass" style={{ padding: 24, borderRadius: 16 }}>
            <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
              <Briefcase size={14} /> EXPERIENCE & LEADERSHIP
            </div>
            <div style={{ display: 'grid', gap: 16 }}>
              {EXPERIENCE_DATA.map((exp) => (
                <div key={exp.id} style={{ borderLeft: '3px solid #f59e0b', paddingLeft: 14 }}>
                  <div style={{ fontWeight: 700, fontSize: 15.5 }}>{exp.position}</div>
                  <div style={{ color: '#00f5d4', fontSize: 13.5 }}>{exp.organization}</div>
                  <div className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9', margin: '3px 0 6px' }}>{exp.duration}</div>
                  <ul style={{ paddingLeft: 16, fontSize: 13, color: '#cbd5e1', display: 'grid', gap: 4 }}>
                    {exp.responsibilities.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="sp-glass" style={{ padding: 24, borderRadius: 16 }}>
            <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#10b981', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
              <GraduationCap size={14} /> EDUCATION CAMPUS
            </div>
            <h3 style={{ fontSize: 17, fontWeight: 700 }}>{EDUCATION_DATA.program}</h3>
            <div style={{ color: '#10b981', fontSize: 14, marginTop: 2 }}>{EDUCATION_DATA.institution}</div>
            <div style={{ color: '#9ab0c9', fontSize: 12.5, marginTop: 4 }}>{EDUCATION_DATA.curriculum}</div>
            <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
              {EDUCATION_DATA.timeline.map((t, i) => (
                <div key={i} style={{ borderLeft: '2px solid #10b981', paddingLeft: 10 }}>
                  <div className="sp-font-mono" style={{ fontSize: 11, color: '#38bdf8' }}>{t.period}</div>
                  <div style={{ fontSize: 13, color: '#cbd5e1' }}>{t.milestone}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Research */}
        <section id="rec-research">
          <div className="sp-font-mono" style={{ fontSize: 12, color: '#38bdf8', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            <BookOpen size={15} /> RESEARCH CENTER — PUBLICATIONS & MANUSCRIPTS
          </div>
          <div style={{ display: 'grid', gap: 16 }}>
            {RESEARCH_DATA.map((p) => (
              <div key={p.id} className="sp-glass" style={{ padding: 20, borderRadius: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <span className="sp-badge" style={{ color: '#38bdf8' }}>{p.venue}</span>
                  <span className="sp-badge" style={{ color: p.pdfUrl ? '#00f5d4' : '#fbbf24' }}>{p.publicationStatus}</span>
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 700, marginTop: 10 }}>{p.title}</h3>
                <p style={{ fontSize: 13.5, color: '#9ab0c9', marginTop: 8 }}>{p.abstract}</p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12, alignItems: 'center' }}>
                  {p.pdfUrl && (
                    <a href={p.pdfUrl} target="_blank" rel="noopener noreferrer" className="sp-btn sp-btn-primary">
                      <Download size={13} /> Open PDF
                    </a>
                  )}
                  {p.evidenceImageUrl && (
                    <a href={p.evidenceImageUrl} target="_blank" rel="noopener noreferrer" className="sp-btn">
                      <ExternalLink size={13} /> View Manuscript Photo Evidence
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Projects */}
        <section id="rec-projects">
          <div className="sp-font-mono" style={{ fontSize: 12, color: '#a855f7', marginBottom: 14 }}>
            PROJECT LABORATORY
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 270px), 1fr))', gap: 14 }}>
            {PROJECTS_DATA.map((proj) => (
              <div key={proj.id} className="sp-glass" style={{ padding: 18, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span className="sp-font-mono" style={{ fontSize: 11, color: '#c084fc' }}>{proj.category}</span>
                  <span className="sp-badge">{proj.statusGroup}</span>
                </div>
                <h3 style={{ fontSize: 16.5, fontWeight: 700 }}>{proj.name}</h3>
                <p style={{ fontSize: 13, color: '#9ab0c9' }}>{proj.description}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 'auto' }}>
                  {proj.tech.map((t) => <span key={t} className="sp-badge" style={{ fontSize: 10.5 }}>{t}</span>)}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {proj.githubUrl && (
                    <a href={proj.githubUrl} target="_blank" rel="noopener noreferrer" className="sp-btn">
                      <Github size={13} /> Repo
                    </a>
                  )}
                  {proj.liveUrl && (
                    <a href={proj.liveUrl} target="_blank" rel="noopener noreferrer" className="sp-btn sp-btn-primary">
                      <ExternalLink size={13} /> Live Demo
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Skill Matrix */}
        <section id="rec-skills">
          <div className="sp-font-mono" style={{ fontSize: 12, color: '#22d3ee', marginBottom: 14 }}>
            SKILL MATRIX (10 EVIDENCE-BACKED DOMAINS)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: 12 }}>
            {SKILL_MATRIX_DATA.map((s) => (
              <div key={s.category} className="sp-glass" style={{ padding: 16, borderRadius: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 14.5 }}>{s.category}</strong>
                  <span className="sp-font-mono" style={{ fontSize: 12, color: s.proficiency ? '#00f5d4' : '#fbbf24' }}>
                    {s.proficiency ? `${s.proficiency}%` : 'Pending'}
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: '#9ab0c9', marginTop: 6 }}>{s.evidenceLevel}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Verified Certificate Vault */}
        <section id="rec-certificates">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 14 }}>
            <div className="sp-font-mono" style={{ fontSize: 12, color: '#00f5d4', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Award size={15} /> VERIFIED CERTIFICATE VAULT ({filteredCerts.length} SHOWN / {certificates.length} INDEXED)
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: '#5b718a' }} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search certificates..."
                  style={{
                    padding: '8px 12px 8px 32px',
                    borderRadius: 8,
                    background: '#050b16',
                    border: '1px solid var(--border)',
                    color: '#eef6ff',
                    fontSize: 12.5,
                  }}
                />
              </div>
              <select
                value={selectedCat}
                onChange={(e) => setSelectedCat(e.target.value)}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: '#050b16',
                  border: '1px solid var(--border)',
                  color: '#eef6ff',
                  fontSize: 12,
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <option value="All">All 11 Categories</option>
                {CERTIFICATION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: 14 }}>
            {filteredCerts.map((cert) => (
              <div
                key={cert.id}
                onClick={() => onOpenCert(cert)}
                className="sp-glass"
                style={{ borderRadius: 12, overflow: 'hidden', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
              >
                <div style={{ height: 155, width: '100%', background: '#040812' }}>
                  <CertificateThumb cert={cert} />
                </div>
                <div style={{ padding: 13 }}>
                  <div className="sp-font-mono" style={{ fontSize: 10, color: '#00f5d4' }}>{cert.category}</div>
                  <div style={{ fontWeight: 700, fontSize: 14, marginTop: 4 }}>{cert.title}</div>
                  <div style={{ fontSize: 12, color: '#9ab0c9', marginTop: 4 }}>{cert.issuer} • {cert.issueDate}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Achievements & LinkedIn Audit */}
        <section id="rec-achievements" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 18 }}>
          <div className="sp-glass" style={{ padding: 22, borderRadius: 16 }}>
            <div className="sp-font-mono" style={{ fontSize: 12, color: '#fbbf24', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Trophy size={14} /> ACHIEVEMENT TIMELINE
            </div>
            <div style={{ display: 'grid', gap: 10, maxHeight: 360, overflowY: 'auto' }}>
              {ACHIEVEMENT_TIMELINE.map((a, idx) => (
                <div key={idx} style={{ borderLeft: '2px solid #fbbf24', paddingLeft: 10 }}>
                  <div className="sp-font-mono" style={{ fontSize: 10.5, color: '#fbbf24' }}>{a.date}</div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{a.title}</div>
                  <div style={{ fontSize: 12, color: '#9ab0c9' }}>{a.org}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="sp-glass" style={{ padding: 22, borderRadius: 16 }}>
            <div className="sp-font-mono" style={{ fontSize: 12, color: '#00f5d4', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={14} /> DATA INTEGRITY & LINKEDIN AUDIT
            </div>
            <p style={{ fontSize: 12.5, color: '#9ab0c9', marginBottom: 10 }}>
              {LINKEDIN_VERIFICATION_REPORT.linkedinNote}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              <span className="sp-badge">ZIP Scanned: {audit.totalZipFilesScanned}</span>
              <span className="sp-badge">Exact Dupes Removed: {audit.exactDuplicatesSkipped.length}</span>
              <span className="sp-badge">Privacy Held: {audit.privacyOrThirdPartyHeld.length}</span>
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              {LINKEDIN_VERIFICATION_REPORT.items.map((it) => (
                <div key={it.item} style={{ fontSize: 12.5, padding: '8px 10px', borderRadius: 8, background: 'rgba(5,10,20,0.7)', border: '1px solid var(--border-soft)' }}>
                  <strong style={{ color: it.status === 'pending-export' ? '#fbbf24' : '#00f5d4' }}>{it.item}</strong>
                  <div style={{ color: '#9ab0c9', marginTop: 2 }}>{it.source}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
