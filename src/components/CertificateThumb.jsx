import React, { useEffect, useState } from 'react';
import { Award, FileText } from 'lucide-react';
import { renderPdfUrlToDataUrl } from '../utils/pdfPreview';

/**
 * Renders the true certificate preview photo (image or rendered Page 1 of a PDF)
 * while preserving original aspect ratio and strictly NEVER showing a profile photo.
 */
export default function CertificateThumb({ cert, style = {}, fit = 'contain' }) {
  const isProfileAvatar = (u) => !u || String(u).includes('profile-avatar');

  const directUrl = !isProfileAvatar(cert?.thumbnailUrl)
    ? cert.thumbnailUrl
    : cert?.fileType === 'image' && !isProfileAvatar(cert?.fileUrl)
    ? cert.fileUrl
    : null;

  const [src, setSrc] = useState(directUrl);
  const [loading, setLoading] = useState(Boolean(!directUrl && cert?.fileType === 'pdf' && cert?.fileUrl));

  useEffect(() => {
    setSrc(directUrl);
    if (directUrl || cert?.fileType !== 'pdf' || !cert?.fileUrl) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    renderPdfUrlToDataUrl(cert.fileUrl)
      .then((dataUrl) => {
        if (active && dataUrl) setSrc(dataUrl);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [directUrl, cert?.fileType, cert?.fileUrl]);

  if (src) {
    return (
      <img
        src={src}
        alt={cert?.title || 'Verified Certificate'}
        style={{
          width: '100%',
          height: '100%',
          objectFit: fit,
          background: '#050b16',
          display: 'block',
          ...style,
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: 'linear-gradient(135deg, #061326, #0a1f36)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        color: '#34d399',
        padding: 8,
        textAlign: 'center',
        ...style,
      }}
    >
      {cert?.fileType === 'pdf' ? <FileText size={24} /> : <Award size={24} />}
      <span className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>
        {loading ? 'RENDERING PDF...' : 'CERT DOCUMENT'}
      </span>
    </div>
  );
}
