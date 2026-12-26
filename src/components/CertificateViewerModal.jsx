import React, { useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  AlertTriangle,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react';
import { CERTIFICATION_CATEGORIES } from '../data/portfolioData';
import { renderPdfUrlToDataUrl } from '../utils/pdfPreview';

export default function CertificateViewerModal({ cert, onClose, onChangeCategory }) {
  const [showRawOcr, setShowRawOcr] = useState(false);
  const [pdfViewMode, setPdfViewMode] = useState('photo'); // 'photo' | 'pdf'
  const [resolvedPhotoUrl, setResolvedPhotoUrl] = useState(null);

  useEffect(() => {
    setPdfViewMode('photo');
    if (!cert) {
      setResolvedPhotoUrl(null);
      return;
    }
    const existingThumb = cert.thumbnailUrl && !cert.thumbnailUrl.endsWith('/profile-avatar.jpg') ? cert.thumbnailUrl : null;
    if (existingThumb) {
      setResolvedPhotoUrl(existingThumb);
      return;
    }
    if (cert.fileType === 'pdf' && cert.fileUrl) {
      let active = true;
      renderPdfUrlToDataUrl(cert.fileUrl)
        .then((url) => {
          if (active && url) setResolvedPhotoUrl(url);
        })
        .catch(() => {
          if (active) setResolvedPhotoUrl(cert.thumbnailUrl || null);
        });
      return () => {
        active = false;
      };
    }
    setResolvedPhotoUrl(cert.fileUrl || cert.thumbnailUrl || null);
  }, [cert]);

  if (!cert) return null;

  return (
    <div className="sp-modal-overlay" onClick={onClose}>
      <div
        className="sp-modal-box sp-glass"
        style={{ maxWidth: '1080px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: 'rgba(0, 245, 212, 0.14)',
                border: '1px solid rgba(0, 245, 212, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#00f5d4',
                flexShrink: 0,
              }}
            >
              <Award size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4', letterSpacing: '0.08em' }}>
                HOLOGRAPHIC CREDENTIAL INSPECTOR // SHADOW PROTOCOL
              </div>
              <h2
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: '#eef6ff',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {cert.title}
              </h2>
            </div>
          </div>

          <button className="sp-btn" onClick={onClose} aria-label="Close certificate viewer">
            <X size={16} /> CLOSE [ESC]
          </button>
        </div>

        <div className="sp-modal-body">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '22px',
              alignItems: 'start',
            }}
          >
            {/* Left: Original Certificate PDF / Image */}
            <div
              style={{
                background: 'rgba(3, 8, 18, 0.9)',
                border: '1px solid rgba(0, 245, 212, 0.25)',
                borderRadius: 12,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '10px 14px',
                  borderBottom: '1px solid rgba(148, 163, 184, 0.15)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <span className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>
                  ORIGINAL DOCUMENT ({cert.fileType.toUpperCase()})
                </span>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  {cert.fileType === 'pdf' && (
                    <>
                      <button
                        type="button"
                        className={`sp-btn ${pdfViewMode === 'photo' ? 'sp-btn-primary' : ''}`}
                        style={{ padding: '4px 8px', fontSize: 10.5 }}
                        onClick={() => setPdfViewMode('photo')}
                      >
                        <ImageIcon size={11} /> Preview Photo
                      </button>
                      <button
                        type="button"
                        className={`sp-btn ${pdfViewMode === 'pdf' ? 'sp-btn-primary' : ''}`}
                        style={{ padding: '4px 8px', fontSize: 10.5 }}
                        onClick={() => setPdfViewMode('pdf')}
                      >
                        <FileText size={11} /> Interactive PDF
                      </button>
                    </>
                  )}
                  <span className="sp-badge" style={{ color: '#00f5d4' }}>
                    <ShieldCheck size={12} /> Verified Asset
                  </span>
                </div>
              </div>

              {cert.fileType === 'pdf' ? (
                pdfViewMode === 'photo' && resolvedPhotoUrl ? (
                  <div style={{ padding: 12, textAlign: 'center', background: '#070d19', minHeight: 360 }}>
                    <img
                      src={resolvedPhotoUrl}
                      alt={`${cert.title} PDF Preview`}
                      style={{ maxWidth: '100%', maxHeight: '440px', borderRadius: 8, objectFit: 'contain', boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}
                    />
                  </div>
                ) : (
                  <div style={{ position: 'relative', width: '100%', height: '440px', background: '#0b1220' }}>
                    <iframe
                      src={`${cert.fileUrl}#view=FitH`}
                      title={cert.title}
                      style={{ width: '100%', height: '100%', border: 'none' }}
                    />
                  </div>
                )
              ) : (
                <div style={{ padding: 12, textAlign: 'center', background: '#070d19' }}>
                  <img
                    src={cert.fileUrl}
                    alt={cert.title}
                    style={{ maxWidth: '100%', maxHeight: '440px', borderRadius: 8, objectFit: 'contain' }}
                  />
                </div>
              )}

              <div
                style={{
                  padding: '12px 14px',
                  borderTop: '1px solid rgba(148, 163, 184, 0.15)',
                  display: 'flex',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <a
                  href={cert.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sp-btn"
                >
                  <ExternalLink size={14} /> View Original
                </a>
                <a
                  href={cert.fileUrl}
                  download={cert.sourceFilename || `${cert.id}.${cert.fileType === 'pdf' ? 'pdf' : 'jpg'}`}
                  className="sp-btn sp-btn-primary"
                >
                  <Download size={14} /> Download Original Certificate
                </a>
                {cert.verificationUrl ? (
                  <a
                    href={cert.verificationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sp-btn"
                  >
                    <ExternalLink size={14} /> View Credential
                  </a>
                ) : (
                  <span className="sp-badge" style={{ padding: '8px 12px' }}>
                    No public verification URL embedded in document
                  </span>
                )}
              </div>
            </div>

            {/* Right: Metadata, Skills & Manual Category Correction */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {cert.needsReview && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: 'rgba(245, 158, 11, 0.12)',
                    border: '1px solid rgba(245, 158, 11, 0.45)',
                    display: 'flex',
                    gap: 10,
                    alignItems: 'flex-start',
                  }}
                >
                  <AlertTriangle size={18} color="#fbbf24" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: 13, color: '#fde68a' }}>
                    <strong>Flagged for Manual Review:</strong> {cert.reviewReason}
                  </div>
                </div>
              )}

              <div
                style={{
                  background: 'rgba(11, 19, 36, 0.85)',
                  border: '1px solid rgba(148, 163, 184, 0.18)',
                  borderRadius: 12,
                  padding: '16px 18px',
                  display: 'grid',
                  gap: '12px',
                }}
              >
                <div>
                  <div className="sp-font-mono" style={{ fontSize: 11, color: '#5b718a' }}>
                    ISSUING ORGANIZATION
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#eef6ff', marginTop: 2 }}>
                    {cert.issuer}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <div className="sp-font-mono" style={{ fontSize: 11, color: '#5b718a' }}>
                      ISSUE DATE
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3, fontSize: 14 }}>
                      <Calendar size={14} color="#00f5d4" /> {cert.issueDate || 'Not specified'}
                    </div>
                  </div>
                  <div>
                    <div className="sp-font-mono" style={{ fontSize: 11, color: '#5b718a' }}>
                      EXPIRATION DATE
                    </div>
                    <div style={{ marginTop: 3, fontSize: 14, color: '#9ab0c9' }}>
                      {cert.expirationDate || 'No Expiration / Not Applicable'}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="sp-font-mono" style={{ fontSize: 11, color: '#5b718a' }}>
                    CREDENTIAL ID
                  </div>
                  <div
                    className="sp-font-mono"
                    style={{
                      fontSize: 12.5,
                      color: '#38bdf8',
                      marginTop: 3,
                      wordBreak: 'break-all',
                    }}
                  >
                    {cert.credentialId || 'Not printed on certificate'}
                  </div>
                </div>

                <div>
                  <div className="sp-font-mono" style={{ fontSize: 11, color: '#5b718a' }}>
                    CREDENTIAL VERIFICATION URL
                  </div>
                  <div style={{ marginTop: 3, fontSize: 13 }}>
                    {cert.verificationUrl ? (
                      <a
                        href={cert.verificationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#00f5d4', wordBreak: 'break-all' }}
                      >
                        {cert.verificationUrl}
                      </a>
                    ) : (
                      <span style={{ color: '#9ab0c9' }}>Not embedded in certificate file</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Skills Acquired */}
              <div
                style={{
                  background: 'rgba(11, 19, 36, 0.85)',
                  border: '1px solid rgba(148, 163, 184, 0.18)',
                  borderRadius: 12,
                  padding: '14px 18px',
                }}
              >
                <div
                  className="sp-font-mono"
                  style={{ fontSize: 11, color: '#5b718a', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Tag size={12} color="#00f5d4" /> SKILLS ACQUIRED
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {cert.skills.map((sk) => (
                    <span
                      key={sk}
                      className="sp-badge"
                      style={{
                        borderColor: 'rgba(0, 245, 212, 0.35)',
                        color: '#eef6ff',
                        background: 'rgba(0, 245, 212, 0.08)',
                      }}
                    >
                      <CheckCircle2 size={11} color="#00f5d4" /> {sk}
                    </span>
                  ))}
                </div>
              </div>

              {/* Manual Category Correction */}
              <div
                style={{
                  background: 'rgba(11, 19, 36, 0.85)',
                  border: '1px solid rgba(148, 163, 184, 0.18)',
                  borderRadius: 12,
                  padding: '14px 18px',
                }}
              >
                <label
                  htmlFor="cert-cat-select"
                  className="sp-font-mono"
                  style={{ fontSize: 11, color: '#5b718a', display: 'block', marginBottom: 8 }}
                >
                  CERTIFICATION CATEGORY FLOOR (MANUAL CORRECTION ENABLED)
                </label>
                <select
                  id="cert-cat-select"
                  value={cert.category}
                  onChange={(e) => onChangeCategory(cert.id, e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: '#050b16',
                    border: '1px solid rgba(0, 245, 212, 0.4)',
                    color: '#eef6ff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12.5,
                  }}
                >
                  {CERTIFICATION_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <div style={{ marginTop: 8, fontSize: 12, color: '#9ab0c9' }}>
                  Reassigning immediately moves this holographic frame to the chosen floor in the 3D Certification Hall.
                </div>
              </div>

              {/* OCR & Extraction Audit */}
              <div
                style={{
                  background: 'rgba(11, 19, 36, 0.65)',
                  border: '1px solid rgba(148, 163, 184, 0.14)',
                  borderRadius: 12,
                  padding: '12px 16px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9' }}>
                    EXTRACTION: {cert.ocrUsed ? `OCR (${Math.round((cert.ocrConfidence || 0) * 100)}% conf)` : 'Native PDF Text'}
                  </span>
                  <button
                    className="sp-btn"
                    style={{ padding: '5px 10px', fontSize: 11 }}
                    onClick={() => setShowRawOcr((v) => !v)}
                  >
                    <FileText size={12} /> {showRawOcr ? 'Hide Extracted Text' : 'View Extracted Text'}
                  </button>
                </div>
                {showRawOcr && (
                  <pre
                    className="sp-font-mono"
                    style={{
                      marginTop: 10,
                      padding: 10,
                      borderRadius: 8,
                      background: '#030711',
                      fontSize: 11,
                      color: '#9ab0c9',
                      whiteSpace: 'pre-wrap',
                      maxHeight: 160,
                      overflowY: 'auto',
                    }}
                  >
                    {cert.extractedSnippet || 'No text snippet stored.'}
                  </pre>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
