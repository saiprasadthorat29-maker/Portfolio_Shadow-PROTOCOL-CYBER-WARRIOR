import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Gamepad2, Layers, Shield, ShieldCheck, Sparkles, UserCheck, X } from 'lucide-react';
import assetAudit from './data/assetAudit.json';
import { CERTIFICATION_CATEGORIES, MISSIONS } from './data/portfolioData';
import { useProfile } from './context/ProfileContext';
import { shadowAudio } from './world/audioEngine';
import {
  QUALITY_ORDER,
  QUALITY_PRESETS,
  detectInitialQuality,
  getNetworkProfile,
  normalizeQualityKey,
  stepDownQuality,
} from './world/qualityConfig';
import GameHud from './components/GameHud';
import DistrictModal from './components/DistrictModal';
import CertificateViewerModal from './components/CertificateViewerModal';
import CityMapModal from './components/CityMapModal';
import PauseSettingsModal from './components/PauseSettingsModal';
import RecruiterModeView from './components/RecruiterModeView';
import AdminDashboardModal from './components/AdminDashboardModal';

const OpenWorldCanvas = lazy(() => import('./world/OpenWorldCanvas'));

const SAVE_STORAGE_KEY = 'shadow_protocol_save_v1';

function readSavedState() {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const {
    profile,
    effectiveDistricts,
    effectiveCityBuildings,
    effectiveAllBuildings,
    changeCertificateCategory,
  } = useProfile();
  const BRANDING = profile.branding;
  const certificates = profile.certificates;

  const [mode, setMode] = useState('world'); // 'world' | 'recruiter'
  const [showIntro, setShowIntro] = useState(true);
  const [loadState, setLoadState] = useState({ active: true, progress: 0, item: '' });
  const [activeFloorCategory, setActiveFloorCategory] = useState(CERTIFICATION_CATEGORIES[0]);
  const [activeDistrict, setActiveDistrict] = useState(null);
  const [activeCert, setActiveCert] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [showPause, setShowPause] = useState(false);
  const [showDirectory, setShowDirectory] = useState(false);
  const [showAdmin, setShowAdmin] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('admin') === '1';
  });

  const savedInitial = useMemo(() => readSavedState(), []);

  // World Settings (persisted, with hardware/network-aware initial graphics preset)
  const [timeMode, setTimeMode] = useState(() => savedInitial.timeMode || 'cycle');
  const [graphicsQuality, setGraphicsQuality] = useState(
    () => normalizeQualityKey(savedInitial.graphicsQuality) || detectInitialQuality()
  );
  const [adaptiveQuality, setAdaptiveQuality] = useState(() =>
    typeof savedInitial.adaptiveQuality === 'boolean' ? savedInitial.adaptiveQuality : true
  );
  const [cameraSensitivity, setCameraSensitivity] = useState(() =>
    typeof savedInitial.cameraSensitivity === 'number' ? savedInitial.cameraSensitivity : 1.0
  );
  const [audioMuted, setAudioMuted] = useState(() => Boolean(savedInitial.audioMuted));
  const [showPerf, setShowPerf] = useState(() => Boolean(savedInitial.showPerf));
  const [reducedMotion, setReducedMotion] = useState(() => Boolean(savedInitial.reducedMotion));
  const [highContrast, setHighContrast] = useState(() => Boolean(savedInitial.highContrast));
  const [largeText, setLargeText] = useState(() => Boolean(savedInitial.largeText));
  const [perfStats, setPerfStats] = useState(null);
  const lowFpsStreakRef = useRef(0);
  const netProfile = useMemo(() => getNetworkProfile(), []);
  const [showTouchControls, setShowTouchControls] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 860 : false
  );

  // Sync mobile touch controls when viewport crosses mobile breakpoint
  useEffect(() => {
    const onResize = () => {
      setShowTouchControls(window.innerWidth < 860);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Mission Tracking & Saved Spawn Position
  const [completedMissions, setCompletedMissions] = useState(() =>
    Array.isArray(savedInitial.completedMissions) ? savedInitial.completedMissions : []
  );
  const [missionToast, setMissionToast] = useState(null);
  const [cityNotice, setCityNotice] = useState(null);
  const [initialPlayerPos, setInitialPlayerPos] = useState(() =>
    Array.isArray(savedInitial.playerLastPos) && savedInitial.playerLastPos.length === 3
      ? savedInitial.playerLastPos
      : [0, 1.5, 8]
  );

  const [teleportRequest, setTeleportRequest] = useState(null);
  const [telemetry, setTelemetry] = useState({
    x: initialPlayerPos[0],
    z: initialPlayerPos[2],
    yaw: 0,
    stamina: 100,
    nearby: null,
    currentZone: 'Central Cyber Park',
  });
  const [trafficTelemetry, setTrafficTelemetry] = useState([]);
  const [clockState, setClockState] = useState({ hour: 15.5, nightAmount: 0.15 });
  const lastSavedPosRef = useRef({ x: initialPlayerPos[0], z: initialPlayerPos[2], ts: 0 });

  const mobileInputRef = useRef({
    joyX: 0,
    joyY: 0,
    camDeltaX: 0,
    camDeltaY: 0,
    sprint: false,
    jumpRequested: false,
    interactRequested: false,
    vehicleToggleRequested: false,
  });

  const completeMissionByDistrict = useCallback((districtId) => {
    const mission = MISSIONS.find((m) => m.targetDistrictId === districtId);
    if (!mission) return;
    setCompletedMissions((prev) => {
      if (prev.includes(mission.id)) return prev;
      shadowAudio.playChime('mission');
      setMissionToast(mission);
      setTimeout(() => setMissionToast(null), 4200);
      return [...prev, mission.id];
    });
  }, []);

  // Sync audio mute state
  useEffect(() => {
    shadowAudio.setMuted(audioMuted);
  }, [audioMuted]);

  // Persist game settings & mission progress to localStorage
  useEffect(() => {
    try {
      const prev = readSavedState();
      localStorage.setItem(
        SAVE_STORAGE_KEY,
        JSON.stringify({
          ...prev,
          completedMissions,
          timeMode,
          graphicsQuality,
          adaptiveQuality,
          cameraSensitivity,
          audioMuted,
          showPerf,
          reducedMotion,
          highContrast,
          largeText,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [completedMissions, timeMode, graphicsQuality, adaptiveQuality, cameraSensitivity, audioMuted, showPerf, reducedMotion, highContrast, largeText]);

  // Throttled persistence of player world position
  useEffect(() => {
    if (showIntro || mode !== 'world') return;
    const now = Date.now();
    const dx = Math.abs((telemetry.x || 0) - lastSavedPosRef.current.x);
    const dz = Math.abs((telemetry.z || 0) - lastSavedPosRef.current.z);
    if ((dx > 1.5 || dz > 1.5) && now - lastSavedPosRef.current.ts > 2000) {
      lastSavedPosRef.current = { x: telemetry.x || 0, z: telemetry.z || 0, ts: now };
      try {
        const prev = readSavedState();
        localStorage.setItem(
          SAVE_STORAGE_KEY,
          JSON.stringify({
            ...prev,
            playerLastPos: [Number((telemetry.x || 0).toFixed(2)), 1.5, Number((telemetry.z || 0).toFixed(2))],
          })
        );
      } catch {
        // ignore storage errors
      }
    }
  }, [telemetry.x, telemetry.z, showIntro, mode]);

  const handleToggleAudio = useCallback(() => {
    shadowAudio.init();
    shadowAudio.resume();
    setAudioMuted((prev) => !prev);
  }, []);

  const handleResetProgress = useCallback(() => {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // ignore
    }
    setCompletedMissions([]);
    setInitialPlayerPos([0, 1.5, 8]);
    setTimeMode('cycle');
    setGraphicsQuality(detectInitialQuality());
    setAdaptiveQuality(true);
    setCameraSensitivity(1.0);
    setAudioMuted(false);
    setShowPerf(false);
    setReducedMotion(false);
    setHighContrast(false);
    setLargeText(false);
    setShowPause(false);
  }, []);

  const handleChangeCategory = useCallback(
    (certId, newCat) => {
      changeCertificateCategory(certId, newCat);
      setActiveCert((prev) => (prev && prev.id === certId ? { ...prev, category: newCat } : prev));
    },
    [changeCertificateCategory]
  );

  const handleOpenDistrict = useCallback(
    (district) => {
      setActiveDistrict(district);
      completeMissionByDistrict(district.id);
    },
    [completeMissionByDistrict]
  );

  const handleCityInteract = useCallback((building) => {
    setCityNotice(building);
    setTimeout(() => setCityNotice((cur) => (cur?.id === building.id ? null : cur)), 4200);
  }, []);

  const handleOpenCert = useCallback(
    (cert) => {
      setActiveCert(cert);
      completeMissionByDistrict('certification-hall');
    },
    [completeMissionByDistrict]
  );

  const handleTeleport = useCallback((districtId) => {
    setTeleportRequest({ districtId, ts: Date.now() });
  }, []);

  const handleTeleportHandled = useCallback(() => {
    setTeleportRequest(null);
  }, []);

  const handleTelemetry = useCallback((next) => {
    setTelemetry((prev) => {
      const prevNearbyId = prev.nearby?.building?.id || prev.nearby?.district?.id || prev.nearby?.cert?.id || prev.nearby?.vehicle || null;
      const nextNearbyId = next.nearby?.building?.id || next.nearby?.district?.id || next.nearby?.cert?.id || next.nearby?.vehicle || null;
      const unchanged =
        Math.abs((prev.x || 0) - (next.x || 0)) < 0.14 &&
        Math.abs((prev.z || 0) - (next.z || 0)) < 0.14 &&
        Math.abs((prev.yaw || 0) - (next.yaw || 0)) < 0.04 &&
        prev.stamina === next.stamina &&
        prev.inVehicle === next.inVehicle &&
        prev.carFlying === next.carFlying &&
        prev.altitude === next.altitude &&
        prev.speedKmh === next.speedKmh &&
        prev.currentZone === next.currentZone &&
        prevNearbyId === nextNearbyId &&
        prev.nearby?.type === next.nearby?.type;
      return unchanged ? prev : next;
    });
  }, []);

  const handlePerfSample = useCallback(
    (sample) => {
      setPerfStats(sample);
      if (!adaptiveQuality || showIntro || showPause || mode !== 'world') return;
      if (sample.fps > 0 && sample.fps < 34) {
        lowFpsStreakRef.current += 1;
        if (lowFpsStreakRef.current >= 3) {
          lowFpsStreakRef.current = 0;
          setGraphicsQuality((cur) => {
            const next = stepDownQuality(cur);
            if (next !== cur) {
              setCityNotice({
                id: `perf-${Date.now()}`,
                name: 'ADAPTIVE FPS GUARD',
                stationLabel: `GRAPHICS -> ${next.toUpperCase()}`,
                stationMessage: `Auto-adjusted graphics preset from ${cur.toUpperCase()} to ${next.toUpperCase()} to maintain smooth frame rate.`,
                color: '#38bdf8',
              });
              setTimeout(() => setCityNotice((c) => (c?.stationLabel?.startsWith('GRAPHICS ->') ? null : c)), 4200);
            }
            return next;
          });
        }
      } else {
        lowFpsStreakRef.current = 0;
      }
    },
    [adaptiveQuality, showIntro, showPause, mode]
  );

  const handleTriggerInteract = useCallback(() => {
    if (telemetry.nearby?.type === 'cert') {
      handleOpenCert(telemetry.nearby.cert);
    } else if (telemetry.nearby?.type === 'district') {
      handleOpenDistrict(telemetry.nearby.district);
    } else if (telemetry.nearby?.type === 'vehicle' && mobileInputRef.current) {
      mobileInputRef.current.vehicleToggleRequested = true;
    } else if (mobileInputRef.current) {
      mobileInputRef.current.interactRequested = true;
    }
  }, [telemetry.nearby, handleOpenCert, handleOpenDistrict]);

  // Global keys: Escape (close modals or toggle Pause), M (toggle Map), N (Portfolio Directory), 1-8 (fast travel)
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.key === 'Escape') {
        if (showAdmin) {
          setShowAdmin(false);
          return;
        }
        if (activeCert) {
          setActiveCert(null);
          return;
        }
        if (activeDistrict) {
          setActiveDistrict(null);
          return;
        }
        if (showDirectory) {
          setShowDirectory(false);
          return;
        }
        if (showMap) {
          setShowMap(false);
          return;
        }
        if (!showIntro && mode === 'world') {
          setShowPause((v) => !v);
        }
        return;
      }
      if (mode === 'world' && !showIntro && !showAdmin && !activeCert && !activeDistrict && !showPause) {
        if (e.code === 'KeyN') {
          setShowDirectory((v) => !v);
          return;
        }
        if (e.code === 'KeyM') {
          setShowMap((v) => !v);
          return;
        }
        if (!showMap && !showDirectory) {
          const matched = effectiveDistricts.find((d) => d.hotkey === e.key);
          if (matched) handleTeleport(matched.id);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAdmin, activeCert, activeDistrict, showDirectory, showMap, showPause, showIntro, mode, handleTeleport, effectiveDistricts]);

  const paused =
    mode !== 'world' ||
    Boolean(activeDistrict) ||
    Boolean(activeCert) ||
    showAdmin ||
    showDirectory ||
    showMap ||
    showPause ||
    showIntro;

  const readyToEnter = !loadState.active || loadState.progress >= 100;
  const a11yClasses = [
    highContrast ? 'sp-a11y-contrast' : '',
    largeText ? 'sp-a11y-large' : '',
    reducedMotion ? 'sp-reduced-motion' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={a11yClasses} style={{ width: '100%', height: '100%', position: 'relative' }}>
      {mode === 'world' && (
        <>
          <Suspense fallback={null}>
            <OpenWorldCanvas
              certificates={certificates}
              activeFloorCategory={activeFloorCategory}
              districts={effectiveDistricts}
              allBuildings={effectiveAllBuildings}
              paused={paused}
              timeMode={timeMode}
              graphicsQuality={graphicsQuality}
              cameraSensitivity={cameraSensitivity}
              reducedMotion={reducedMotion}
              initialPlayerPos={initialPlayerPos}
              teleportRequest={teleportRequest}
              onTeleportHandled={handleTeleportHandled}
              onTelemetry={handleTelemetry}
              onTrafficTelemetry={setTrafficTelemetry}
              onClockTick={setClockState}
              onPerfSample={handlePerfSample}
              onOpenDistrict={handleOpenDistrict}
              onOpenCert={handleOpenCert}
              onCityInteract={handleCityInteract}
              onLoadingProgress={setLoadState}
              mobileInputRef={mobileInputRef}
            />
          </Suspense>

          <GameHud
            districts={effectiveDistricts}
            telemetry={telemetry}
            traffic={trafficTelemetry}
            clockState={clockState}
            completedMissions={completedMissions}
            missionToast={missionToast}
            cityNotice={cityNotice}
            perfStats={perfStats}
            showPerf={showPerf}
            audioMuted={audioMuted}
            onToggleAudio={handleToggleAudio}
            onOpenAdmin={() => setShowAdmin(true)}
            onOpenDirectory={() => setShowDirectory(true)}
            onOpenMap={() => setShowMap(true)}
            onOpenPause={() => setShowPause(true)}
            onTeleport={handleTeleport}
            onTriggerInteract={handleTriggerInteract}
            mobileInputRef={mobileInputRef}
            showTouchControls={showTouchControls}
          />
        </>
      )}

      {mode === 'recruiter' && (
        <RecruiterModeView
          certificates={certificates}
          audit={assetAudit}
          onOpenCert={handleOpenCert}
          onOpenAdmin={() => setShowAdmin(true)}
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
          onResumeInspected={() => completeMissionByDistrict('recruitment-hq')}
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

      <CityMapModal
        open={showMap}
        districts={effectiveDistricts}
        customBuildings={effectiveCityBuildings.filter((b) => b.isCustom)}
        telemetry={telemetry}
        completedMissions={completedMissions}
        onTeleport={handleTeleport}
        onClose={() => setShowMap(false)}
      />

      <PauseSettingsModal
        open={showPause}
        timeMode={timeMode}
        onChangeTimeMode={setTimeMode}
        graphicsQuality={graphicsQuality}
        onChangeGraphicsQuality={setGraphicsQuality}
        adaptiveQuality={adaptiveQuality}
        onToggleAdaptiveQuality={() => setAdaptiveQuality((v) => !v)}
        cameraSensitivity={cameraSensitivity}
        onChangeSensitivity={setCameraSensitivity}
        showTouchControls={showTouchControls}
        onToggleTouchControls={() => setShowTouchControls((v) => !v)}
        audioMuted={audioMuted}
        onToggleAudio={handleToggleAudio}
        showPerf={showPerf}
        onTogglePerf={() => setShowPerf((v) => !v)}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={() => setReducedMotion((v) => !v)}
        highContrast={highContrast}
        onToggleHighContrast={() => setHighContrast((v) => !v)}
        largeText={largeText}
        onToggleLargeText={() => setLargeText((v) => !v)}
        onOpenDirectory={() => {
          setShowPause(false);
          setShowDirectory(true);
        }}
        onOpenAdmin={() => {
          setShowPause(false);
          setShowAdmin(true);
        }}
        onResetProgress={handleResetProgress}
        onEnterRecruiterMode={() => {
          setShowPause(false);
          setMode('recruiter');
        }}
        onResume={() => setShowPause(false)}
      />

      {/* Conventional Portfolio Navigation Directory */}
      {showDirectory && (
        <div className="sp-modal-overlay" style={{ zIndex: 55 }} onClick={() => setShowDirectory(false)} role="dialog" aria-modal="true">
          <div className="sp-modal-box sp-glass" style={{ maxWidth: 860 }} onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Layers size={19} color="#38bdf8" />
                <div>
                  <div className="sp-font-mono" style={{ fontSize: 11, color: '#38bdf8' }}>
                    SHADOW PROTOCOL // CONVENTIONAL PORTFOLIO NAVIGATION
                  </div>
                  <h2 className="sp-font-display" style={{ fontSize: 18, fontWeight: 800 }}>
                    DIRECT SECTION DIRECTORY
                  </h2>
                </div>
              </div>
              <button className="sp-btn" onClick={() => setShowDirectory(false)}>
                <X size={15} /> CLOSE [ESC]
              </button>
            </div>
            <div className="sp-modal-body" style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
                {effectiveDistricts.map((d) => (
                  <div
                    key={d.id}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: 'rgba(10, 17, 32, 0.92)',
                      border: `1px solid ${d.color}44`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div className="sp-font-mono" style={{ fontSize: 10.5, color: d.color }}>
                      [{d.hotkey}] {d.missionCode}
                    </div>
                    <strong style={{ fontSize: 15 }}>{d.name}</strong>
                    <div style={{ fontSize: 12.5, color: '#9ab0c9', flex: 1 }}>{d.subtitle}</div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <button
                        className="sp-btn sp-btn-primary"
                        style={{ flex: 1, padding: '6px 10px', fontSize: 11 }}
                        onClick={() => {
                          setShowDirectory(false);
                          setShowIntro(false);
                          handleOpenDistrict(d);
                        }}
                      >
                        Open Section
                      </button>
                      <button
                        className="sp-btn"
                        style={{ padding: '6px 10px', fontSize: 11 }}
                        onClick={() => {
                          setShowDirectory(false);
                          setShowIntro(false);
                          handleTeleport(d.id);
                        }}
                      >
                        Warp 3D
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, paddingTop: 6 }}>
                <button
                  className="sp-btn sp-btn-amber"
                  onClick={() => {
                    setShowDirectory(false);
                    setShowIntro(false);
                    setMode('recruiter');
                  }}
                >
                  <UserCheck size={14} /> Open Full Recruiter Summary Page
                </button>
                <button
                  className="sp-btn"
                  onClick={() => {
                    setShowDirectory(false);
                    setShowIntro(false);
                  }}
                >
                  <Gamepad2 size={14} /> Resume 3D Open-World Exploration
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cinematic Opening Screen & Launch Portal */}
      {showIntro && mode === 'world' && (
        <div className="sp-modal-overlay sp-scanline-bg" style={{ zIndex: 50, background: 'radial-gradient(circle at 50% 25%, rgba(0,245,212,0.12), rgba(2,5,12,0.92))' }}>
          <div className="sp-glass" style={{ maxWidth: 760, width: '100%', padding: '26px 28px', borderRadius: 20, borderColor: 'rgba(0,245,212,0.45)', maxHeight: '94vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 14, paddingBottom: 10, borderBottom: '1px solid var(--border-soft)' }}>
              <span className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4', display: 'flex', alignItems: 'center', gap: 7 }}>
                <span className="sp-pulse-dot" /> SHADOW PROTOCOL OS // INTERACTIVE CYBER WARRIOR UNIVERSE
              </span>
              <span className="sp-badge" style={{ color: '#fbbf24' }}>
                <Sparkles size={11} /> SANJIVANI UNIVERSITY • B.TECH CSE
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 16, flexWrap: 'wrap' }}>
              <img
                src={BRANDING.avatarUrl}
                alt={BRANDING.playerName}
                style={{ width: 88, height: 88, borderRadius: 16, objectFit: 'cover', border: '2px solid #00f5d4', boxShadow: '0 0 26px rgba(0,245,212,0.4)' }}
              />
              <div style={{ flex: 1, minWidth: 230 }}>
                <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#38bdf8', letterSpacing: '0.1em' }}>
                  {BRANDING.playerCallsign} // {BRANDING.tagline}
                </div>
                <h1
                  className="sp-font-display"
                  style={{
                    fontSize: 'clamp(26px, 4vw, 38px)',
                    fontWeight: 900,
                    letterSpacing: '0.04em',
                    marginTop: 2,
                    lineHeight: 1.12,
                    color: '#eef6ff',
                    textShadow: '0 0 22px rgba(0, 245, 212, 0.3)',
                  }}
                >
                  {BRANDING.playerName.toUpperCase()}
                </h1>
                <div
                  className="sp-font-display"
                  style={{
                    fontSize: 'clamp(14px, 2vw, 18px)',
                    fontWeight: 800,
                    color: '#00f5d4',
                    letterSpacing: '0.08em',
                    marginTop: 4,
                  }}
                >
                  {BRANDING.welcomeText || `WELCOME IN ${BRANDING.cityName} WORLD`}
                </div>
                <div style={{ fontSize: 13.5, color: '#cbd5e1', fontWeight: 500, marginTop: 4 }}>
                  {BRANDING.subtitle}
                </div>
              </div>
            </div>

            {/* Verified Portfolio Highlights */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 9, marginBottom: 16 }}>
              {[
                { k: `${certificates.length} VERIFIED CERTS`, v: '11-Floor Museum', c: '#00f5d4' },
                { k: 'CYBERSECURITY INTERN', v: 'InternsPort Pvt. Ltd.', c: '#38bdf8' },
                { k: 'RESEARCH WORK', v: 'IEEE OCIT & IGI Global', c: '#a855f7' },
                { k: '6 STORY MISSIONS', v: 'Walkable 3D City', c: '#fbbf24' },
              ].map((pill) => (
                <div key={pill.k} style={{ padding: '9px 11px', borderRadius: 10, background: 'rgba(6, 13, 26, 0.88)', border: `1px solid ${pill.c}44` }}>
                  <div className="sp-font-mono" style={{ fontSize: 10, color: pill.c }}>{pill.k}</div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#eef6ff', marginTop: 2 }}>{pill.v}</div>
                </div>
              ))}
            </div>

            {/* Real Asset Loading Bar */}
            <div style={{ marginBottom: 15 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11, color: '#9ab0c9', marginBottom: 6, gap: 8, flexWrap: 'wrap' }}>
                <span>
                  {readyToEnter
                    ? 'ALL COMPRESSED 3D ASSETS READY (CACHED)'
                    : `${netProfile.slow ? 'PROGRESSIVE SLOW-NET STREAMING' : 'STREAMING COMPRESSED 3D CITY'}... (${loadState.item || 'initializing'})`}
                </span>
                <span style={{ color: '#00f5d4' }}>{readyToEnter ? '100%' : `${loadState.progress}%`}</span>
              </div>
              <div style={{ height: 7, borderRadius: 99, background: 'rgba(148,163,184,0.16)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${readyToEnter ? 100 : Math.max(8, loadState.progress)}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #00f5d4, #38bdf8)',
                    transition: 'width 0.2s ease',
                  }}
                />
              </div>
            </div>

            <div style={{ padding: '11px 14px', borderRadius: 12, background: 'rgba(5, 11, 22, 0.85)', border: '1px solid var(--border-soft)', marginBottom: 16, fontSize: 12, color: '#9ab0c9', display: 'grid', gap: 4 }}>
              <div><strong style={{ color: '#00f5d4' }}>Move:</strong> WASD &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Sprint:</strong> Shift &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Jump:</strong> Space &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Camera:</strong> Drag / Scroll / C</div>
              <div><strong style={{ color: '#00f5d4' }}>Interact:</strong> E &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Drive Car/Bike:</strong> F &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Portfolio Nav:</strong> N &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Map:</strong> M</div>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
              <button
                className="sp-btn sp-btn-primary"
                style={{ padding: '11px 20px', fontSize: 13 }}
                onClick={() => {
                  shadowAudio.init();
                  shadowAudio.resume();
                  setShowIntro(false);
                }}
              >
                <Gamepad2 size={16} /> {readyToEnter ? 'Enter 3D City: SHADOW PROTOCOL' : 'Enter World (Streaming Assets)'}
              </button>
              <button
                className="sp-btn sp-btn-amber"
                style={{ padding: '11px 16px', fontSize: 13 }}
                onClick={() => {
                  setShowIntro(false);
                  setMode('recruiter');
                }}
              >
                <UserCheck size={16} /> Recruiter Mode (Skip 3D)
              </button>
              <button
                className="sp-btn"
                style={{ padding: '11px 16px', fontSize: 13 }}
                onClick={() => setShowDirectory(true)}
              >
                <Layers size={15} /> Conventional Portfolio Nav
              </button>
              <button
                className="sp-btn"
                style={{ padding: '11px 16px', fontSize: 13 }}
                onClick={() => setShowAdmin(true)}
              >
                <ShieldCheck size={15} color="#00f5d4" /> Admin LinkedIn Sync
              </button>
            </div>

            {/* Quick Accessibility & Performance Presets */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border-soft)' }}>
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                <button
                  className="sp-btn"
                  style={{ padding: '5px 9px', fontSize: 10.5 }}
                  onClick={() =>
                    setGraphicsQuality((q) => {
                      const cur = normalizeQualityKey(q) || 'high';
                      const idx = QUALITY_ORDER.indexOf(cur);
                      return QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length];
                    })
                  }
                  title={QUALITY_PRESETS[normalizeQualityKey(graphicsQuality) || 'high']?.label}
                >
                  Graphics: {(normalizeQualityKey(graphicsQuality) || 'high').toUpperCase()}
                </button>
                <button
                  className={`sp-btn ${reducedMotion ? 'sp-btn-primary' : ''}`}
                  style={{ padding: '5px 9px', fontSize: 10.5 }}
                  onClick={() => setReducedMotion((v) => !v)}
                >
                  <Eye size={11} /> Reduced Motion
                </button>
                <button
                  className={`sp-btn ${highContrast ? 'sp-btn-primary' : ''}`}
                  style={{ padding: '5px 9px', fontSize: 10.5 }}
                  onClick={() => setHighContrast((v) => !v)}
                >
                  High Contrast
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#5b718a' }}>
                <Shield size={12} color="#00f5d4" /> Privacy-shielded verified credential vault
              </div>
            </div>
          </div>
        </div>
      )}
      <AdminDashboardModal open={showAdmin} onClose={() => setShowAdmin(false)} />
    </div>
  );
}
