import JSZip from 'jszip';
import { CERTIFICATION_CATEGORIES } from '../data/portfolioData';

// RFC-4180 CSV parser handling quoted commas and escaped quotes
export function parseCsvRecords(csvText) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  const text = String(csvText || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++;
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    return obj;
  });
}

function inferCertCategory(title = '', issuer = '') {
  const hay = `${title} ${issuer}`.toLowerCase();
  if (/cyber|security|phish|forensic|ethical|hack|ids|intrusion|network defense/.test(hay)) {
    return 'Cybersecurity and Ethical Hacking';
  }
  if (/ai|genai|generative|llm|claude|vertex|machine learning|neural|chatgpt/.test(hay)) {
    return 'Artificial Intelligence and Generative AI';
  }
  if (/cloud|aws|azure|gcp|devops|docker|kubernetes|linux/.test(hay)) {
    return 'Cloud Computing and DevOps';
  }
  if (/web|frontend|react|html|css|javascript|next/.test(hay)) {
    return 'Web Development';
  }
  if (/python|c\+\+|java|software|jira|sdlc|uml|programming/.test(hay)) {
    return 'Programming and Software Development';
  }
  if (/network|subnet|ip|tcp|cisco/.test(hay)) {
    return 'Networking';
  }
  if (/esp32|iot|embedded|arduino|sensor|hardware/.test(hay)) {
    return 'Embedded Systems and IoT';
  }
  if (/research|ieee|igi|paper|journal|innovation/.test(hay)) {
    return 'Research and Innovation';
  }
  if (/workshop|bootcamp|session|seminar/.test(hay)) {
    return 'Workshops and Technical Training';
  }
  if (/leader|coordinator|president|excellence|appreciation|management/.test(hay)) {
    return 'Leadership and Professional Development';
  }
  return CERTIFICATION_CATEGORIES[CERTIFICATION_CATEGORIES.length - 1];
}

