import React from 'react';
import { CheckCircle2, MapPin, Navigation, X } from 'lucide-react';
import { DISTRICTS } from '../data/districts';
import { MISSIONS } from '../data/portfolioData';

export default function CityMapModal({
  open,
  districts = DISTRICTS,
  customBuildings = [],
  telemetry,
  completedMissions,
  onTeleport,
  onClose,
}) {
  if (!open) return null;

  const mapCoord = (v) => ((v + 110) / 220) * 420 + 20;

  return (
    <div className="sp-modal-overlay" onClick={onClose}>
      <div className="sp-modal-box sp-glass" style={{ maxWidth: 960 }} onClick={(e) => e.stopPropagation()}>
        <div className="sp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <MapPin size={20} color="#00f5d4" />
            <div>
              <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>
                SHADOW PROTOCOL // TACTICAL CITY GPS
              </div>
              <h2 className="sp-font-display" style={{ fontSize: 18, fontWeight: 800 }}>
                OPEN-WORLD CITY MAP & FAST TRAVEL
              </h2>
            </div>
          </div>
          <button className="sp-btn" onClick={onClose}>
            <X size={16} /> CLOSE [M / ESC]
          </button>
        </div>

        <div className="sp-modal-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
          {/* Interactive SVG City Map */}
          <div style={{ background: '#040812', borderRadius: 14, padding: 14, border: '1px solid rgba(0,245,212,0.25)', display: 'flex', justifyContent: 'center' }}>
            <svg width="100%" viewBox="0 0 460 460" style={{ maxWidth: 440 }}>
              {/* City Blocks */}
              <rect x="20" y="20" width="420" height="420" rx="12" fill="#080f1e" />
              {/* Park */}
              <rect x={mapCoord(-18)} y={mapCoord(-18)} width="68" height="68" rx="8" fill="#143a29" opacity="0.7" />
              {/* Road Grid */}
              {[0, -45, 45].map((rx) => (
                <line key={`v-${rx}`} x1={mapCoord(rx)} y1="22" x2={mapCoord(rx)} y2="438" stroke="#1e293b" strokeWidth="14" />
              ))}
              {[0, -45, 45, -96, 96].map((rz) => (
                <line key={`h-${rz}`} x1="22" y1={mapCoord(rz)} x2="438" y2={mapCoord(rz)} stroke="#1e293b" strokeWidth="14" />
              ))}

              {/* Buildings */}
              {districts.map((d) => {
                const dx = mapCoord(d.position[0]);
                const dz = mapCoord(d.position[2]);
                return (
                  <g
                    key={d.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      onTeleport(d.id);
                      onClose();
                    }}
                  >
                    <circle cx={dx} cy={dz} r="13" fill={d.color} opacity="0.22" />
                    <circle cx={dx} cy={dz} r="7" fill={d.color} stroke="#040812" strokeWidth="2" />
                    <text x={dx} y={dz - 12} fontSize="9.5" fontWeight="700" fill="#f8fafc" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                      [{d.hotkey}] {d.shortName}
                    </text>
                  </g>
                );
              })}

              {/* Custom Admin Buildings */}
              {customBuildings.map((b) => {
                const bx = mapCoord(b.position[0]);
                const bz = mapCoord(b.position[2]);
                return (
                  <g
                    key={b.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      onTeleport(b.id);
                      onClose();
                    }}
                  >
                    <rect x={bx - 6} y={bz - 6} width="12" height="12" rx="3" fill={b.color} stroke="#040812" strokeWidth="1.5" />
                    <text x={bx} y={bz - 10} fontSize="8.5" fontWeight="700" fill={b.color} textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                      [+] {b.shortName}
                    </text>
                  </g>
                );
              })}

              {/* Player Location */}
              <g transform={`translate(${mapCoord(telemetry.x)}, ${mapCoord(telemetry.z)}) rotate(${(-telemetry.yaw * 180) / Math.PI})`}>
                <polygon points="0,-10 7,8 0,4 -7,8" fill="#00f5d4" stroke="#ffffff" strokeWidth="1.2" />
              </g>
            </svg>
          </div>

          {/* District & Mission Directory */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="sp-font-mono" style={{ fontSize: 11.5, color: '#fbbf24' }}>
              CLICK ANY LOCATION TO FAST-TRAVEL
            </div>
            {districts.map((d) => {
              const mission = MISSIONS.find((m) => m.targetDistrictId === d.id);
              const done = mission && completedMissions.includes(mission.id);
              return (
                <button
                  key={d.id}
                  onClick={() => {
                    onTeleport(d.id);
                    onClose();
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(11, 18, 34, 0.9)',
                    border: `1px solid ${d.color}44`,
                    color: '#eef6ff',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div className="sp-font-mono" style={{ fontSize: 10.5, color: d.color }}>
                      [{d.hotkey}] {d.missionCode} {done ? '• COMPLETED' : ''}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{d.name}</div>
                    <div style={{ fontSize: 11.5, color: '#9ab0c9' }}>{d.subtitle}</div>
                  </div>
                  {done ? <CheckCircle2 size={16} color="#00f5d4" /> : <Navigation size={15} color={d.color} />}
                </button>
              );
            })}
            {customBuildings.map((b) => (
              <button
                key={b.id}
                onClick={() => {
                  onTeleport(b.id);
                  onClose();
                }}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(11, 18, 34, 0.9)',
                  border: `1px solid ${b.color}44`,
                  color: '#eef6ff',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div>
                  <div className="sp-font-mono" style={{ fontSize: 10.5, color: b.color }}>
                    [CUSTOM] {b.style?.toUpperCase()}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{b.name}</div>
                  <div style={{ fontSize: 11.5, color: '#9ab0c9' }}>{b.subtitle}</div>
                </div>
                <Navigation size={15} color={b.color} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
