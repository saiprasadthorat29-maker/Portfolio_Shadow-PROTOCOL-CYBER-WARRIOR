import { jsPDF } from 'jspdf';

function safeDate(isoOrStr) {
  if (!isoOrStr) return new Date().toISOString().slice(0, 10);
  try {
    return new Date(isoOrStr).toISOString().slice(0, 10);
  } catch {
    return String(isoOrStr).slice(0, 10);
  }
}

export function buildAtsResumePdfDoc(profile, versionMeta = null) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const maxW = pageW - margin * 2;
  let y = 15;

  const branding = profile.branding || {};
  const education = profile.education || {};
  const experience = profile.experience || [];
  const skills = profile.skills || [];
  const projects = profile.projects || [];
  const research = profile.research || [];
  const certificates = profile.certificates || [];
  const achievements = profile.achievements || [];
  const updatedStr = safeDate(versionMeta?.timestamp || profile.updatedAt);
  const verLabel = versionMeta?.version || `v${profile.resumeVersionNumber || 1}.0`;

  const ensureSpace = (needed = 12) => {
    if (y + needed > pageH - 14) {
      doc.addPage();
      y = 15;
    }
  };

  const addSectionTitle = (title) => {
    ensureSpace(12);
    y += 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title.toUpperCase(), margin, y);
    y += 1.8;
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.35);
    doc.line(margin, y, pageW - margin, y);
    y += 4.2;
  };

  const addWrappedText = (text, fontSize = 9.2, style = 'normal', color = [30, 41, 59], indent = 0) => {
    if (!text) return;
    doc.setFont('helvetica', style);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text), maxW - indent);
    for (const line of lines) {
      ensureSpace(5);
      doc.text(line, margin + indent, y);
      y += fontSize * 0.43;
    }
  };

  // Header (ATS Clean Single Column)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(String(branding.playerName || 'Prasad Sudhir Thorat'), margin, y);
  y += 5.8;

  addWrappedText(
    branding.subtitle || 'Integrated B.Tech CSE • Cybersecurity • Applied AI • Software Engineering',
    10,
    'bold',
    [3, 105, 161]
  );
  y += 0.5;

  const contacts = [
    branding.email,
    branding.personalEmail,
    branding.university || education.location,
  ]
    .filter(Boolean)
    .join('  |  ');
  addWrappedText(contacts, 8.6, 'normal', [71, 85, 105]);

  const linksLine = [
    branding.linkedin ? `LinkedIn: ${branding.linkedin}` : null,
    branding.github ? `GitHub: ${branding.github}` : null,
    branding.calendly ? `Schedule: ${branding.calendly}` : null,
  ]
    .filter(Boolean)
    .join('  |  ');
  addWrappedText(linksLine, 8.2, 'normal', [71, 85, 105]);
  y += 2;

  // Summary / About
  if (profile.about) {
    addSectionTitle('Professional Summary');
    addWrappedText(profile.about, 9.2, 'normal', [30, 41, 59]);
    y += 1.5;
  }

  // Education
  addSectionTitle('Education');
  addWrappedText(
    `${education.program || 'Integrated B.Tech CSE'} — ${education.institution || 'Sanjivani University'}`,
    9.6,
    'bold',
    [15, 23, 42]
  );
  addWrappedText(
    `${education.currentStatus || 'In Progress'}  |  ${education.curriculum || ''}`,
    8.7,
    'italic',
    [71, 85, 105]
  );
  if (education.coursework?.length) {
    addWrappedText(`Relevant Coursework: ${education.coursework.join(', ')}`, 8.8, 'normal', [30, 41, 59]);
  }
  y += 1.5;

  // Experience & Leadership
  if (experience.length) {
    addSectionTitle('Experience & Leadership');
    experience.forEach((exp) => {
      ensureSpace(14);
      addWrappedText(
        `${exp.position} — ${exp.organization} (${exp.duration})`,
        9.4,
        'bold',
        [15, 23, 42]
      );
      (exp.responsibilities || []).slice(0, 3).forEach((resp) => {
        addWrappedText(`• ${resp}`, 8.8, 'normal', [30, 41, 59], 3);
      });
      y += 1.2;
    });
  }

  // Technical Skills
  if (skills.length) {
    addSectionTitle('Technical Skills');
    skills.forEach((domain) => {
      const names = (domain.skills || []).map((s) => s.name).filter(Boolean);
      if (names.length) {
        addWrappedText(`${domain.category}: ${names.join(', ')}`, 8.8, 'normal', [30, 41, 59]);
      }
    });
    y += 1.5;
  }

  // Projects (Completed & Active)
  const resumeProjects = projects.filter((p) => p.statusGroup !== 'Planned concepts');
  if (resumeProjects.length) {
    addSectionTitle('Engineering & Cybersecurity Projects');
    resumeProjects.slice(0, 8).forEach((proj) => {
      ensureSpace(12);
      const links = [proj.githubUrl, proj.liveUrl].filter(Boolean).join('  |  ');
      addWrappedText(
        `${proj.name} [${proj.statusGroup}] — ${(proj.tech || []).join(', ')}`,
        9.2,
        'bold',
        [15, 23, 42]
      );
      addWrappedText(proj.description, 8.7, 'normal', [30, 41, 59], 2);
      if (links) {
        addWrappedText(links, 8.0, 'italic', [3, 105, 161], 2);
      }
      y += 1;
    });
  }

  // Research
  if (research.length) {
    addSectionTitle('Research & Publications');
    research.forEach((paper) => {
      ensureSpace(12);
      addWrappedText(`${paper.title}`, 9.1, 'bold', [15, 23, 42]);
      addWrappedText(
        `${paper.venue} — Status: ${paper.publicationStatus}`,
        8.5,
        'italic',
        [71, 85, 105],
        2
      );
      y += 1;
    });
  }

  // Verified Certifications
  if (certificates.length) {
    addSectionTitle(`Verified Certifications (${certificates.length} Indexed)`);
    certificates.slice(0, 18).forEach((cert) => {
      ensureSpace(6);
      const credPart = cert.credentialId ? ` (ID: ${cert.credentialId})` : '';
      addWrappedText(
        `• ${cert.title} — ${cert.issuer} (${cert.issueDate || 'Verified'})${credPart}`,
        8.6,
        'normal',
        [30, 41, 59],
        2
      );
    });
    if (certificates.length > 18) {
      addWrappedText(
        `+ ${certificates.length - 18} additional verified credentials available in SHADOW PROTOCOL Certification Hall.`,
        8.4,
        'italic',
        [71, 85, 105],
        2
      );
    }
    y += 1.5;
  }

  // Achievements
  if (achievements.length) {
    addSectionTitle('Achievements & Recognitions');
    achievements.slice(0, 8).forEach((ach) => {
      ensureSpace(7);
      addWrappedText(`• [${ach.date}] ${ach.title} — ${ach.org}`, 8.7, 'normal', [30, 41, 59], 2);
    });
  }

  // Running ATS Footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `SHADOW PROTOCOL Dynamic ATS Resume (${verLabel})  •  Updated ${updatedStr}  •  Page ${p} of ${totalPages}`,
      margin,
      pageH - 7
    );
  }

  return doc;
}

export function downloadGeneratedResumePdf(profile, versionMeta = null) {
  const doc = buildAtsResumePdfDoc(profile, versionMeta);
  const verSlug = (versionMeta?.version || `v${profile.resumeVersionNumber || 1}`).replace(/[^a-zA-Z0-9._-]/g, '');
  doc.save(`Prasad_Sudhir_Thorat_Resume_${verSlug}.pdf`);
}

export function createResumeBlobUrl(profile, versionMeta = null) {
  const doc = buildAtsResumePdfDoc(profile, versionMeta);
  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}
