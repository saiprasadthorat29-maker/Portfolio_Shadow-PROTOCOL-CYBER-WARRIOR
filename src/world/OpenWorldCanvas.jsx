import React, { Component, Suspense, memo, useCallback, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { AdaptiveDpr, useProgress } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import CityEnvironment from './CityEnvironment';
import PlayerAndVehicles from './PlayerAndVehicles';
import { QUALITY_PRESETS, normalizeQualityKey } from './qualityConfig';

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: 24, textAlign: 'center', color: '#eef6ff' }}>
          <h2 className="sp-font-display" style={{ color: '#f43f5e', marginBottom: 8 }}>3D RENDERER RECOVERY</h2>
          <p style={{ color: '#9ab0c9', maxWidth: 500, fontSize: 13.5, marginBottom: 16 }}>
            {this.state.error.message || 'WebGL context encountered an unexpected error.'}
          </p>
          <button className="sp-btn sp-btn-primary" onClick={() => this.setState({ error: null })}>
            Retry 3D World
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function LoadingTracker({ onProgressChange, onReadyChange }) {
  const { active, progress, item } = useProgress();
  React.useEffect(() => {
    const pct = Math.round(progress);
    onProgressChange?.({ active, progress: pct, item });
    if (!active && pct >= 100) {
      onReadyChange?.(true);
    }
  }, [active, progress, item, onProgressChange, onReadyChange]);
  return null;
}

function PerfMonitor({ onPerfSample, paused }) {
  const frames = useRef(0);
  const accum = useRef(0);
  useFrame((_, rawDt) => {
    if (paused || rawDt > 0.5) return;
    frames.current += 1;
    accum.current += rawDt;
    if (accum.current >= 0.6) {
      const fps = Math.round(frames.current / accum.current);
      const ms = ((accum.current / frames.current) * 1000).toFixed(1);
      onPerfSample?.({ fps, ms });
      frames.current = 0;
      accum.current = 0;
    }
  });
  return null;
}

const OpenWorldCanvas = memo(function OpenWorldCanvas({
  certificates,
  activeFloorCategory,
  districts,
  allBuildings,
  paused,
  timeMode,
  graphicsQuality,
  cameraSensitivity,
  reducedMotion,
  initialPlayerPos,
  teleportRequest,
  onTeleportHandled,
  onTelemetry,
  onTrafficTelemetry,
  onClockTick,
  onPerfSample,
  onOpenDistrict,
  onOpenCert,
  onCityInteract,
  onLoadingProgress,
  mobileInputRef,
}) {
  const certFramesMetaRef = useRef([]);
  const playerPosRef = useRef(new THREE.Vector3(initialPlayerPos?.[0] || 0, 1.2, initialPlayerPos?.[2] || 8));
  const playerVehicleInfoRef = useRef({
    carPos: new THREE.Vector3(7.6, 0.2, 14),
    bikePos: new THREE.Vector3(-7.6, 0.2, 14),
    inVehicle: null,
  });
  const [assetsReady, setAssetsReady] = React.useState(false);

  const handleClearCertMeta = useCallback(() => {
    certFramesMetaRef.current = [];
  }, []);

  const handleRegisterCertMeta = useCallback((cert, x, z) => {
    certFramesMetaRef.current.push({ cert, x, z });
  }, []);

  const qKey = normalizeQualityKey(graphicsQuality) || 'high';
  const preset = QUALITY_PRESETS[qKey];
  const dprRange = preset.dpr;

  return (
    <div className="sp-canvas-wrap">
      <CanvasErrorBoundary>
        <Canvas
          frameloop={paused && assetsReady ? 'demand' : 'always'}
          shadows={preset.shadows}
          dpr={dprRange}
          camera={{ fov: 58, near: 0.2, far: qKey === 'low' ? 220 : qKey === 'medium' ? 270 : 340, position: [0, 4.5, 16] }}
          gl={{
            antialias: qKey === 'high' || qKey === 'ultra',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.24,
          }}
        >
          <AdaptiveDpr pixelated />
          <LoadingTracker onProgressChange={onLoadingProgress} onReadyChange={setAssetsReady} />
          <PerfMonitor onPerfSample={onPerfSample} paused={paused} />
          <Suspense fallback={null}>
            <Physics gravity={[0, -20, 0]} paused={paused}>
              <CityEnvironment
                certificates={certificates}
                activeFloorCategory={activeFloorCategory}
                allBuildings={allBuildings}
                timeMode={timeMode}
                graphicsQuality={qKey}
                qualityPreset={preset}
                playerPosRef={playerPosRef}
                playerVehicleInfoRef={playerVehicleInfoRef}
                onRegisterCertMeta={handleRegisterCertMeta}
                onClearCertMeta={handleClearCertMeta}
                onTrafficTelemetry={onTrafficTelemetry}
                onClockTick={onClockTick}
              />
              <PlayerAndVehicles
                paused={paused}
                nightAmount={timeMode === 'night' ? 1 : timeMode === 'day' ? 0 : 0.4}
                shadows={preset.shadows}
                districts={districts}
                allBuildings={allBuildings}
                initialPlayerPos={initialPlayerPos}
                playerPosRef={playerPosRef}
                playerVehicleInfoRef={playerVehicleInfoRef}
                teleportRequest={teleportRequest}
                onTeleportHandled={onTeleportHandled}
                certFramesMetaRef={certFramesMetaRef}
                onOpenDistrict={onOpenDistrict}
                onOpenCert={onOpenCert}
                onCityInteract={onCityInteract}
                onTelemetry={onTelemetry}
                mobileInputRef={mobileInputRef}
                cameraSensitivity={cameraSensitivity}
                reducedMotion={reducedMotion}
              />
            </Physics>

            {preset.postFx !== 'none' && (
              <EffectComposer multisampling={0}>
                <Bloom
                  luminanceThreshold={1.08}
                  mipmapBlur
                  intensity={preset.postFx === 'ultra' ? 0.48 : 0.35}
                />
                <Vignette eskil={false} offset={0.18} darkness={0.4} />
              </EffectComposer>
            )}
          </Suspense>
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
});

export default OpenWorldCanvas;
