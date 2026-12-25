import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Gamepad2, Shield, UserCheck } from 'lucide-react';
import initialCertificates from './data/certificates.json';
import assetAudit from './data/assetAudit.json';
import { BRANDING, CERTIFICATION_CATEGORIES, MISSIONS } from './data/portfolioData';
import { DISTRICTS } from './data/districts';
import OpenWorldCanvas from './world/OpenWorldCanvas';
import { shadowAudio } from './world/audioEngine';
import GameHud from './components/GameHud';
import DistrictModal from './components/DistrictModal';
import CertificateViewerModal from './components/CertificateViewerModal';
import CityMapModal from './components/CityMapModal';
import PauseSettingsModal from './components/PauseSettingsModal';
import RecruiterModeView from './components/RecruiterModeView';

const CAT_STORAGE_KEY = 'shadow_protocol_category_overrides_v1';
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
  const [mode, setMode] = useState('world'); // 'world' | 'recruiter'
  const [showIntro, setShowIntro] = useState(true);
  const [loadState, setLoadState] = useState({ active: true, progress: 0, item: '' });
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
  const [showMap, setShowMap] = useState(false);
  const [showPause, setShowPause] = useState(false);

  const savedInitial = useMemo(() => readSavedState(), []);

  // World Settings (persisted)
  const [timeMode, setTimeMode] = useState(() => savedInitial.timeMode || 'cycle');
  const [graphicsQuality, setGraphicsQuality] = useState(() => savedInitial.graphicsQuality || 'high');
  const [cameraSensitivity, setCameraSensitivity] = useState(() =>
    typeof savedInitial.cameraSensitivity === 'number' ? savedInitial.cameraSensitivity : 1.0
  );
  const [audioMuted, setAudioMuted] = useState(() => Boolean(savedInitial.audioMuted));
  const [showPerf, setShowPerf] = useState(() => Boolean(savedInitial.showPerf));
  const [perfStats, setPerfStats] = useState(null);
  const [showTouchControls, setShowTouchControls] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 860 : false
  );

  // Mission Tracking & Saved Spawn Position
  const [completedMissions, setCompletedMissions] = useState(() =>
    Array.isArray(savedInitial.completedMissions) ? savedInitial.completedMissions : []
  );
  const [missionToast, setMissionToast] = useState(null);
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

  const certificates = useMemo(() => {
    return initialCertificates.map((c) =>
      categoryOverrides[c.id] ? { ...c, category: categoryOverrides[c.id] } : c
    );
  }, [categoryOverrides]);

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
          cameraSensitivity,
          audioMuted,
          showPerf,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [completedMissions, timeMode, graphicsQuality, cameraSensitivity, audioMuted, showPerf]);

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
      localStorage.removeItem(CAT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setCompletedMissions([]);
    setCategoryOverrides({});
    setInitialPlayerPos([0, 1.5, 8]);
    setTimeMode('cycle');
    setGraphicsQuality('high');
    setCameraSensitivity(1.0);
    setAudioMuted(false);
    setShowPerf(false);
    setShowPause(false);
  }, []);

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

  const handleOpenDistrict = useCallback(
    (district) => {
      setActiveDistrict(district);
      completeMissionByDistrict(district.id);
    },
    [completeMissionByDistrict]
  );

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

  // Global keys: Escape (close modals or toggle Pause), M (toggle Map), 1-8 (fast travel)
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
        if (showMap) {
          setShowMap(false);
          return;
        }
        if (!showIntro && mode === 'world') {
          setShowPause((v) => !v);
        }
        return;
      }
      if (mode === 'world' && !showIntro && !activeCert && !activeDistrict && !showPause) {
        if (e.code === 'KeyM') {
          setShowMap((v) => !v);
          return;
        }
        if (!showMap) {
          const matched = DISTRICTS.find((d) => d.hotkey === e.key);
          if (matched) handleTeleport(matched.id);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeCert, activeDistrict, showMap, showPause, showIntro, mode, handleTeleport]);

  const paused =
    mode !== 'world' ||
    Boolean(activeDistrict) ||
    Boolean(activeCert) ||
    showMap ||
    showPause ||
    showIntro;

  const readyToEnter = !loadState.active || loadState.progress >= 100;

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {mode === 'world' && (
        <>
          <OpenWorldCanvas
            certificates={certificates}
            activeFloorCategory={activeFloorCategory}
            paused={paused}
            timeMode={timeMode}
            graphicsQuality={graphicsQuality}
            cameraSensitivity={cameraSensitivity}
            initialPlayerPos={initialPlayerPos}
            teleportRequest={teleportRequest}
            onTeleportHandled={() => setTeleportRequest(null)}
            onTelemetry={setTelemetry}
            onTrafficTelemetry={setTrafficTelemetry}
            onClockTick={setClockState}
            onPerfSample={setPerfStats}
            onOpenDistrict={handleOpenDistrict}
            onOpenCert={handleOpenCert}
            onLoadingProgress={setLoadState}
            mobileInputRef={mobileInputRef}
          />

          <GameHud
            telemetry={telemetry}
            traffic={trafficTelemetry}
            clockState={clockState}
            completedMissions={completedMissions}
            missionToast={missionToast}
            perfStats={perfStats}
            showPerf={showPerf}
            audioMuted={audioMuted}
            onToggleAudio={handleToggleAudio}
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
        cameraSensitivity={cameraSensitivity}
        onChangeSensitivity={setCameraSensitivity}
        showTouchControls={showTouchControls}
        onToggleTouchControls={() => setShowTouchControls((v) => !v)}
        audioMuted={audioMuted}
        onToggleAudio={handleToggleAudio}
        showPerf={showPerf}
        onTogglePerf={() => setShowPerf((v) => !v)}
        onResetProgress={handleResetProgress}
        onEnterRecruiterMode={() => {
          setShowPause(false);
          setMode('recruiter');
        }}
        onResume={() => setShowPause(false)}
      />

      {/* Real Asset Loading Screen & Launch Overlay */}
      {showIntro && mode === 'world' && (
        <div className="sp-modal-overlay" style={{ zIndex: 50 }}>
          <div className="sp-glass" style={{ maxWidth: 660, width: '100%', padding: 30, borderRadius: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 15, marginBottom: 18 }}>
              <img
                src={BRANDING.avatarUrl}
                alt={BRANDING.playerName}
                style={{ width: 66, height: 66, borderRadius: 14, objectFit: 'cover', border: '2px solid #00f5d4' }}
              />
              <div>
                <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#00f5d4', letterSpacing: '0.1em' }}>
                  {BRANDING.playerCallsign} // {BRANDING.tagline}
                </div>
                <h1 className="sp-font-display" style={{ fontSize: 28, fontWeight: 900, letterSpacing: '0.04em' }}>
                  {BRANDING.cityName}
                </h1>
                <div style={{ fontSize: 14, color: '#9ab0c9' }}>
                  {BRANDING.playerName} • {BRANDING.university}
                </div>
              </div>
            </div>

            <p style={{ fontSize: 14.5, color: '#cbd5e1', lineHeight: 1.65, marginBottom: 16 }}>
              Enter an open-world 3D city powered by React Three Fiber &amp; Rapier physics featuring rigged characters, driveable GLB vehicles, live traffic &amp; day/night cycles, 6 career missions, and <strong>{certificates.length} verified certificates</strong>.
            </p>

            {/* Real Asset Loading Bar */}
            <div style={{ marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11, color: '#9ab0c9', marginBottom: 6 }}>
                <span>{readyToEnter ? 'ALL 3D ASSETS & GLB MODELS READY' : `LOADING 3D WORLD ASSETS... (${loadState.item || 'models'})`}</span>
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

            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(5, 11, 22, 0.85)', border: '1px solid var(--border-soft)', marginBottom: 20, fontSize: 12.5, color: '#9ab0c9', display: 'grid', gap: 5 }}>
              <div><strong style={{ color: '#00f5d4' }}>Move:</strong> WASD &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Sprint:</strong> Shift &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Jump:</strong> Space &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Camera:</strong> Drag / Dbl-Click</div>
              <div><strong style={{ color: '#00f5d4' }}>Interact:</strong> E &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Drive Car/Bike:</strong> F &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Map:</strong> M &nbsp;|&nbsp; <strong style={{ color: '#00f5d4' }}>Pause:</strong> Esc</div>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button
                className="sp-btn sp-btn-primary"
                style={{ padding: '12px 22px', fontSize: 13 }}
                onClick={() => {
                  shadowAudio.init();
                  shadowAudio.resume();
                  setShowIntro(false);
                }}
              >
                <Gamepad2 size={16} /> {readyToEnter ? 'Enter SHADOW PROTOCOL' : 'Enter World (Streaming Assets)'}
              </button>
              <button
                className="sp-btn"
                style={{ padding: '12px 18px', fontSize: 13 }}
                onClick={() => {
                  setShowIntro(false);
                  setMode('recruiter');
                }}
              >
                <UserCheck size={16} /> Recruiter Summary Mode
              </button>
            </div>

            <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: '#5b718a' }}>
              <Shield size={13} color="#00f5d4" /> Privacy-shielded verified credential vault • {BRANDING.cityName}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