function buildDiffChangesFromStructured(imported, currentProfile, sourceLabel) {
  const nowIso = new Date().toISOString();
  const changes = [];

  if (imported.headline && imported.headline !== currentProfile.branding?.subtitle) {
    changes.push({
      id: `imp-headline-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      field: 'branding.subtitle',
      label: 'Professional Headline',
      source: sourceLabel,
      oldValue: currentProfile.branding?.subtitle || '',
      newValue: imported.headline,
      detectedAt: nowIso,
      status: 'pending',
    });
  }

  if (imported.about && imported.about !== currentProfile.about) {
    changes.push({
      id: `imp-about-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      field: 'about',
      label: 'About / Summary Section',
      source: sourceLabel,
      oldValue: currentProfile.about || '',
      newValue: imported.about,
      detectedAt: nowIso,
      status: 'pending',
    });
  }

  if (Array.isArray(imported.certifications)) {
    const existingKeys = new Set(
      (currentProfile.certificates || []).map((c) => `${c.title.toLowerCase()}::${(c.issuer || '').toLowerCase()}`)
    );
    imported.certifications.forEach((cert, idx) => {
      if (!cert.title) return;
      const key = `${cert.title.toLowerCase()}::${(cert.issuer || '').toLowerCase()}`;
      if (!existingKeys.has(key)) {
        changes.push({
          id: `imp-cert-${Date.now()}-${idx}`,
          field: 'certificates.add',
          label: `New Certification: ${cert.title}`,
          source: sourceLabel,
          oldValue: null,
          newValue: {
            id: `li-cert-${Date.now()}-${idx}`,
            title: cert.title,
            issuer: cert.issuer || 'LinkedIn Imported Issuer',
            issueDate: cert.issueDate || 'Verified on Import',
            expiryDate: cert.expiryDate || null,
            credentialId: cert.credentialId || null,
            verificationUrl: cert.verificationUrl || null,
            category: inferCertCategory(cert.title, cert.issuer),
            skills: cert.skills || [],
            fileType: 'metadata',
            fileUrl: cert.verificationUrl || '/assets/resume/Prasad_Thorat_Resume.pdf',
            thumbnailUrl: '/assets/profile-avatar.jpg',
            needsReview: true,
            reviewReason: 'Imported metadata — upload original certificate file in Certificate Manager if available.',
          },
          detectedAt: nowIso,
          status: 'pending',
        });
      }
    });
  }

  if (Array.isArray(imported.experience)) {
    const existingPos = new Set(
      (currentProfile.experience || []).map((e) => `${e.position.toLowerCase()}::${e.organization.toLowerCase()}`)
    );
    imported.experience.forEach((exp, idx) => {
      if (!exp.position || !exp.organization) return;
      const key = `${exp.position.toLowerCase()}::${exp.organization.toLowerCase()}`;
      if (!existingPos.has(key)) {
        changes.push({
          id: `imp-exp-${Date.now()}-${idx}`,
          field: 'experience.add',
          label: `Experience: ${exp.position} at ${exp.organization}`,
          source: sourceLabel,
          oldValue: null,
          newValue: {
            id: `li-exp-${Date.now()}-${idx}`,
            organization: exp.organization,
            position: exp.position,
            duration: exp.duration || 'Imported from LinkedIn',
            type: 'LinkedIn Imported Role',
            verifiedFrom: sourceLabel,
            responsibilities: exp.responsibilities?.length
              ? exp.responsibilities
              : [exp.summary || 'Imported via official LinkedIn export archive.'].filter(Boolean),
          },
          detectedAt: nowIso,
          status: 'pending',
        });
      }
    });
  }

  if (Array.isArray(imported.skills) && imported.skills.length) {
    const existingNames = new Set(
      (currentProfile.skills || []).flatMap((cat) => (cat.skills || []).map((s) => s.name.toLowerCase()))
    );
    const novel = imported.skills.filter((s) => s && !existingNames.has(String(s).toLowerCase()));
    if (novel.length) {
      changes.push({
        id: `imp-skills-${Date.now()}`,
        field: 'skills.add',
        label: `Imported Skills (${novel.length} new)`,
        source: sourceLabel,
        oldValue: null,
        newValue: novel.slice(0, 20),
        detectedAt: nowIso,
        status: 'pending',
      });
    }
  }

  if (Array.isArray(imported.projects)) {
    const existingProj = new Set((currentProfile.projects || []).map((p) => p.name.toLowerCase()));
    imported.projects.forEach((proj, idx) => {
      if (!proj.name || existingProj.has(proj.name.toLowerCase())) return;
      changes.push({
        id: `imp-proj-${Date.now()}-${idx}`,
        field: 'projects.add',
        label: `New Project: ${proj.name}`,
        source: sourceLabel,
        oldValue: null,
        newValue: {
          id: `li-proj-${Date.now()}-${idx}`,
          name: proj.name,
          category: 'Imported Project',
          statusGroup: 'In development',
          status: 'Imported from LinkedIn Export',
          description: proj.description || 'Imported via LinkedIn Data Archive.',
          tech: proj.tech || ['LinkedIn Import'],
          githubUrl: proj.url?.includes('github.com') ? proj.url : null,
          liveUrl: proj.url && !proj.url.includes('github.com') ? proj.url : null,
          features: [proj.description || 'Verified via LinkedIn export archive.'],
        },
        detectedAt: nowIso,
        status: 'pending',
      });
    });
  }

  return changes;
}

