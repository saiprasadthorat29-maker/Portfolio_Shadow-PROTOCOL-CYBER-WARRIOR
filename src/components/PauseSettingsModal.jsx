import React from 'react';
import {
  Activity,
  Eye,
  Gamepad2,
  Layers,
  Monitor,
  Play,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sun,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { QUALITY_ORDER, QUALITY_PRESETS, normalizeQualityKey } from '../world/qualityConfig';

export default function PauseSettingsModal({
  open,
  timeMode,
  onChangeTimeMode,
  graphicsQuality,
  onChangeGraphicsQuality,
  adaptiveQuality,
  onToggleAdaptiveQuality,
  cameraSensitivity,
  onChangeSensitivity,
  showTouchControls,
  onToggleTouchControls,
  audioMuted,
  onToggleAudio,
  showPerf,
  onTogglePerf,
  reducedMotion,
  onToggleReducedMotion,
  highContrast,
  onToggleHighContrast,
  largeText,
  onToggleLargeText,
  onOpenDirectory,
  onOpenAdmin,
  onResetProgress,
  onEnterRecruiterMode,
  onResume,
}) {
  if (!open) return null;

  return (
    <div className="sp-modal-overlay" onClick={onResume}>
      <div className="sp-modal-box sp-glass" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="sp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sliders size={19} color="#00f5d4" />
            <div>
              <div className="sp-font-mono" style={{ fontSize: 11, color: '#00f5d4' }}>
                SHADOW PROTOCOL // SYSTEM MENU
              </div>
              <h2 className="sp-font-display" style={{ fontSize: 18, fontWeight: 800 }}>
                PAUSE & WORLD SETTINGS
              </h2>
            </div>
          </div>
          <button className="sp-btn sp-btn-primary" onClick={onResume}>
            <Play size={14} /> RESUME [ESC]
          </button>
        </div>

        <div className="sp-modal-body" style={{ display: 'grid', gap: 18 }}>
          {/* Time of Day */}
          <div style={{ padding: 14, borderRadius: 12, background: 'rgba(10,17,32,0.9)', border: '1px solid var(--border-soft)' }}>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#fbbf24', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sun size={13} /> DAY / NIGHT CYCLE
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[
                { id: 'cycle', label: 'Live Cycle' },
                { id: 'day', label: 'Daylight' },
                { id: 'sunset', label: 'Golden Sunset' },
                { id: 'night', label: 'Cyber Night' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  className={`sp-btn ${timeMode === opt.id ? 'sp-btn-primary' : ''}`}
                  onClick={() => onChangeTimeMode(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Graphics Quality */}
          <div style={{ padding: 14, borderRadius: 12, background: 'rgba(10,17,32,0.9)', border: '1px solid var(--border-soft)', display: 'grid', gap: 10 }}>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Monitor size={13} /> ADAPTIVE GRAPHICS QUALITY (LOW • MEDIUM • HIGH • ULTRA)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
              {QUALITY_ORDER.map((qId) => {
                const preset = QUALITY_PRESETS[qId];
                const active = (normalizeQualityKey(graphicsQuality) || 'high') === qId;
                return (
                  <button
                    key={qId}
                    className={`sp-btn ${active ? 'sp-btn-primary' : ''}`}
                    onClick={() => onChangeGraphicsQuality(qId)}
                    title={preset.label}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: 11.5, color: '#9ab0c9' }}>
              Active preset: <strong style={{ color: '#00f5d4' }}>{(QUALITY_PRESETS[normalizeQualityKey(graphicsQuality) || 'high']).label}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <span style={{ fontSize: 12.5, color: '#cbd5e1' }}>Auto-scale quality on FPS drop (&lt; 34 FPS)</span>
              <button className={`sp-btn ${adaptiveQuality ? 'sp-btn-primary' : ''}`} onClick={onToggleAdaptiveQuality}>
                {adaptiveQuality ? 'Auto-Scale ON' : 'Auto-Scale OFF'}
              </button>
            </div>
          </div>

          {/* Camera Sensitivity & Touch Controls */}
          <div style={{ padding: 14, borderRadius: 12, background: 'rgba(10,17,32,0.9)', border: '1px solid var(--border-soft)', display: 'grid', gap: 12 }}>
            <div>
              <div className="sp-font-mono" style={{ fontSize: 11, color: '#9ab0c9', marginBottom: 6 }}>
                CAMERA SENSITIVITY: {cameraSensitivity.toFixed(1)}x
              </div>
              <input
                type="range"
                min="0.4"
                max="2.0"
                step="0.1"
                value={cameraSensitivity}
                onChange={(e) => onChangeSensitivity(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: '#00f5d4' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <span style={{ fontSize: 13.5, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 7 }}>
                <Gamepad2 size={15} color="#00f5d4" /> Mobile Touch Joystick &amp; Controls
              </span>
              <button className={`sp-btn ${showTouchControls ? 'sp-btn-primary' : ''}`} onClick={onToggleTouchControls}>
                {showTouchControls ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <span style={{ fontSize: 13.5, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 7 }}>
                {audioMuted ? <VolumeX size={15} color="#f59e0b" /> : <Volume2 size={15} color="#00f5d4" />} Environmental Audio
              </span>
              <button className={`sp-btn ${!audioMuted ? 'sp-btn-primary' : ''}`} onClick={onToggleAudio}>
                {audioMuted ? 'Muted' : 'Enabled'}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <span style={{ fontSize: 13.5, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 7 }}>
                <Activity size={15} color="#00f5d4" /> Live FPS &amp; Frame-Time Profiler
              </span>
              <button className={`sp-btn ${showPerf ? 'sp-btn-primary' : ''}`} onClick={onTogglePerf}>
                {showPerf ? 'Shown' : 'Hidden'}
              </button>
            </div>
          </div>

          {/* Accessibility & Conventional Navigation */}
          <div style={{ padding: 14, borderRadius: 12, background: 'rgba(10,17,32,0.9)', border: '1px solid var(--border-soft)', display: 'grid', gap: 10 }}>
            <div className="sp-font-mono" style={{ fontSize: 11, color: '#a855f7', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Eye size={13} /> ACCESSIBILITY &amp; READABILITY
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className={`sp-btn ${reducedMotion ? 'sp-btn-primary' : ''}`} onClick={onToggleReducedMotion}>
                Reduced Motion: {reducedMotion ? 'ON' : 'OFF'}
              </button>
              <button className={`sp-btn ${highContrast ? 'sp-btn-primary' : ''}`} onClick={onToggleHighContrast}>
                High Contrast HUD: {highContrast ? 'ON' : 'OFF'}
              </button>
              <button className={`sp-btn ${largeText ? 'sp-btn-primary' : ''}`} onClick={onToggleLargeText}>
                Larger UI Text: {largeText ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="sp-btn" onClick={onOpenDirectory}>
                <Layers size={14} /> Portfolio Directory
              </button>
              <button className="sp-btn" onClick={onOpenAdmin}>
                <ShieldCheck size={14} color="#00f5d4" /> Admin Sync
              </button>
              <button className="sp-btn" onClick={onEnterRecruiterMode}>
                <UserCheck size={14} /> Recruiter Summary Mode
              </button>
              <button className="sp-btn" onClick={onResetProgress} title="Clear saved missions & player checkpoint">
                <RotateCcw size={14} /> Reset Progress
              </button>
            </div>
            <button className="sp-btn sp-btn-primary" onClick={onResume}>
              <X size={14} /> Return to SHADOW PROTOCOL
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
