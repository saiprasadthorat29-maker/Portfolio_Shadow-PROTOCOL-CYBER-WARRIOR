import React, { Component, Suspense, useCallback, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { AdaptiveDpr, useProgress } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import CityEnvironment from './CityEnvironment';
import PlayerAndVehicles from './PlayerAndVehicles';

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

function LoadingTracker({ onProgressChange }) {
  const { active, progress, item } = useProgress();
  React.useEffect(() => {
    onProgressChange?.({ active, progress: Math.round(progress), item });
  }, [active, progress, item, onProgressChange]);
  return null;
}

function PerfMonitor({ onPerfSample }) {
  const frames = useRef(0);
  const accum = useRef(0);
  useFrame((_, dt) => {
    frames.current += 1;
    accum.current += dt;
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

export default function OpenWorldCanvas({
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

  const handleClearCertMeta = useCallback(() => {
    certFramesMetaRef.current = [];
  }, []);

  const handleRegisterCertMeta = useCallback((cert, x, z) => {
    certFramesMetaRef.current.push({ cert, x, z });
  }, []);

  const dprRange =
    graphicsQuality === 'high' ? [1, 1.75] : graphicsQuality === 'balanced' ? [1, 1.25] : [0.75, 1];

  return (
    <div className="sp-canvas-wrap">
      <CanvasErrorBoundary>
        <Canvas
          shadows={graphicsQuality !== 'performance'}
          dpr={dprRange}
          camera={{ fov: 58, near: 0.15, far: 340, position: [0, 4, 16] }}
          gl={{
            antialias: graphicsQuality !== 'performance',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
        >
          <AdaptiveDpr pixelated />
          <LoadingTracker onProgressChange={onLoadingProgress} />
          <PerfMonitor onPerfSample={onPerfSample} />
          <Suspense fallback={null}>
            <Physics gravity={[0, -20, 0]} paused={paused}>
              <CityEnvironment
                certificates={certificates}
                activeFloorCategory={activeFloorCategory}
                allBuildings={allBuildings}
                timeMode={timeMode}
                graphicsQuality={graphicsQuality}
                playerPosRef={playerPosRef}
                onRegisterCertMeta={handleRegisterCertMeta}
                onClearCertMeta={handleClearCertMeta}
                onTrafficTelemetry={onTrafficTelemetry}
                onClockTick={onClockTick}
              />
              <PlayerAndVehicles
                paused={paused}
                nightAmount={timeMode === 'night' ? 1 : timeMode === 'day' ? 0 : 0.4}
                districts={districts}
                allBuildings={allBuildings}
                initialPlayerPos={initialPlayerPos}
                playerPosRef={playerPosRef}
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

            {graphicsQuality === 'high' && (
              <EffectComposer multisampling={0}>
                <Bloom luminanceThreshold={1.08} mipmapBlur intensity={0.4} />
                <Vignette eskil={false} offset={0.18} darkness={0.42} />
              </EffectComposer>
            )}
          </Suspense>
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
