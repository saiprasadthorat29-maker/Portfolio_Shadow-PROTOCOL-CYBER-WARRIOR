import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Gamepad2, Shield, UserCheck } from 'lucide-react';
import initialCertificates from './data/certificates.json';
import assetAudit from './data/assetAudit.json';
import { BRANDING, CERTIFICATION_CATEGORIES } from './data/portfolioData';
import { DISTRICTS } from './data/districts';
import ShadowCityCanvas from './components/ShadowCityCanvas';
import GameHud from './components/GameHud';
import DistrictModal from './components/DistrictModal';
import CertificateViewerModal from './components/CertificateViewerModal';
import RecruiterModeView from './components/RecruiterModeView';

const CAT_STORAGE_KEY = 'shadow_protocol_category_overrides_v1';

export default function App() {
  const [mode, setMode] = useState('world'); // 'world' | 'recruiter'
  const [showIntro, setShowIntro] = useState(true);
  const [categoryOverrides, setCategoryOverrides] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CAT_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });
  const [activeFloorCategory, setActiveFloorCategory] = useState(CERTIFICATION_CATEGORIES[0]);
  const [activeDistrict, setActiveDistrict] = useState(null);
  const [activeCert, setActiveCert] = useState(null);
  const [visitedDistricts, setVisitedDistricts] = useState([]);
  const [inspectedCertIds, setInspectedCertIds] = useState([]);
  const [teleportRequest, setTeleportRequest] = useState(null);
  const [telemetry, setTelemetry] = useState({ x: 0, z: 10, yaw: 0, nearby: null });
  const [showTouchControls, setShowTouchControls] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 860 : false
  );

  const mobileInputRef = useRef({
    joyX: 0,
    joyY: 0,
    sprint: false,
    jumpRequested: false,
    interactRequested: false,
    vehicleToggleRequested: false,
  });

  const certificates = useMemo(() => {
    return initialCertificates.map((c) =>
      categoryOverrides[c.id] ? { ...c, category: categoryOverrides[c.id] } : c
    );
  }, [categoryOverrides]);

  const handleChangeCategory = useCallback((certId, newCat) => {
    setCategoryOverrides((prev) => {
      const next = { ...prev, [certId]: newCat };
      try {
        localStorage.setItem(CAT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
    setActiveCert((prev) => (prev && prev.id === certId ? { ...prev, category: newCat } : prev));
  }, []);

  const handleOpenDistrict = useCallback((district) => {
    setActiveDistrict(district);
    setVisitedDistricts((prev) => (prev.includes(district.id) ? prev : [...prev, district.id]));
  }, []);

  const handleOpenCert = useCallback((cert) => {
    setActiveCert(cert);
    setInspectedCertIds((prev) => (prev.includes(cert.id) ? prev : [...prev, cert.id]));
    setVisitedDistricts((prev) =>
      prev.includes('certification-hall') ? prev : [...prev, 'certification-hall']
    );
  }, []);

  const handleTeleport = useCallback((districtId) => {
    setTeleportRequest({ districtId, ts: Date.now() });
  }, []);

  const handleTriggerInteract = useCallback(() => {
    if (telemetry.nearby?.type === 'cert') {
      handleOpenCert(telemetry.nearby.cert);
    } else if (telemetry.nearby?.type === 'district') {
      handleOpenDistrict(telemetry.nearby.district);
    } else if (telemetry.nearby?.type === 'bike' && mobileInputRef.current) {
      mobileInputRef.current.vehicleToggleRequested = true;
    } else if (mobileInputRef.current) {
      mobileInputRef.current.interactRequested = true;
    }
  }, [telemetry.nearby, handleOpenCert, handleOpenDistrict]);

  // Global keyboard shortcuts: Escape closes modals, 1-9 warps to districts
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (activeCert) {
          setActiveCert(null);
          return;
        }
        if (activeDistrict) {
          setActiveDistrict(null);
          return;
        }
      }
      if (mode === 'world' && !activeCert && !activeDistrict && !showIntro) {
        const matched = DISTRICTS.find((d) => d.hotkey === e.key);
        if (matched) {
          handleTeleport(matched.id);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeCert, activeDistrict, mode, showIntro, handleTeleport]);

  const paused = mode !== 'world' || Boolean(activeDistrict) || Boolean(activeCert) || showIntro;

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {mode === 'world' && (
        <>
          <ShadowCityCanvas
            certificates={certificates}
            activeFloorCategory={activeFloorCategory}
            paused={paused}
            teleportRequest={teleportRequest}
            onTeleportHandled={() => setTeleportRequest(null)}
            onTelemetry={setTelemetry}
            onOpenDistrict={handleOpenDistrict}
            onOpenCert={handleOpenCert}
            mobileInputRef={mobileInputRef}
          />

          <GameHud
            telemetry={telemetry}
            visitedDistricts={visitedDistricts}
            inspectedCertCount={inspectedCertIds.length}
            activeFloorCategory={activeFloorCategory}
            onSelectFloorCategory={setActiveFloorCategory}
            onTeleport={handleTeleport}
            onTriggerInteract={handleTriggerInteract}
            onEnterRecruiterMode={() => setMode('recruiter')}
            mobileInputRef={mobileInputRef}
            showTouchControls={showTouchControls}
            onToggleTouchControls={() => setShowTouchControls((v) => !v)}
          />
        </>
      )}

      {mode === 'recruiter' && (
        <RecruiterModeView
          certificates={certificates}
          audit={assetAudit}
          onOpenCert={handleOpenCert}
          onReturnToCity={() => {
            setShowIntro(false);
            setMode('world');
          }}
        />
      )}

      {activeDistrict && (
        <DistrictModal
          district={activeDistrict}
          certificates={certificates}
          audit={assetAudit}
          activeFloorCategory={activeFloorCategory}
          onSelectFloorCategory={setActiveFloorCategory}
          onOpenCert={handleOpenCert}
          onEnterRecruiterMode={() => {
            setActiveDistrict(null);
            setMode('recruiter');
          }}
          onClose={() => setActiveDistrict(null)}
        />
      )}

      {activeCert && (
        <CertificateViewerModal
          cert={activeCert}
          onClose={() => setActiveCert(null)}
          onChangeCategory={handleChangeCategory}
        />
      )}

      {/* Opening SHADOW PROTOCOL Welcome & Mode Selector */}
      {showIntro && mode === 'world' && (
        <div className="sp-modal-overlay" style={{ zIndex: 50 }}>
          <div className="sp-glass" style={{ maxWidth: 660, width: '100%', padding: 30, borderRadius: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
              <img
                src={BRANDING.avatarUrl}
                alt={BRANDING.playerName}
                style={{ width: 64, height: 64, borderRadius: 14, objectFit: 'cover', border: '2px solid #00f5d4' }}
              />
              <div>
                <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#00f5d4', letterSpacing: '0.1em' }}>
                  OFFICIAL METROPOLIS // {BRANDING.playerCallsign}
                </div>
                <h1 className="sp-font-display" style={{ fontSize: 28, fontWeight: 900, letterSpacing: '0.04em' }}>
                  {BRANDING.cityName}
                </h1>
                <div style={{ fontSize: 14, color: '#9ab0c9' }}>
                  {BRANDING.playerName} • {BRANDING.university}
                </div>
              </div>
            </div>

            <p style={{ fontSize: 14.5, color: '#cbd5e1', lineHeight: 1.65, marginBottom: 18 }}>
              Explore a live 3D cyber metropolis featuring <strong>{certificates.length} verified certificates</strong> across 11 interactive Certification Hall floors, IEEE & IGI Global research, real GitHub engineering labs, experience HQ, skill matrix, and downloadable resume.
            </p>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: 'rgba(5, 11, 22, 0.85)',
                border: '1px solid var(--border-soft)',
                marginBottom: 20,
                fontSize: 12.5,
                color: '#9ab0c9',
                display: 'grid',
                gap: 5,
              }}
            >
              <div><strong style={{ color: '#00f5d4' }}>Move/Drive:</strong> WASD / Arrows &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Sprint/Nitro:</strong> Shift &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Jump:</strong> Space</div>
              <div><strong style={{ color: '#00f5d4' }}>Camera:</strong> Click & Drag (or Dbl-Click) &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Interact:</strong> E &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Cyber-Bike:</strong> F</div>
              <div><strong style={{ color: '#00f5d4' }}>Fast Travel:</strong> Press keys 1–9 or click any dot on the City Radar</div>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button className="sp-btn sp-btn-primary" style={{ padding: '12px 20px', fontSize: 13 }} onClick={() => setShowIntro(false)}>
                <Gamepad2 size={16} /> Enter SHADOW PROTOCOL (3D World)
              </button>
              <button
                className="sp-btn"
                style={{ padding: '12px 18px', fontSize: 13 }}
                onClick={() => {
                  setShowIntro(false);
                  setMode('recruiter');
                }}
              >
                <UserCheck size={16} /> Professional Recruiter Mode
              </button>
            </div>

            <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: '#5b718a' }}>
              <Shield size={13} color="#00f5d4" /> Privacy-shielded asset index: third-party & private-identifier files held back from public bundle.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