export async function parseLinkedInExportFile(file, currentProfile) {
  const lower = (file.name || '').toLowerCase();
  const imported = {
    headline: null,
    about: null,
    certifications: [],
    experience: [],
    education: [],
    skills: [],
    projects: [],
    filesDetected: [],
  };

  if (lower.endsWith('.json')) {
    const text = await file.text();
    const json = JSON.parse(text);
    imported.filesDetected.push(file.name);
    imported.headline = json.headline || json.subtitle || null;
    imported.about = json.about || json.summary || null;
    imported.certifications = json.certifications || [];
    imported.experience = json.experience || json.positions || [];
    imported.skills = Array.isArray(json.skills) ? json.skills.map((s) => (typeof s === 'string' ? s : s.name)) : [];
    imported.projects = json.projects || [];
    return {
      imported,
      changes: buildDiffChangesFromStructured(imported, currentProfile, `LinkedIn JSON Export (${file.name})`),
    };
  }

  if (lower.endsWith('.csv')) {
    const text = await file.text();
    const rows = parseCsvRecords(text);
    imported.filesDetected.push(file.name);
    if (lower.includes('profile')) {
      const p = rows[0] || {};
      imported.headline = p.Headline || null;
      imported.about = p.Summary || null;
    } else if (lower.includes('cert')) {
      imported.certifications = rows.map((r) => ({
        title: r.Name || r.Title,
        issuer: r.Authority || r.Organization,
        issueDate: r['Started On'] || r['Issue Date'] || '',
        expiryDate: r['Finished On'] || null,
        credentialId: r['License Number'] || r['Credential ID'] || null,
        verificationUrl: r.Url || r.URL || null,
      }));
    } else if (lower.includes('position')) {
      imported.experience = rows.map((r) => ({
        organization: r['Company Name'] || r.Company,
        position: r.Title,
        duration: [r['Started On'], r['Finished On'] || 'Present'].filter(Boolean).join(' – '),
        summary: r.Description || '',
      }));
    } else if (lower.includes('skill')) {
      imported.skills = rows.map((r) => r.Name || r.Skill).filter(Boolean);
    } else if (lower.includes('project')) {
      imported.projects = rows.map((r) => ({
        name: r.Title || r.Name,
        description: r.Description || '',
        url: r.Url || null,
      }));
    }
    return {
      imported,
      changes: buildDiffChangesFromStructured(imported, currentProfile, `LinkedIn CSV (${file.name})`),
    };
  }

  if (lower.endsWith('.zip')) {
    const zip = await JSZip.loadAsync(file);
    const entries = Object.keys(zip.files);

    const readEntry = async (pattern) => {
      const match = entries.find((name) => !zip.files[name].dir && pattern.test(name.toLowerCase()));
      if (!match) return null;
      imported.filesDetected.push(match);
      return zip.files[match].async('text');
    };

    const profileCsv = await readEntry(/(^|\/)profile\.csv$/);
    if (profileCsv) {
      const p = parseCsvRecords(profileCsv)[0] || {};
      if (p.Headline) imported.headline = p.Headline;
      if (p.Summary) imported.about = p.Summary;
    }

    const certsCsv = await readEntry(/(^|\/)certifications?\.csv$/);
    if (certsCsv) {
      imported.certifications = parseCsvRecords(certsCsv).map((r) => ({
        title: r.Name || r.Title,
        issuer: r.Authority || r.Organization,
        issueDate: r['Started On'] || r['Issue Date'] || '',
        expiryDate: r['Finished On'] || null,
        credentialId: r['License Number'] || r['Credential ID'] || null,
        verificationUrl: r.Url || r.URL || null,
      }));
    }

    const posCsv = await readEntry(/(^|\/)positions?\.csv$/);
    if (posCsv) {
      imported.experience = parseCsvRecords(posCsv).map((r) => ({
        organization: r['Company Name'] || r.Company,
        position: r.Title,
        duration: [r['Started On'], r['Finished On'] || 'Present'].filter(Boolean).join(' – '),
        summary: r.Description || '',
      }));
    }

    const skillsCsv = await readEntry(/(^|\/)skills?\.csv$/);
    if (skillsCsv) {
      imported.skills = parseCsvRecords(skillsCsv).map((r) => r.Name || r.Skill).filter(Boolean);
    }

    const projectsCsv = await readEntry(/(^|\/)projects?\.csv$/);
    if (projectsCsv) {
      imported.projects = parseCsvRecords(projectsCsv).map((r) => ({
        name: r.Title || r.Name,
        description: r.Description || '',
        url: r.Url || null,
      }));
    }

    return {
      imported,
      changes: buildDiffChangesFromStructured(imported, currentProfile, `LinkedIn Archive ZIP (${file.name})`),
    };
  }

  throw new Error('Please upload an official LinkedIn Data Export (.zip, .csv, or .json).');
}
