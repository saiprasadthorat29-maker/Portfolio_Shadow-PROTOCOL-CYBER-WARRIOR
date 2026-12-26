import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, FileCheck2, FileText } from 'lucide-react';
import { useProfile } from '../context/ProfileContext';
import { downloadGeneratedResumePdf } from '../utils/resumePdfGenerator';
import { getActiveResumeMeta, isValidPdfFileUrl } from '../utils/resumeVersionControl';

/**
 * Public Resume Download Control:
 * - Strictly PDF (.pdf) ONLY — zero Word or .docx options are exposed publicly.
 * - Clicking "Download Resume" downloads the latest published active ATS resume PDF automatically
 *   and reveals the PDF-only format confirmation/option selector.
 */
export default function PublicResumeDownloadButton({
  label = 'Download Resume',
  variant = 'amber',
  compact = false,
  onDownloaded,
}) {
  const { profile } = useProfile();
  const [menuOpen, setMenuOpen] = useState(false);
  const [lastDownloadedNotice, setLastDownloadedNotice] = useState('');
  const wrapRef = useRef(null);

  const activeMeta = getActiveResumeMeta(profile);
  const hasUploadedPdf = isValidPdfFileUrl(profile.branding?.resumeUrl);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [menuOpen]);

  const handleDownloadLatestPdf = () => {
    downloadGeneratedResumePdf(profile, activeMeta);
    setLastDownloadedNotice(`Downloading ${activeMeta.version} ATS Resume (.pdf)`);
    onDownloaded?.();
  };

  const btnClass =
    variant === 'primary'
      ? 'sp-btn sp-btn-primary'
      : variant === 'amber'
        ? 'sp-btn sp-btn-amber'
        : 'sp-btn';

  return (
    <div ref={wrapRef} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <button
        type="button"
        className={btnClass}
        style={compact ? { padding: '6px 12px', fontSize: 12 } : undefined}
        onClick={() => {
          handleDownloadLatestPdf();
          setMenuOpen((o) => !o);
        }}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
      >
        <Download size={14} /> {label} ({activeMeta.version} PDF) <ChevronDown size={13} />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="sp-glass"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            left: 0,
            minWidth: 270,
            padding: 12,
            borderRadius: 12,
            border: '1px solid rgba(0, 245, 212, 0.45)',
            background: 'rgba(7, 13, 25, 0.98)',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.55)',
            zIndex: 80,
            display: 'grid',
            gap: 8,
          }}
        >
          <div className="sp-font-mono" style={{ fontSize: 10.5, color: '#00f5d4' }}>
            SELECT RESUME FORMAT // PDF ONLY
          </div>

          {lastDownloadedNotice && (
            <div style={{ fontSize: 11.5, color: '#86efac', display: 'flex', alignItems: 'center', gap: 5 }}>
              <FileCheck2 size={13} /> {lastDownloadedNotice}
            </div>
          )}

          <button
            type="button"
            role="menuitem"
            className="sp-btn sp-btn-primary"
            style={{ justifyContent: 'flex-start', width: '100%' }}
            onClick={() => {
              handleDownloadLatestPdf();
              setMenuOpen(false);
            }}
          >
            <FileText size={14} /> PDF (.pdf) — Active ATS Resume {activeMeta.version}
          </button>

          {hasUploadedPdf && (
            <a
              role="menuitem"
              href={profile.branding.resumeUrl}
              download={`Prasad_Sudhir_Thorat_Resume_${activeMeta.version}.pdf`}
              target="_blank"
              rel="noopener noreferrer"
              className="sp-btn"
              style={{ justifyContent: 'flex-start', width: '100%' }}
              onClick={() => {
                onDownloaded?.();
                setMenuOpen(false);
              }}
            >
              <Download size={14} /> PDF (.pdf) — Published PDF File
            </a>
          )}
        </div>
      )}
    </div>
  );
}
