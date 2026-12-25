import React, { useRef, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  Circle,
  Compass,
  Gamepad2,
  Layers,
  MapPin,
  Navigation,
  UserCheck,
} from 'lucide-react';
import { BRANDING, CERTIFICATION_CATEGORIES } from '../data/districtsHelper';
import { DISTRICTS } from '../data/districts';

export default function GameHud({
  telemetry,
  visitedDistricts,
  inspectedCertCount,
  activeFloorCategory,
  onSelectFloorCategory,
  onTeleport,
  onTriggerInteract,
  onEnterRecruiterMode,
  mobileInputRef,
  showTouchControls,
  onToggleTouchControls,
}) {
  const [showMissions, setShowMissions] = useState(true);
  const [sprintLocked, setSprintLocked] = useState(false);
  const joyBaseRef = useRef(null);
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

  // Map world coordinates [-95..95] onto 160x160 minimap
  const mapCoord = (val) => ((val + 95) / 190) * 150 + 5;
  const px = mapCoord(telemetry.x);
  const pz = mapCoord(telemetry.z);
  const headingDeg = (-telemetry.yaw * 180) / Math.PI;

  const nearby = telemetry.nearby;

  return (
    <div className="sp-hud">
      {/* Top Row: Left Identity + Missions | Center Zone Pill | Right Minimap + Mode Switch */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        {/* Left Identity & Objectives */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 330 }}>
          <div className="sp-glass sp-interactive" style={{ padding: '10px 14px', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 11 }}>
            <img
              src={BRANDING.avatarUrl}
              alt={BRANDING.playerName}
              style={{ width: 42, height: 42, borderRadius: 10, objectFit: 'cover', border: '1px solid #00f5d4' }}
            />
            <div style={{ minWidth: 0 }}>
              <div className="sp-font-display" style={{ fontSize: 12.5, fontWeight: 800, color: '#00f5d4', letterSpacing: '0.07em' }}>
                {BRANDING.cityName}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#eef6ff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {BRANDING.playerName}
              </div>
              <div className="sp-font-mono" style={{ fontSize: 10, color: '#9ab0c9' }}>
                {BRANDING.playerCallsign} • {visitedDistricts.length}/{DISTRICTS.length} DISTRICTS • {inspectedCertCount} CERTS
              </div>
            </div>
          </div>

          {/* Certification Hall Courtyard Floor Switcher */}
          <div className="sp-glass sp-interactive sp-hide-mobile" style={{ padding: '8px 12px', borderRadius: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
              <span className="sp-font-mono" style={{ fontSize: 10, color: '#00f5d4', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Layers size={11} /> CERT HALL COURTYARD FLOOR
              </span>
            </div>
            <select
              value={activeFloorCategory}
              onChange={(e) => onSelectFloorCategory(e.target.value)}
              style={{
                width: '100%',
                background: '#050b16',
                color: '#eef6ff',
                border: '1px solid rgba(0, 245, 212, 0.35)',
                borderRadius: 6,
                padding: '6px 8px',
                fontSize: 11.5,
                fontFamily: 'var(--font-mono)',
              }}
            >
              {CERTIFICATION_CATEGORIES.map((c, idx) => (
                <option key={c} value={c}>
                  F{String(idx + 1).padStart(2, '0')} — {c}
                </option>
              ))}
            </select>
          </div>

          {/* Mission Objectives */}
          <div className="sp-glass sp-interactive sp-hide-mobile" style={{ padding: '10px 12px', borderRadius: 12 }}>
            <button
              onClick={() => setShowMissions((v) => !v)}
              style={{
                background: 'none',
                border: 'none',
                color: '#fbbf24',
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>MISSION OBJECTIVES ({visitedDistricts.length}/9)</span>
              <span>{showMissions ? '▾' : '▸'}</span>
            </button>
            {showMissions && (
              <div style={{ marginTop: 8, display: 'grid', gap: 5, maxHeight: 170, overflowY: 'auto' }}>
                {DISTRICTS.map((d) => {
                  const done = visitedDistricts.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      onClick={() => onTeleport(d.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: '2px 0',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        textAlign: 'left',
                        color: done ? '#00f5d4' : '#cbd5e1',
                        fontSize: 11.5,
                      }}
                      title="Click to fast-travel to district"
                    >
                      {done ? <CheckCircle2 size={13} color="#00f5d4" /> : <Circle size={13} color="#5b718a" />}
                      <span style={{ textDecoration: done ? 'line-through' : 'none', opacity: done ? 0.78 : 1 }}>
                        [{d.hotkey}] {d.shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Center Top: GTA District Banner + Speedometer */}
        <div className="sp-hide-mobile" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <div className="sp-glass" style={{ padding: '7px 16px', borderRadius: 99, display: 'flex', alignItems: 'center', gap: 8 }}>
            <MapPin size={13} color="#00f5d4" />
            <span className="sp-font-display" style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.09em', color: '#eef6ff' }}>
              {(telemetry.currentZone || 'Quantum Plaza').toUpperCase()}
            </span>
          </div>

          {telemetry.inVehicle && (
            <div
              className="sp-glass"
              style={{
                padding: '6px 14px',
                borderRadius: 10,
                borderColor: 'rgba(0, 245, 212, 0.5)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Bike size={14} color="#00f5d4" />
              <span className="sp-font-mono" style={{ fontSize: 12, fontWeight: 700, color: '#00f5d4' }}>
                SHADOW INTERCEPTOR • {telemetry.speedKmh || 0} KM/H
              </span>
              <span className="sp-font-mono" style={{ fontSize: 10.5, color: '#9ab0c9' }}>[F] Exit</span>
            </div>
          )}
        </div>

        {/* Right: Mode Controls + GTA Street Radar Minimap */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button className="sp-btn sp-interactive sp-btn-amber" onClick={onToggleTouchControls} title="Toggle mobile controls">
              <Gamepad2 size={14} /> <span className="sp-hide-mobile">{showTouchControls ? 'Hide Pad' : 'Touch Pad'}</span>
            </button>
            <button className="sp-btn sp-btn-primary sp-interactive" onClick={onEnterRecruiterMode}>
              <UserCheck size={14} /> Recruiter Mode
            </button>
          </div>

          {/* GTA Street Radar */}
          <div className="sp-glass sp-interactive" style={{ padding: 10, borderRadius: 14, width: 184 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span className="sp-font-mono" style={{ fontSize: 10, color: '#00f5d4', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Compass size={11} /> GTA STREET RADAR
              </span>
              <span className="sp-font-mono" style={{ fontSize: 9.5, color: '#9ab0c9' }}>
                {Math.round(telemetry.x)},{Math.round(telemetry.z)}
              </span>
            </div>
            <svg width="160" height="160" viewBox="0 0 160 160" style={{ background: '#040914', borderRadius: 10, border: '1px solid rgba(0,245,212,0.28)' }}>
              {/* Asphalt Street Grid Lines */}
              <line x1={mapCoord(0)} y1="5" x2={mapCoord(0)} y2="155" stroke="rgba(148,163,184,0.24)" strokeWidth="6" />
              <line x1={mapCoord(-32)} y1="10" x2={mapCoord(-32)} y2="150" stroke="rgba(148,163,184,0.18)" strokeWidth="4" />
              <line x1={mapCoord(32)} y1="10" x2={mapCoord(32)} y2="150" stroke="rgba(148,163,184,0.18)" strokeWidth="4" />
              <line x1="10" y1={mapCoord(-18)} x2="150" y2={mapCoord(-18)} stroke="rgba(148,163,184,0.22)" strokeWidth="5" />
              <line x1="10" y1={mapCoord(26)} x2="150" y2={mapCoord(26)} stroke="rgba(148,163,184,0.22)" strokeWidth="5" />
              <line x1="12" y1={mapCoord(-68)} x2="148" y2={mapCoord(-68)} stroke="rgba(148,163,184,0.16)" strokeWidth="4" />
              <line x1="12" y1={mapCoord(68)} x2="148" y2={mapCoord(68)} stroke="rgba(148,163,184,0.16)" strokeWidth="4" />

              {/* Moving Traffic Blips */}
              {(telemetry.traffic || []).map((t, idx) => (
                <circle key={idx} cx={mapCoord(t.x)} cy={mapCoord(t.z)} r="1.8" fill="#fbbf24" opacity="0.85" />
              ))}

              {/* District Dots (clickable to teleport) */}
              {DISTRICTS.map((d) => {
                const dx = mapCoord(d.position[0]);
                const dz = mapCoord(d.position[2]);
                return (
                  <g key={d.id} style={{ cursor: 'pointer' }} onClick={() => onTeleport(d.id)}>
                    <circle cx={dx} cy={dz} r="5.5" fill={d.color} opacity="0.92" />
                    <text x={dx} y={dz - 7} fontSize="6.5" fill="#e2e8f0" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                      {d.hotkey}
                    </text>
                  </g>
                );
              })}

              {/* Player Arrow */}
              <g transform={`translate(${px}, ${pz}) rotate(${headingDeg})`}>
                <polygon points="0,-7.5 5.2,6 0,3 -5.2,6" fill="#00f5d4" stroke="#ffffff" strokeWidth="0.9" />
              </g>
            </svg>
            <div className="sp-font-mono" style={{ fontSize: 9.5, color: '#5b718a', marginTop: 5, textAlign: 'center' }}>
              Click radar dot or press 1–9 to warp
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Controls Hint Bar (Desktop — hidden when Touch Pad is active so controls never overlap) */}
      {!showTouchControls && (
        <div className="sp-hide-mobile" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
          <div className="sp-glass sp-interactive" style={{ padding: '8px 14px', borderRadius: 10, display: 'flex', gap: 13, flexWrap: 'wrap', fontSize: 11.5, fontFamily: 'var(--font-mono)', color: '#9ab0c9' }}>
            <span><strong style={{ color: '#00f5d4' }}>WASD</strong> Move/Drive</span>
            <span><strong style={{ color: '#00f5d4' }}>Drag / Dbl-Click</strong> Camera</span>
            <span><strong style={{ color: '#00f5d4' }}>Shift</strong> Sprint/Nitro</span>
            <span><strong style={{ color: '#00f5d4' }}>Space</strong> Jump</span>
            <span><strong style={{ color: '#00f5d4' }}>E</strong> Interact</span>
            <span><strong style={{ color: '#00f5d4' }}>F</strong> Cyber-Bike</span>
            <span><strong style={{ color: '#00f5d4' }}>1–9</strong> Warp</span>
          </div>

          {/* Fast Travel Strip */}
          <div className="sp-glass sp-interactive" style={{ padding: '6px 10px', borderRadius: 10, display: 'flex', gap: 5, flexWrap: 'wrap', maxWidth: 620 }}>
            {DISTRICTS.map((d) => (
              <button
                key={d.id}
                onClick={() => onTeleport(d.id)}
                className="sp-btn"
                style={{ padding: '5px 9px', fontSize: 10.5, borderColor: `${d.color}55` }}
                title={`Warp to ${d.name}`}
              >
                <Navigation size={10} color={d.color} /> {d.shortName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Proximity Interaction Prompt */}
      {nearby && (
        <button className="sp-interact-prompt" onClick={onTriggerInteract}>
          <span className="sp-keycap">{nearby.type === 'bike' ? 'F' : 'E'}</span>
          <span style={{ color: '#eef6ff' }}>
            {nearby.type === 'cert'
              ? `INSPECT HOLOGRAM: ${nearby.cert.title}`
              : nearby.type === 'bike'
              ? 'RIDE SHADOW INTERCEPTOR (CYBER-BIKE)'
              : `ENTER ${nearby.district.name.toUpperCase()}`}
          </span>
        </button>
      )}

      {/* Mobile Touch Controls */}
      {showTouchControls && (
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
                boxShadow: '0 0 16px rgba(0, 245, 212, 0.6)',
              }}
            />
          </div>

          <div className="sp-interactive" style={{ display: 'flex', gap: 9, alignItems: 'center' }}>
            <button
              className={`sp-btn ${telemetry.inVehicle ? 'sp-btn-primary' : ''}`}
              style={{ borderRadius: '50%', width: 52, height: 52, padding: 0, fontSize: 10.5 }}
              onClick={() => {
                if (mobileInputRef.current) mobileInputRef.current.vehicleToggleRequested = true;
              }}
            >
              BIKE
            </button>
            <button
              className={`sp-btn ${sprintLocked ? 'sp-btn-primary' : ''}`}
              style={{ borderRadius: '50%', width: 52, height: 52, padding: 0, fontSize: 10.5 }}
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
              style={{ borderRadius: '50%', width: 52, height: 52, padding: 0, fontSize: 10.5 }}
              onClick={() => {
                if (mobileInputRef.current) mobileInputRef.current.jumpRequested = true;
              }}
            >
              JMP
            </button>
            <button
              className="sp-btn sp-btn-primary"
              style={{ borderRadius: '50%', width: 60, height: 60, padding: 0, fontWeight: 800 }}
              onClick={onTriggerInteract}
            >
              ACT
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
