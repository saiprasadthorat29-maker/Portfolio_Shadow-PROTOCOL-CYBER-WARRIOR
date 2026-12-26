import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';

function safeDate(isoOrStr) {
  if (!isoOrStr) return new Date().toISOString().slice(0, 10);
  try {
    return new Date(isoOrStr).toISOString().slice(0, 10);
  } catch {
    return String(isoOrStr).slice(0, 10);
  }
}

function sectionHeader(title) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 220, after: 80 },
    border: {
      bottom: { color: '94A3B8', space: 3, style: BorderStyle.SINGLE, size: 6 },
    },
    children: [
      new TextRun({
        text: String(title || '').toUpperCase(),
        bold: true,
        size: 21,
        font: 'Calibri',
        color: '0F172A',
      }),
    ],
  });
}

function bodyParagraph(text, opts = {}) {
  if (!text) return null;
  return new Paragraph({
    spacing: { before: opts.before ?? 30, after: opts.after ?? 60 },
    indent: opts.indent ? { left: opts.indent } : undefined,
    children: [
      new TextRun({
        text: String(text),
        bold: Boolean(opts.bold),
        italics: Boolean(opts.italics),
        size: opts.size ?? 19,
        font: 'Calibri',
        color: opts.color || '1E293B',
      }),
    ],
  });
}

export function buildDocxStructuredData(profile, versionMeta = null) {
  const branding = profile?.branding || {};
  const education = profile?.education || {};
  const experience = profile?.experience || [];
  const skills = profile?.skills || [];
  const projects = (profile?.projects || []).filter((p) => p.statusGroup !== 'Planned concepts');
  const research = profile?.research || [];
  const certificates = profile?.certificates || [];
  const achievements = profile?.achievements || [];
  const verLabel = versionMeta?.version || `v${profile?.resumeVersionNumber || 1}.0`;
  const updatedStr = safeDate(versionMeta?.timestamp || profile?.updatedAt);

  return {
    branding,
    education,
    experience,
    skills,
    projects: projects.slice(0, 8),
    research,
    certificates: certificates.slice(0, 18),
    totalCertsCount: certificates.length,
    achievements: achievements.slice(0, 8),
    verLabel,
    updatedStr,
  };
}

