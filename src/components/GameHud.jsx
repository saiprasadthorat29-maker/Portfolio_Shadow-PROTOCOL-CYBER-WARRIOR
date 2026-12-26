import React, { memo, useRef, useState } from 'react';
import {
  Activity,
  Car,
  CheckCircle2,
  Compass,
  Layers,
  Map as MapIcon,
  MapPin,
  Pause,
  Shield,
  ShieldCheck,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { BRANDING, MISSIONS } from '../data/portfolioData';
import { DISTRICTS } from '../data/districts';

const GameHud = memo(function GameHud({
  districts = DISTRICTS,
  telemetry,
  traffic,
  clockState,
  completedMissions,
  missionToast,
  cityNotice,
  perfStats,
  showPerf,
  audioMuted,
  onToggleAudio,
  onOpenAdmin,
  onOpenDirectory,
  onOpenMap,
  onOpenPause,
  onTeleport,
  onTriggerInteract,
  mobileInputRef,
  showTouchControls,
}) {
  const [sprintLocked, setSprintLocked] = useState(false);
  const joyBaseRef = useRef(null);
  const camTouchRef = useRef(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  const handleJoyTouch = (e) => {
    const touch = e.touches[0];
    if (!touch || !joyBaseRef.current) return;
    const rect = joyBaseRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 10;
    let dx = touch.clientX - cx;
    let dy = touch.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    if (mobileInputRef.current) {
      mobileInputRef.current.joyX = dx / maxR;
      mobileInputRef.current.joyY = dy / maxR;
    }
  };

  const resetJoy = () => {
    setJoyKnob({ x: 0, y: 0 });
    if (mobileInputRef.current) {
      mobileInputRef.current.joyX = 0;
      mobileInputRef.current.joyY = 0;
    }
  };

  const handleCamTouchStart = (e) => {
    const t = e.touches[0];
    if (!t) return;
    camTouchRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleCamTouchMove = (e) => {
    const t = e.touches[0];
    if (!t || !camTouchRef.current || !mobileInputRef.current) return;
    mobileInputRef.current.camDeltaX += t.clientX - camTouchRef.current.x;
    mobileInputRef.current.camDeltaY += t.clientY - camTouchRef.current.y;
    camTouchRef.current = { x: t.clientX, y: t.clientY };
  };

  const level = 1 + completedMissions.length;
  const activeMission =
    MISSIONS.find((m) => !completedMissions.includes(m.id)) || null;

  const formatHour = (h) => {
    const hh = Math.floor(h) % 24;
    const mm = Math.floor((h - Math.floor(h)) * 60);
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  };

  const mapCoord = (v) => ((v + 110) / 220) * 144 + 8;
  const px = mapCoord(telemetry.x || 0);
  const pz = mapCoord(telemetry.z || 0);
  const headingDeg = (-(telemetry.yaw || 0) * 180) / Math.PI;
  const nearby = telemetry.nearby;
  const missionPct = Math.round(((completedMissions?.length ?? 0) / MISSIONS.length) * 100);
  const staminaPct = Math.max(0, Math.min(100, Math.round(telemetry.stamina ?? 100)));

  return (
    <div className="sp-hud">
      {/* Top Row: Minimal GTA HUD */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, minWidth: 0 }}>
        {/* Top-Left: Player Status + Active Mission Objective */}
        <div className="sp-hud-left" style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 260, minWidth: 0 }}>
          <div className="sp-glass sp-interactive" style={{ padding: '9px 13px', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src={BRANDING.avatarUrl}
              alt={BRANDING.playerName}
              style={{ width: 40, height: 40, borderRadius: 9, objectFit: 'cover', border: '1.5px solid #00f5d4' }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="sp-font-display" style={{ fontSize: 11, fontWeight: 800, color: '#00f5d4' }}>
                  {BRANDING.playerCallsign}
                </span>
                <span className="sp-font-mono" style={{ fontSize: 10, color: '#fbbf24', fontWeight: 700 }}>
                  LVL {String(level).padStart(2, '0')}
                </span>
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#eef6ff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {BRANDING.playerName}
              </div>
              {/* Mission Sync & Live Cyber Stamina Bars */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }} title={`Mission Progress: ${missionPct}%`}>
                  <Shield size={10} color="#10b981" />
                  <div style={{ flex: 1, height: 4, borderRadius: 99, background: 'rgba(255,255,255,0.12)' }}>
                    <div
                      style={{
                        width: `${Math.max(8, missionPct)}%`,
                        height: '100%',
                        borderRadius: 99,
                        background: '#10b981',
                        transition: 'width 200ms ease',
                      }}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }} title={`Cyber Stamina: ${staminaPct}%`}>
                  <Zap size={10} color={staminaPct < 25 ? '#f59e0b' : '#38bdf8'} />
                  <div style={{ flex: 1, height: 4, borderRadius: 99, background: 'rgba(255,255,255,0.12)' }}>
                    <div
                      data-testid="hud-stamina-fill"
                      style={{
                        width: `${staminaPct}%`,
                        height: '100%',
                        borderRadius: 99,
                        background: staminaPct < 25 ? '#f59e0b' : '#38bdf8',
                        transition: 'width 100ms linear',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Active Mission Card */}
          <div className="sp-glass sp-interactive" style={{ padding: '9px 12px', borderRadius: 11 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="sp-font-mono" style={{ fontSize: 10, color: '#fbbf24', fontWeight: 700 }}>
                {activeMission ? activeMission.code : 'ALL MISSIONS COMPLETE'} ({completedMissions.length}/{MISSIONS.length})
              </span>
            </div>
            {activeMission ? (
              <>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#eef6ff', marginTop: 2 }}>
                  {activeMission.title}
                </div>
                <div className="sp-hide-mobile" style={{ fontSize: 11.5, color: '#9ab0c9', marginTop: 2 }}>
                  {activeMission.objective}
                </div>
                <button
                  className="sp-btn"
                  style={{ marginTop: 7, padding: '4px 9px', fontSize: 10.5 }}
                  onClick={() => onTeleport(activeMission.targetDistrictId)}
                >
                  Waypoint Warp
                </button>
              </>
            ) : (
              <div style={{ fontSize: 12, color: '#00f5d4', marginTop: 3 }}>
                City exploration complete — free roam unlocked!
              </div>
            )}
          </div>
        </div>

        {/* Center Top: District Location Indicator + Vehicle Speedometer */}
        <div className="sp-hide-mobile" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7, flexShrink: 1, minWidth: 0 }}>
          <div className="sp-glass" style={{ padding: '8px 14px', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap', lineHeight: 1.45 }}>
            <MapPin size={13} color="#00f5d4" style={{ flexShrink: 0 }} />
            <span className="sp-font-display" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.06em', display: 'inline-block' }}>
              {(telemetry.currentZone || 'Central Cyber Park').toUpperCase()}
            </span>
          </div>
          {telemetry.inVehicle && (
            <div className="sp-glass" style={{ padding: '5px 13px', borderRadius: 9, borderColor: telemetry.carFlying ? '#00f5d4' : 'rgba(0,245,212,0.5)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Car size={14} color="#00f5d4" />
              <span className="sp-font-mono" style={{ fontSize: 11.5, fontWeight: 700, color: '#00f5d4' }}>
                {telemetry.inVehicle === 'car'
                  ? telemetry.carFlying
                    ? `FLYING CAR • ALT ${telemetry.altitude || 0}M`
                    : 'CYBER SPORTS CAR'
                  : 'CARBON BIKE'}{' '}
                • {telemetry.speedKmh || 0} KM/H
              </span>
              {telemetry.inVehicle === 'car' && (
                <span className="sp-font-mono" style={{ fontSize: 10, color: telemetry.carFlying ? '#fbbf24' : '#38bdf8' }}>
                  {telemetry.carFlying ? '[Space] Up • [Q] Down • [V] Land' : '[V] Fly Mode'}
                </span>
              )}
              <span className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>[F] Exit</span>
            </div>
          )}
        </div>

        {/* Top-Right: Clock + Minimap + Map & Pause Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {showPerf && perfStats && (
              <div
                className="sp-glass sp-hide-mobile"
                data-testid="hud-perf-badge"
                style={{ padding: '6px 10px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: 11, color: perfStats.fps >= 45 ? '#00f5d4' : '#f59e0b' }}
              >
                <Activity size={13} /> {perfStats.fps} FPS ({perfStats.ms}ms)
              </div>
            )}
            <div className="sp-glass sp-hide-mobile" style={{ padding: '6px 10px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: 11 }}>
              <Sun size={13} color="#fbbf24" /> {formatHour(clockState?.hour ?? 15.5)}
            </div>
            <button
              className="sp-btn sp-interactive"
              style={{ padding: '7px 10px' }}
              onClick={onToggleAudio}
              title={audioMuted ? 'Unmute Environmental Audio' : 'Mute Environmental Audio'}
              aria-label={audioMuted ? 'Unmute Environmental Audio' : 'Mute Environmental Audio'}
            >
              {audioMuted ? <VolumeX size={14} color="#f59e0b" /> : <Volume2 size={14} color="#00f5d4" />}
            </button>
            <button className="sp-btn sp-interactive" style={{ padding: '6px 9px' }} onClick={onOpenAdmin} title="Admin LinkedIn & Resume Sync">
              <ShieldCheck size={13} color="#00f5d4" /> <span className="sp-hide-mobile">Admin</span>
            </button>
            <button className="sp-btn sp-interactive" style={{ padding: '6px 9px' }} onClick={onOpenDirectory} title="Conventional Portfolio Navigation [N]">
              <Layers size={13} color="#38bdf8" /> <span className="sp-hide-mobile">Portfolio</span>
            </button>
            <button className="sp-btn sp-interactive" style={{ padding: '6px 9px' }} onClick={onOpenMap} title="Open City Map [M]">
              <MapIcon size={13} /> <span className="sp-hide-mobile">Map [M]</span>
            </button>
            <button className="sp-btn sp-interactive" style={{ padding: '6px 9px' }} onClick={onOpenPause} title="Pause & Settings [Esc]">
              <Pause size={13} /> <span className="sp-hide-mobile">Pause</span>
            </button>
          </div>

          <div className="sp-glass sp-interactive sp-radar-card" style={{ padding: 8, borderRadius: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span className="sp-font-mono" style={{ fontSize: 9.5, color: '#00f5d4', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Compass size={10} /> CITY RADAR
              </span>
              <span className="sp-font-mono" style={{ fontSize: 9.5, color: '#9ab0c9' }}>
                {Math.round(telemetry.x || 0)},{Math.round(telemetry.z || 0)}
              </span>
            </div>
            <svg
              className="sp-radar-svg"
              viewBox="0 0 160 160"
              style={{ display: 'block', background: '#050a14', borderRadius: 9, border: '1px solid rgba(0,245,212,0.22)', cursor: 'pointer' }}
              onClick={onOpenMap}
            >
              {[0, -45, 45].map((rx) => (
                <line key={`v-${rx}`} x1={mapCoord(rx)} y1="8" x2={mapCoord(rx)} y2="152" stroke="rgba(148,163,184,0.24)" strokeWidth="5" />
              ))}
              {[0, -45, 45, -96, 96].map((rz) => (
                <line key={`h-${rz}`} x1="8" y1={mapCoord(rz)} x2="152" y2={mapCoord(rz)} stroke="rgba(148,163,184,0.24)" strokeWidth="5" />
              ))}
              {(traffic || []).map((t, idx) => (
                <circle key={idx} cx={mapCoord(t.x)} cy={mapCoord(t.z)} r="1.8" fill="#fbbf24" />
              ))}
              {districts.map((d) => (
                <circle key={d.id} cx={mapCoord(d.position[0])} cy={mapCoord(d.position[2])} r="4.5" fill={d.color} />
              ))}
              <g transform={`translate(${px}, ${pz}) rotate(${headingDeg})`}>
                <polygon points="0,-7 5,5.5 0,2.5 -5,5.5" fill="#00f5d4" stroke="#fff" strokeWidth="0.9" />
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* Mission Completion Toast */}
      {missionToast && (
        <div
          className="sp-glass"
          style={{
            position: 'fixed',
            top: 86,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '12px 22px',
            borderRadius: 12,
            borderColor: '#fbbf24',
            background: 'rgba(8, 14, 28, 0.94)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            zIndex: 25,
          }}
        >
          <Trophy size={20} color="#fbbf24" />
          <div>
            <div className="sp-font-mono" style={{ fontSize: 10.5, color: '#fbbf24' }}>
              {missionToast.code} COMPLETED
            </div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{missionToast.title}</div>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>{missionToast.reward}</div>
          </div>
          <CheckCircle2 size={18} color="#00f5d4" />
        </div>
      )}

      {/* Interior Station Interaction Notice */}
      {!missionToast && cityNotice && (
        <div
          className="sp-glass"
          style={{
            position: 'fixed',
            top: 86,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '10px 18px',
            borderRadius: 12,
            borderColor: cityNotice.color || '#00f5d4',
            background: 'rgba(8, 14, 28, 0.94)',
            maxWidth: 'min(92vw, 480px)',
            zIndex: 25,
          }}
        >
          <div className="sp-font-mono" style={{ fontSize: 10.5, color: cityNotice.color || '#00f5d4' }}>
            {cityNotice.name.toUpperCase()} // {cityNotice.stationLabel}
          </div>
          <div style={{ fontSize: 13, color: '#eef6ff', marginTop: 2 }}>{cityNotice.stationMessage}</div>
        </div>
      )}

      {/* Minimal Bottom Controls Hint (Desktop only, hidden when Touch Pad active) */}
      {!showTouchControls && (
        <div className="sp-hide-mobile" style={{ display: 'flex', justifyContent: 'center' }}>
          <div className="sp-glass sp-interactive" style={{ padding: '7px 16px', borderRadius: 99, display: 'flex', gap: 15, fontSize: 11, fontFamily: 'var(--font-mono)', color: '#9ab0c9' }}>
            <span><strong style={{ color: '#00f5d4' }}>WASD</strong> Move</span>
            <span><strong style={{ color: '#00f5d4' }}>Mouse</strong> Camera</span>
            <span><strong style={{ color: '#00f5d4' }}>C</strong> Zoom</span>
            <span><strong style={{ color: '#00f5d4' }}>Shift</strong> Sprint</span>
            <span><strong style={{ color: '#00f5d4' }}>Space</strong> Jump</span>
            <span><strong style={{ color: '#00f5d4' }}>E</strong> Interact</span>
            <span><strong style={{ color: '#00f5d4' }}>F</strong> Vehicle</span>
            <span><strong style={{ color: '#00f5d4' }}>N</strong> Portfolio</span>
            <span><strong style={{ color: '#00f5d4' }}>M</strong> Map</span>
            <span><strong style={{ color: '#00f5d4' }}>Esc</strong> Pause</span>
          </div>
        </div>
      )}

      {/* Proximity Interaction Prompt */}
      {nearby && (
        <button className="sp-interact-prompt" onClick={onTriggerInteract}>
          <span className="sp-keycap">{nearby.type === 'vehicle' ? 'F' : 'E'}</span>
          <span style={{ color: '#eef6ff' }}>
            {nearby.type === 'door'
              ? nearby.isInside
                ? `OPEN DOOR TO EXIT (${nearby.building.name.toUpperCase()})`
                : `OPEN DOOR — ${nearby.building.name.toUpperCase()}`
              : nearby.type === 'city-prop'
              ? `INTERACT: ${nearby.building.stationLabel}`
              : nearby.type === 'cert'
              ? `INSPECT CERTIFICATE: ${nearby.cert.title}`
              : nearby.type === 'vehicle'
              ? nearby.label
              : nearby.inside
              ? `ACCESS TERMINAL: ${nearby.district.name.toUpperCase()}`
              : `ENTER ${nearby.district.name.toUpperCase()}`}
          </span>
        </button>
      )}

      {/* Mobile Controls: Virtual Joystick + Touch-Drag Camera Zone + Action Buttons */}
      {showTouchControls && (
        <>
          <div
            className="sp-interactive"
            onTouchStart={handleCamTouchStart}
            onTouchMove={handleCamTouchMove}
            style={{
              position: 'fixed',
              right: 0,
              top: 180,
              width: '48vw',
              height: '45vh',
              zIndex: 12,
              touchAction: 'none',
            }}
            title="Touch drag to rotate camera"
          />
          <div className="sp-mobile-controls">
            <div
              ref={joyBaseRef}
              className="sp-interactive"
              onTouchStart={handleJoyTouch}
              onTouchMove={handleJoyTouch}
              onTouchEnd={resetJoy}
              onTouchCancel={resetJoy}
              style={{
                width: 112,
                height: 112,
                borderRadius: '50%',
                background: 'rgba(6, 14, 28, 0.72)',
                border: '2px solid rgba(0, 245, 212, 0.45)',
                position: 'relative',
                touchAction: 'none',
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: 'rgba(0, 245, 212, 0.85)',
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  transform: `translate(calc(-50% + ${joyKnob.x}px), calc(-50% + ${joyKnob.y}px))`,
                }}
              />
            </div>

            <div className="sp-interactive" style={{ display: 'flex', gap: 9, alignItems: 'center' }}>
              {telemetry.inVehicle === 'car' && (
                <button
                  className={`sp-btn ${telemetry.carFlying ? 'sp-btn-amber' : ''}`}
                  style={{ borderRadius: '50%', width: 50, height: 50, padding: 0, fontSize: 10 }}
                  onClick={() => {
                    if (mobileInputRef.current) mobileInputRef.current.flightToggleRequested = true;
                  }}
                >
                  {telemetry.carFlying ? 'LAND' : 'FLY'}
                </button>
              )}
              <button
                className={`sp-btn ${telemetry.inVehicle ? 'sp-btn-primary' : ''}`}
                style={{ borderRadius: '50%', width: 50, height: 50, padding: 0, fontSize: 10 }}
                onClick={() => {
                  if (mobileInputRef.current) mobileInputRef.current.vehicleToggleRequested = true;
                }}
              >
                VEH
              </button>
              <button
                className={`sp-btn ${sprintLocked ? 'sp-btn-primary' : ''}`}
                style={{ borderRadius: '50%', width: 50, height: 50, padding: 0, fontSize: 10 }}
                onClick={() => {
                  const next = !sprintLocked;
                  setSprintLocked(next);
                  if (mobileInputRef.current) mobileInputRef.current.sprint = next;
                }}
              >
                RUN
              </button>
              <button
                className="sp-btn"
                style={{ borderRadius: '50%', width: 50, height: 50, padding: 0, fontSize: 10 }}
                onTouchStart={() => {
                  if (mobileInputRef.current) mobileInputRef.current.jump = true;
                }}
                onTouchEnd={() => {
                  if (mobileInputRef.current) mobileInputRef.current.jump = false;
                }}
                onClick={() => {
                  if (mobileInputRef.current) mobileInputRef.current.jumpRequested = true;
                }}
              >
                {telemetry.carFlying ? 'UP' : 'JMP'}
              </button>
              {telemetry.carFlying && (
                <button
                  className="sp-btn"
                  style={{ borderRadius: '50%', width: 50, height: 50, padding: 0, fontSize: 10 }}
                  onTouchStart={() => {
                    if (mobileInputRef.current) mobileInputRef.current.descend = true;
                  }}
                  onTouchEnd={() => {
                    if (mobileInputRef.current) mobileInputRef.current.descend = false;
                  }}
                >
                  DN
                </button>
              )}
              <button
                className="sp-btn sp-btn-primary"
                style={{ borderRadius: '50%', width: 58, height: 58, padding: 0, fontWeight: 800 }}
                onClick={onTriggerInteract}
              >
                ACT
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
});

export default GameHud;