export async function buildAtsResumeDocxBlob(profile, versionMeta = null) {
  const data = buildDocxStructuredData(profile, versionMeta);
  const {
    branding,
    education,
    experience,
    skills,
    projects,
    research,
    certificates,
    totalCertsCount,
    achievements,
    verLabel,
    updatedStr,
  } = data;

  const children = [];

  // Name & Headline
  children.push(
    new Paragraph({
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: String(branding.playerName || 'Prasad Sudhir Thorat'),
          bold: true,
          size: 36,
          font: 'Calibri',
          color: '0F172A',
        }),
      ],
    })
  );

  if (branding.subtitle) {
    children.push(
      bodyParagraph(branding.subtitle, {
        bold: true,
        size: 20,
        color: '0369A1',
        after: 50,
      })
    );
  }

  const contactsLine = [branding.email, branding.personalEmail, branding.university || education.location]
    .filter(Boolean)
    .join('  |  ');
  if (contactsLine) {
    children.push(bodyParagraph(contactsLine, { size: 17, color: '475569', after: 30 }));
  }

  const linkRuns = [];
  const addLinkRun = (label, url) => {
    if (!url) return;
    if (linkRuns.length > 0) {
      linkRuns.push(new TextRun({ text: '  |  ', size: 17, font: 'Calibri', color: '475569' }));
    }
    linkRuns.push(
      new ExternalHyperlink({
        link: url,
        children: [
          new TextRun({
            text: `${label}: ${url}`,
            style: 'Hyperlink',
            size: 17,
            font: 'Calibri',
            color: '0369A1',
          }),
        ],
      })
    );
  };
  addLinkRun('LinkedIn', branding.linkedin);
  addLinkRun('GitHub', branding.github);
  addLinkRun('Calendly', branding.calendly);
  if (linkRuns.length > 0) {
    children.push(new Paragraph({ spacing: { after: 100 }, children: linkRuns }));
  }

  // Professional Summary
  if (profile?.about) {
    children.push(sectionHeader('Professional Summary'));
    children.push(bodyParagraph(profile.about, { size: 19 }));
  }

  // Education
  children.push(sectionHeader('Education'));
  children.push(
    bodyParagraph(
      `${education.program || 'Integrated B.Tech CSE'} — ${education.institution || 'Sanjivani University'}`,
      { bold: true, size: 19, color: '0F172A', after: 20 }
    )
  );
  const eduSub = `${education.currentStatus || 'In Progress'}  |  ${education.curriculum || ''}`.trim();
  if (eduSub) children.push(bodyParagraph(eduSub, { italics: true, size: 18, color: '475569', after: 30 }));
  if (education.coursework?.length) {
    children.push(
      bodyParagraph(`Relevant Coursework: ${education.coursework.join(', ')}`, { size: 18, after: 60 })
    );
  }

  // Experience & Leadership
  if (experience.length) {
    children.push(sectionHeader('Experience & Leadership'));
    experience.forEach((exp) => {
      children.push(
        bodyParagraph(`${exp.position} — ${exp.organization} (${exp.duration})`, {
          bold: true,
          size: 19,
          color: '0F172A',
          after: 20,
        })
      );
      (exp.responsibilities || []).slice(0, 3).forEach((r) => {
        children.push(bodyParagraph(`• ${r}`, { size: 18, indent: 220, after: 30 }));
      });
    });
  }

  // Technical Skills
  if (skills.length) {
    children.push(sectionHeader('Technical Skills'));
    skills.forEach((domain) => {
      const names = (domain.skills || []).map((s) => s.name).filter(Boolean);
      if (names.length) {
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({ text: `${domain.category}: `, bold: true, size: 18, font: 'Calibri', color: '0F172A' }),
              new TextRun({ text: names.join(', '), size: 18, font: 'Calibri', color: '1E293B' }),
            ],
          })
        );
      }
    });
  }

  // Projects
  if (projects.length) {
    children.push(sectionHeader('Engineering & Cybersecurity Projects'));
    projects.forEach((proj) => {
      children.push(
        bodyParagraph(`${proj.name} [${proj.statusGroup}] — ${(proj.tech || []).join(', ')}`, {
          bold: true,
          size: 19,
          color: '0F172A',
          after: 20,
        })
      );
      if (proj.description) {
        children.push(bodyParagraph(proj.description, { size: 18, indent: 180, after: 20 }));
      }
      const links = [proj.githubUrl, proj.liveUrl].filter(Boolean).join('  |  ');
      if (links) {
        children.push(bodyParagraph(links, { italics: true, size: 17, color: '0369A1', indent: 180, after: 40 }));
      }
    });
  }

  // Research & Publications
  if (research.length) {
    children.push(sectionHeader('Research & Publications'));
    research.forEach((paper) => {
      children.push(bodyParagraph(paper.title, { bold: true, size: 18.5, color: '0F172A', after: 20 }));
      children.push(
        bodyParagraph(`${paper.venue} — Status: ${paper.publicationStatus}`, {
          italics: true,
          size: 17.5,
          color: '475569',
          indent: 180,
          after: 40,
        })
      );
    });
  }

  // Verified Certifications
  if (certificates.length) {
    children.push(sectionHeader(`Verified Certifications (${totalCertsCount} Indexed)`));
    certificates.forEach((cert) => {
      const credPart = cert.credentialId ? ` (ID: ${cert.credentialId})` : '';
      children.push(
        bodyParagraph(
          `• ${cert.title} — ${cert.issuer} (${cert.issueDate || 'Verified'})${credPart}`,
          { size: 18, indent: 160, after: 25 }
        )
      );
    });
    if (totalCertsCount > certificates.length) {
      children.push(
        bodyParagraph(
          `+ ${totalCertsCount - certificates.length} additional verified credentials indexed in SHADOW PROTOCOL.`,
          { italics: true, size: 17.5, color: '475569', indent: 160, after: 40 }
        )
      );
    }
  }

  // Achievements
  if (achievements.length) {
    children.push(sectionHeader('Achievements & Recognitions'));
    achievements.forEach((ach) => {
      children.push(
        bodyParagraph(`• [${ach.date}] ${ach.title} — ${ach.org}`, { size: 18, indent: 160, after: 30 })
      );
    });
  }

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 200 },
      children: [
        new TextRun({
          text: `SHADOW PROTOCOL ATS Resume (${verLabel}) • Published ${updatedStr} • Admin Export (.docx)`,
          size: 16,
          italics: true,
          font: 'Calibri',
          color: '64748B',
        }),
      ],
    })
  );

  const doc = new Document({
    creator: String(branding.playerName || 'Prasad Sudhir Thorat'),
    title: `${branding.playerName || 'Prasad Sudhir Thorat'} — ATS Resume (${verLabel})`,
    description: 'ATS-friendly Word resume generated via SHADOW PROTOCOL Admin Panel',
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, bottom: 720, left: 780, right: 780 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

export async function downloadGeneratedResumeDocx(profile, versionMeta = null) {
  const blob = await buildAtsResumeDocxBlob(profile, versionMeta);
  const verSlug = String(versionMeta?.version || `v${profile?.resumeVersionNumber || 1}.0`).replace(
    /[^a-zA-Z0-9._-]/g,
    ''
  );
  const filename = `Prasad_Sudhir_Thorat_Resume_${verSlug}.docx`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return { filename, size: blob.size };
}
