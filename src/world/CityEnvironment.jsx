import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader } from '@react-three/fiber';
import { Environment, Sky, Stars, useAnimations, useGLTF, useTexture } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { SkeletonUtils } from 'three-stdlib';
import { CITY_FILLER_BUILDINGS, DISTRICTS } from '../data/districts';
import {
  createBillboardTexture,
  createCertLabelTexture,
  createRoadTextures,
  createSidewalkTexture,
  createSkyscraperFacadeTextures,
} from './textures';

function RealisticTree({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.28, 3.0, 8]} />
        <meshStandardMaterial color="#4a3728" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.45, 1]} />
        <meshStandardMaterial color="#1f4d36" roughness={0.85} />
      </mesh>
      <mesh position={[0.6, 4.1, 0.4]} castShadow>
        <dodecahedronGeometry args={[1.05, 1]} />
        <meshStandardMaterial color="#276143" roughness={0.82} />
      </mesh>
      <mesh position={[-0.65, 3.9, -0.35]} castShadow>
        <dodecahedronGeometry args={[1.0, 1]} />
        <meshStandardMaterial color="#1b4330" roughness={0.85} />
      </mesh>
    </group>
  );
}

function ParkBench({ position, rotationY = 0 }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.08, 0.55]} />
        <meshStandardMaterial color="#5c4033" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.78, -0.23]} rotation={[-0.14, 0, 0]} castShadow>
        <boxGeometry args={[2.0, 0.42, 0.07]} />
        <meshStandardMaterial color="#5c4033" roughness={0.75} />
      </mesh>
      <mesh position={[-0.82, 0.22, 0]} castShadow>
        <boxGeometry args={[0.08, 0.44, 0.5]} />
        <meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh position={[0.82, 0.22, 0]} castShadow>
        <boxGeometry args={[0.08, 0.44, 0.5]} />
        <meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.35} />
      </mesh>
    </group>
  );
}

function StreetLamp({ position, nightAmount }) {
  const lampIntensity = nightAmount > 0.25 ? 1.8 : 0.15;
  return (
    <group position={position}>
      <mesh position={[0, 3.2, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.13, 6.4, 10]} />
        <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0.65, 6.25, 0]}>
        <boxGeometry args={[1.4, 0.12, 0.18]} />
        <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[1.15, 6.14, 0]}>
        <boxGeometry args={[0.52, 0.1, 0.26]} />
        <meshStandardMaterial
          color="#e0f2fe"
          emissive="#bae6fd"
          emissiveIntensity={lampIntensity * 1.4}
        />
      </mesh>
      {nightAmount > 0.35 && (
        <mesh position={[1.15, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.4, 20]} />
          <meshBasicMaterial color="#7dd3fc" transparent opacity={0.11 * nightAmount} />
        </mesh>
      )}
    </group>
  );
}

function TrafficSignal({ position, rotationY = 0, phase }) {
  // phase 0: NS green / EW red, 1: NS amber / EW red, 2: NS red / EW green, 3: NS red / EW amber
  const isGreen = phase === 0;
  const isAmber = phase === 1;
  const isRed = phase >= 2;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 2.8, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.12, 5.6, 8]} />
        <meshStandardMaterial color="#111827" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh position={[0.9, 5.4, 0]}>
        <boxGeometry args={[1.9, 0.12, 0.12]} />
        <meshStandardMaterial color="#111827" metalness={0.75} roughness={0.35} />
      </mesh>
      <group position={[1.4, 4.95, 0]}>
        <mesh>
          <boxGeometry args={[0.38, 0.95, 0.32]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.28, 0.17]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial
            color="#ef4444"
            emissive="#ef4444"
            emissiveIntensity={isRed ? 2.4 : 0.08}
          />
        </mesh>
        <mesh position={[0, 0, 0.17]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#f59e0b"
            emissiveIntensity={isAmber ? 2.4 : 0.08}
          />
        </mesh>
        <mesh position={[0, -0.28, 0.17]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial
            color="#10b981"
            emissive="#10b981"
            emissiveIntensity={isGreen ? 2.4 : 0.08}
          />
        </mesh>
      </group>
    </group>
  );
}

// Rigged Xbot pedestrian walking along sidewalks
function WalkingNpc({ startPos, axis = 'z', min, max, speed = 2.0, tint = '#38bdf8' }) {
  const gltf = useGLTF('/models/Xbot.glb');
  const npcScene = useMemo(() => {
    const cloned = SkeletonUtils.clone(gltf.scene);
    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        if (obj.material) {
          obj.material = obj.material.clone();
          if ((obj.material.name || '').toLowerCase().includes('joints')) {
            obj.material.color = new THREE.Color(tint);
            obj.material.emissive = new THREE.Color(tint);
            obj.material.emissiveIntensity = 0.5;
          } else {
            obj.material.color = new THREE.Color('#1f2937');
          }
        }
      }
    });
    return cloned;
  }, [gltf, tint]);

  const ref = useRef();
  const { actions } = useAnimations(gltf.animations, ref);
  const stateRef = useRef({ pos: startPos[axis === 'z' ? 2 : 0], dir: 1 });

  useEffect(() => {
    const walkAction = actions?.walk || actions?.Walk;
    walkAction?.reset().play();
  }, [actions]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const st = stateRef.current;
    st.pos += st.dir * speed * dt;
    if (st.pos > max) {
      st.pos = max;
      st.dir = -1;
    } else if (st.pos < min) {
      st.pos = min;
      st.dir = 1;
    }
    if (ref.current) {
      if (axis === 'z') {
        ref.current.position.set(startPos[0], 0, st.pos);
        ref.current.rotation.y = st.dir > 0 ? 0 : Math.PI;
      } else {
        ref.current.position.set(st.pos, 0, startPos[2]);
        ref.current.rotation.y = st.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
    }
  });

  return <primitive ref={ref} object={npcScene} position={startPos} />;
}

function CertHologramFrame({ cert, posX, posZ, onRegisterMeta }) {
  const thumbTex = useLoader(THREE.TextureLoader, cert.thumbnailUrl);
  const labelTex = useMemo(() => createCertLabelTexture(cert.title, cert.issuer), [cert]);

  useEffect(() => {
    thumbTex.colorSpace = THREE.SRGBColorSpace;
    onRegisterMeta?.(cert, posX, posZ);
  }, [cert, posX, posZ, thumbTex, onRegisterMeta]);

  return (
    <group position={[posX, 0, posZ]}>
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.58, 0.78, 0.56, 12]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 2.05, 0]} castShadow>
        <boxGeometry args={[3.2, 2.2, 0.08]} />
        <meshStandardMaterial color="#041c24" emissive="#10b981" emissiveIntensity={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[0, 2.05, 0.05]}>
        <planeGeometry args={[2.98, 2.0]} />
        <meshBasicMaterial map={thumbTex} />
      </mesh>
      <mesh position={[0, 2.05, -0.05]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.98, 2.0]} />
        <meshBasicMaterial map={thumbTex} />
      </mesh>
      <mesh position={[0, 0.9, 0.14]}>
        <planeGeometry args={[2.9, 0.72]} />
        <meshBasicMaterial map={labelTex} transparent />
      </mesh>
    </group>
  );
}

export default function CityEnvironment({
  certificates,
  activeFloorCategory,
  timeMode,
  onRegisterCertMeta,
  onClearCertMeta,
  onTrafficTelemetry,
  onClockTick,
}) {
  const carGltf = useGLTF('/models/CarConcept.glb');

  const [brickMap, brickBump, brickRough, carbonMap, carbonNorm] = useTexture([
    '/textures/brick_diffuse.jpg',
    '/textures/brick_bump.jpg',
    '/textures/brick_roughness.jpg',
    '/textures/Carbon.png',
    '/textures/Carbon_Normal.png',
  ]);

  useMemo(() => {
    [brickMap, brickBump, brickRough].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(3, 3);
    });
    brickMap.colorSpace = THREE.SRGBColorSpace;
  }, [brickMap, brickBump, brickRough]);

  const roadV = useMemo(() => createRoadTextures(false), []);
  const roadH = useMemo(() => createRoadTextures(true), []);
  const sidewalkTex = useMemo(() => createSidewalkTexture(), []);

  // Day/Night & Traffic Signal refs
  const timeRef = useRef(15.5); // Start in crisp late-afternoon golden daylight
  const sunLightRef = useRef();
  const hemiLightRef = useRef();
  const fogRef = useRef();
  const skyPosRef = useRef(new THREE.Vector3(60, 40, 30));
  const [nightAmountState, setNightAmountState] = React.useState(0.15);
  const [signalPhase, setSignalPhase] = React.useState(0);
  const signalTimerRef = useRef(0);

  // Build normalized parked & moving CarConcept clones
  const makeCarClone = useMemo(() => {
    return (paintHex) => {
      const cloned = SkeletonUtils.clone(carGltf.scene);
      cloned.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (paintHex && obj.material && !(obj.material.name || '').toLowerCase().includes('glass')) {
            obj.material = obj.material.clone();
            if ((obj.material.name || '').toLowerCase().includes('mechanical')) {
              obj.material.color = new THREE.Color(paintHex);
            }
          }
        }
      });
      const box = new THREE.Box3().setFromObject(cloned);
      const size = new THREE.Vector3();
      box.getSize(size);
      const scale = 4.4 / (Math.max(size.x, size.z) || 1);
      cloned.scale.setScalar(scale);
      const sBox = new THREE.Box3().setFromObject(cloned);
      const c = new THREE.Vector3();
      sBox.getCenter(c);
      cloned.position.set(-c.x, -sBox.min.y, -c.z);
      return cloned;
    };
  }, [carGltf]);

  const parkedCars = useMemo(
    () => [
      { model: makeCarClone('#1e293b'), pos: [-16, 0, -6.5], yaw: Math.PI / 2 },
      { model: makeCarClone('#334155'), pos: [16, 0, -6.5], yaw: -Math.PI / 2 },
      { model: makeCarClone('#0f172a'), pos: [-38, 0, 14], yaw: 0 },
      { model: makeCarClone('#475569'), pos: [38, 0, -14], yaw: Math.PI },
    ],
    [makeCarClone]
  );

  const trafficCarsRef = useRef([]);
  const trafficConfigs = useMemo(
    () => [
      { model: makeCarClone('#0ea5e9'), axis: 'z', lane: 3.1, pos: -65, dir: 1, speed: 12, min: -92, max: 92 },
      { model: makeCarClone('#1e293b'), axis: 'z', lane: -3.1, pos: 60, dir: -1, speed: 13, min: -92, max: 92 },
      { model: makeCarClone('#475569'), axis: 'z', lane: 48.1, pos: -40, dir: 1, speed: 11, min: -92, max: 92 },
      { model: makeCarClone('#334155'), axis: 'x', lane: -48.1, pos: -70, dir: 1, speed: 12, min: -92, max: 92 },
      { model: makeCarClone('#0284c7'), axis: 'x', lane: 41.9, pos: 65, dir: -1, speed: 13, min: -92, max: 92 },
      { model: makeCarClone('#0f172a'), axis: 'x', lane: -3.1, pos: 30, dir: -1, speed: 11.5, min: -92, max: 92 },
    ],
    [makeCarClone]
  );

  // District + Filler Building facade materials
  const buildingVisuals = useMemo(() => {
    return DISTRICTS.map((d) => {
      const facade = createSkyscraperFacadeTextures(d.color, d.style === 'brick-university' ? 'apartment' : 'glass');
      const sign = createBillboardTexture(d.name.toUpperCase(), d.subtitle, d.color);
      return { district: d, facade, sign };
    });
  }, []);

  const fillerVisuals = useMemo(() => {
    return CITY_FILLER_BUILDINGS.map((b, i) => {
      const accent = i % 2 === 0 ? '#38bdf8' : '#fbbf24';
      const facade = createSkyscraperFacadeTextures(accent, b.style === 'apartment' ? 'apartment' : 'glass');
      return { ...b, facade };
    });
  }, []);

  const billboards = useMemo(
    () => [
      {
        tex: createBillboardTexture('SHADOW PROTOCOL', 'BUILD. SECURE. INNOVATE. // PRASAD THORAT', '#00f5d4'),
        pos: [0, 9.5, -40],
        rotY: 0,
      },
      {
        tex: createBillboardTexture('PHISHGUARD AI', '14-FEATURE OFFLINE PHISHING DEFENSE', '#a855f7'),
        pos: [-45, 9.5, -8],
        rotY: Math.PI / 2,
      },
      {
        tex: createBillboardTexture('IEEE OCIT 2026', 'UNDERWATER OBSTACLE ANN RESEARCH', '#38bdf8'),
        pos: [45, 9.5, -8],
        rotY: -Math.PI / 2,
      },
    ],
    []
  );

  // Register Certification Hall frames when floor changes
  const floorCerts = useMemo(
    () => certificates.filter((c) => c.category === activeFloorCategory),
    [certificates, activeFloorCategory]
  );

  useEffect(() => {
    onClearCertMeta?.();
  }, [activeFloorCategory, certificates, onClearCertMeta]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);

    // Day / Night cycle progression
    if (timeMode === 'day') timeRef.current = 13.5;
    else if (timeMode === 'sunset') timeRef.current = 17.8;
    else if (timeMode === 'night') timeRef.current = 22.5;
    else {
      timeRef.current = (timeRef.current + dt * 0.18) % 24; // ~2.2 min full day/night cycle
    }

    const hr = timeRef.current;
    const sunAngle = ((hr - 6) / 12) * Math.PI;
    const sunElev = Math.sin(sunAngle);
    const nightAmt = THREE.MathUtils.clamp(1 - (sunElev + 0.15) / 0.55, 0, 1);

    if (Math.abs(nightAmt - nightAmountState) > 0.08) {
      setNightAmountState(nightAmt);
      onClockTick?.({ hour: hr, nightAmount: nightAmt });
    }

    skyPosRef.current.set(Math.cos(sunAngle) * 100, Math.max(-18, sunElev * 90), 40);

    if (sunLightRef.current) {
      sunLightRef.current.position.copy(skyPosRef.current);
      sunLightRef.current.intensity = THREE.MathUtils.lerp(2.2, 0.25, nightAmt);
      sunLightRef.current.color.setHex(sunElev < 0.28 && sunElev > -0.1 ? 0xfdba74 : 0xf8fafc);
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(0.85, 0.35, nightAmt);
    }
    if (fogRef.current) {
      const dayCol = new THREE.Color('#9ab8d3');
      const duskCol = new THREE.Color('#3b2d4a');
      const nightCol = new THREE.Color('#070c18');
      const targetFog =
        nightAmt < 0.5
          ? dayCol.lerp(duskCol, nightAmt * 2)
          : duskCol.lerp(nightCol, (nightAmt - 0.5) * 2);
      fogRef.current.color.copy(targetFog);
      state.scene.background = targetFog;
    }

    // Traffic Signal cycling
    signalTimerRef.current += dt;
    if (signalTimerRef.current > 6) {
      signalTimerRef.current = 0;
      setSignalPhase((p) => (p + 1) % 4);
    }

    // Move City Traffic Vehicles (stop near central intersection on red!)
    const radarTraffic = [];
    trafficConfigs.forEach((tc, idx) => {
      const group = trafficCarsRef.current[idx];
      if (!group) return;
      const redForAxis =
        (tc.axis === 'z' && signalPhase >= 2) || (tc.axis === 'x' && signalPhase < 2);
      const nearStopLine = Math.abs(tc.pos) > 8 && Math.abs(tc.pos) < 15;
      const movingIntoCenter = tc.pos * tc.dir < 0;
      const speedNow = redForAxis && nearStopLine && movingIntoCenter ? 0 : tc.speed;

      tc.pos += tc.dir * speedNow * dt;
      if (tc.pos > tc.max) tc.pos = tc.min;
      if (tc.pos < tc.min) tc.pos = tc.max;

      if (tc.axis === 'z') {
        group.position.set(tc.lane, 0, tc.pos);
        group.rotation.y = tc.dir > 0 ? 0 : Math.PI;
        radarTraffic.push({ x: tc.lane, z: tc.pos });
      } else {
        group.position.set(tc.pos, 0, tc.lane);
        group.rotation.y = tc.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        radarTraffic.push({ x: tc.pos, z: tc.lane });
      }
    });

    if (Math.floor(state.clock.elapsedTime * 10) % 2 === 0) {
      onTrafficTelemetry?.(radarTraffic);
    }
  });

  return (
    <>
      <fog ref={fogRef} attach="fog" args={['#9ab8d3', 55, 225]} />

      <Sky
        distance={450000}
        sunPosition={[skyPosRef.current.x, skyPosRef.current.y, skyPosRef.current.z]}
        inclination={0.48}
        azimuth={0.25}
      />
      {nightAmountState > 0.25 && (
        <Stars radius={160} depth={60} count={1800} factor={4} saturation={0.3} fade />
      )}
      <Environment preset={nightAmountState > 0.5 ? 'night' : 'city'} />

      <hemisphereLight ref={hemiLightRef} args={['#bae6fd', '#1e293b', 0.8]} />
      <directionalLight
        ref={sunLightRef}
        position={[60, 75, 40]}
        intensity={2.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-110}
        shadow-camera-right={110}
        shadow-camera-top={110}
        shadow-camera-bottom={-110}
        shadow-bias={-0.0004}
      />

      {/* Continuous Ground Physics Slab + Concrete Sidewalk Deck */}
      <RigidBody type="fixed" friction={1}>
        <CuboidCollider args={[140, 0.5, 140]} position={[0, -0.5, 0]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[280, 280]} />
          <meshStandardMaterial map={sidewalkTex} roughness={0.82} metalness={0.08} />
        </mesh>
      </RigidBody>

      {/* Asphalt Road Grid (N-S & E-W Boulevards + Outer Perimeter Ring) */}
      {[
        { pos: [0, 0.02, 0], size: [14, 210], tex: roadV },
        { pos: [-45, 0.02, 0], size: [12, 200], tex: roadV },
        { pos: [45, 0.02, 0], size: [12, 200], tex: roadV },
        { pos: [0, 0.025, 0], size: [210, 14], tex: roadH },
        { pos: [0, 0.025, -45], size: [200, 12], tex: roadH },
        { pos: [0, 0.025, 45], size: [200, 12], tex: roadH },
        { pos: [0, 0.025, -96], size: [220, 12], tex: roadH },
        { pos: [0, 0.025, 96], size: [220, 12], tex: roadH },
      ].map((r, i) => (
        <mesh key={i} position={r.pos} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={r.size} />
          <meshStandardMaterial
            map={r.tex.map}
            roughnessMap={r.tex.roughnessMap}
            roughness={0.62}
            metalness={0.18}
          />
        </mesh>
      ))}

      {/* Intersection Zebra Crosswalks */}
      {[
        [0, 8], [0, -8], [8, 0], [-8, 0],
        [0, -38], [0, 38], [-38, 0], [38, 0],
      ].map(([cx, cz], idx) => (
        <group key={idx} position={[cx, 0.032, cz]}>
          {[-4, -2, 0, 2, 4].map((stripe) => (
            <mesh key={stripe} position={[Math.abs(cx) > Math.abs(cz) ? 0 : stripe, 0, Math.abs(cx) > Math.abs(cz) ? stripe : 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[Math.abs(cx) > Math.abs(cz) ? 3.2 : 0.75, Math.abs(cx) > Math.abs(cz) ? 0.75 : 3.2]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Working Traffic Signals */}
      <TrafficSignal position={[-8, 0, -8]} rotationY={0} phase={signalPhase} />
      <TrafficSignal position={[8, 0, 8]} rotationY={Math.PI} phase={signalPhase} />

      {/* Central Cyber Park & Monument (SHADOW PROTOCOL Hub) */}
      <group position={[0, 0, 0]}>
        {/* Landscaped Grass Strips flanking Central Plaza */}
        <mesh position={[-13, 0.04, 12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[8, 12]} />
          <meshStandardMaterial color="#1f4e37" roughness={0.92} />
        </mesh>
        <mesh position={[13, 0.04, 12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[8, 12]} />
          <meshStandardMaterial color="#1f4e37" roughness={0.92} />
        </mesh>
        {/* Central Obelisk Monument */}
        <RigidBody type="fixed">
          <group position={[0, 0, -10]}>
            <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[3.2, 3.6, 0.8, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
            </mesh>
            <mesh position={[0, 3.8, 0]} castShadow>
              <cylinderGeometry args={[0.35, 0.9, 6.2, 6]} />
              <meshStandardMaterial map={carbonMap} normalMap={carbonNorm} color="#0f172a" metalness={0.7} roughness={0.25} />
            </mesh>
            <mesh position={[0, 7.2, 0]}>
              <octahedronGeometry args={[0.65, 0]} />
              <meshStandardMaterial color="#00f5d4" emissive="#00f5d4" emissiveIntensity={1.8} />
            </mesh>
          </group>
        </RigidBody>
      </group>

      {/* Park Trees, Benches & Streetlights */}
      {[
        [-15, 0, 15], [-15, 0, 9], [15, 0, 15], [15, 0, 9],
        [-36, 0, -12], [36, 0, -12], [-36, 0, 12], [36, 0, 12],
        [-16, 0, -56], [16, 0, -56],
      ].map((pos, idx) => (
        <RealisticTree key={idx} position={pos} scale={0.9 + (idx % 3) * 0.16} />
      ))}

      <ParkBench position={[-10.5, 0, 14]} rotationY={Math.PI / 2} />
      <ParkBench position={[10.5, 0, 14]} rotationY={-Math.PI / 2} />
      <ParkBench position={[-10.5, 0, 10]} rotationY={Math.PI / 2} />

      {[
        [-8, 0, -24], [8, 0, -24], [-8, 0, 24], [8, 0, 24],
        [-38, 0, -22], [38, 0, -22], [-38, 0, 22], [38, 0, 22],
      ].map((pos, idx) => (
        <StreetLamp key={idx} position={pos} nightAmount={nightAmountState} />
      ))}

      {/* Integrated Roadside Neon Cybersecurity Billboards */}
      {billboards.map((bb, idx) => (
        <group key={idx} position={bb.pos} rotation={[0, bb.rotY, 0]}>
          <mesh position={[0, -4.5, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.35, 9, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh>
            <boxGeometry args={[12.4, 4.2, 0.4]} />
            <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.22]}>
            <planeGeometry args={[11.8, 3.8]} />
            <meshBasicMaterial map={bb.tex} />
          </mesh>
        </group>
      ))}

      {/* 8 Official Portfolio Buildings (Realistic Exterior + Walkable Glass Lobby + Signage) */}
      {buildingVisuals.map(({ district: d, facade, sign }) => {
        const [bx, , bz] = d.position;
        const [w, h, depth] = d.size;
        const isBrick = d.style === 'brick-university' || d.style === 'museum-rotunda';
        const windowGlow = THREE.MathUtils.lerp(0.18, 1.0, nightAmountState);

        return (
          <group key={d.id}>
            <RigidBody type="fixed">
              <CuboidCollider args={[w / 2, h / 2, depth / 2]} position={[bx, h / 2, bz]} />
              <group position={[bx, 0, bz]}>
                {/* Concrete Stone Base Plinth */}
                <mesh position={[0, 0.4, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
                  <boxGeometry args={[w + 1.4, 0.8, depth + 1.4]} />
                  <meshStandardMaterial color="#1f2937" roughness={0.75} metalness={0.2} />
                </mesh>

                {/* Main Architectural Tower */}
                <mesh position={[0, h / 2 + 0.8, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
                  <boxGeometry args={[w, h, depth]} />
                  {isBrick ? (
                    <meshStandardMaterial
                      map={brickMap}
                      bumpMap={brickBump}
                      bumpScale={0.05}
                      roughnessMap={brickRough}
                      color="#9ca3af"
                    />
                  ) : (
                    <meshStandardMaterial
                      map={facade.map}
                      emissiveMap={facade.emissiveMap}
                      emissive="#ffffff"
                      emissiveIntensity={windowGlow}
                      metalness={0.62}
                      roughness={0.26}
                    />
                  )}
                </mesh>

                {/* Ground-Floor Glass Lobby Curtain Wall */}
                <mesh position={[0, 2.5, 0]} userData={{ camCollider: true }}>
                  <boxGeometry args={[w + 0.35, 3.6, depth + 0.35]} />
                  <meshStandardMaterial
                    color="#0f253a"
                    emissive={d.color}
                    emissiveIntensity={0.28 + nightAmountState * 0.3}
                    metalness={0.85}
                    roughness={0.12}
                  />
                </mesh>

                {/* Rooftop Crown & HVAC / Antenna */}
                <mesh position={[0, h + 2.1, 0]} castShadow>
                  <boxGeometry args={[w * 0.64, 2.6, depth * 0.64]} />
                  <meshStandardMaterial color="#111827" metalness={0.7} roughness={0.3} />
                </mesh>
                <mesh position={[w * 0.15, h + 5.2, 0]}>
                  <cylinderGeometry args={[0.08, 0.22, 4.2, 8]} />
                  <meshStandardMaterial color={d.color} emissive={d.color} emissiveIntensity={1.4} />
                </mesh>
              </group>
            </RigidBody>

            {/* Visible Exterior Signage facing Entrance */}
            <mesh
              position={[bx, 6.2, bz + (d.doorYaw === 0 ? depth / 2 + 0.45 : d.doorYaw === Math.PI ? -depth / 2 - 0.45 : 0)]}
              rotation={[0, d.doorYaw, 0]}
            >
              <planeGeometry args={[Math.min(w - 1, 13), 3.2]} />
              <meshBasicMaterial map={sign} />
            </mesh>
            {(d.doorYaw === Math.PI / 2 || d.doorYaw === -Math.PI / 2) && (
              <mesh
                position={[bx + (d.doorYaw > 0 ? w / 2 + 0.45 : -w / 2 - 0.45), 6.2, bz]}
                rotation={[0, d.doorYaw, 0]}
              >
                <planeGeometry args={[Math.min(depth - 1, 13), 3.2]} />
                <meshBasicMaterial map={sign} />
              </mesh>
            )}

            {/* Walkable Glass Vestibule / Entrance Portal Beacon */}
            <group position={d.portal} rotation={[0, d.doorYaw, 0]}>
              <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[1.5, 2.0, 32]} />
                <meshStandardMaterial color={d.color} emissive={d.color} emissiveIntensity={1.8} side={THREE.DoubleSide} />
              </mesh>
              {/* Glass Entrance Frame */}
              <mesh position={[-2.1, 2.0, 0]}>
                <boxGeometry args={[0.16, 4.0, 0.35]} />
                <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh position={[2.1, 2.0, 0]}>
                <boxGeometry args={[0.16, 4.0, 0.35]} />
                <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh position={[0, 4.0, 0]}>
                <boxGeometry args={[4.4, 0.25, 0.5]} />
                <meshStandardMaterial color={d.color} emissive={d.color} emissiveIntensity={1.1} />
              </mesh>
            </group>
          </group>
        );
      })}

      {/* Certification Hall Forecourt: Real Holographic Certificate Gallery */}
      <Suspense fallback={null}>
        <group>
          {floorCerts.slice(0, 12).map((cert, idx) => {
            const perRow = Math.min(6, Math.max(3, Math.ceil(Math.min(12, floorCerts.length) / 2)));
            const row = Math.floor(idx / perRow);
            const col = idx % perRow;
            const rowCount = row === 0 ? Math.min(perRow, Math.min(12, floorCerts.length)) : Math.min(12, floorCerts.length) - perRow;
            const posX = (col - (rowCount - 1) / 2) * 4.3;
            const posZ = -59 - row * 5.2;
            return (
              <CertHologramFrame
                key={cert.id}
                cert={cert}
                posX={posX}
                posZ={posZ}
                onRegisterMeta={onRegisterCertMeta}
              />
            );
          })}
        </group>
      </Suspense>

      {/* Background Urban Offices, Apartments & Shops */}
      {fillerVisuals.map((b, idx) => (
        <RigidBody key={idx} type="fixed">
          <CuboidCollider args={[b.size[0] / 2, b.size[1] / 2, b.size[2] / 2]} position={[b.pos[0], b.size[1] / 2, b.pos[2]]} />
          <mesh position={[b.pos[0], b.size[1] / 2, b.pos[2]]} castShadow receiveShadow userData={{ camCollider: true }}>
            <boxGeometry args={b.size} />
            <meshStandardMaterial
              map={b.facade.map}
              emissiveMap={b.facade.emissiveMap}
              emissive="#ffffff"
              emissiveIntensity={THREE.MathUtils.lerp(0.15, 0.95, nightAmountState)}
              metalness={0.5}
              roughness={0.35}
            />
          </mesh>
        </RigidBody>
      ))}

      {/* Realistic Parked City Cars */}
      {parkedCars.map((pc, idx) => (
        <RigidBody key={idx} type="fixed" position={pc.pos} rotation={[0, pc.yaw, 0]}>
          <CuboidCollider args={[1.05, 0.65, 2.2]} position={[0, 0.65, 0]} />
          <primitive object={pc.model} />
        </RigidBody>
      ))}

      {/* Autonomous Moving City Traffic */}
      {trafficConfigs.map((tc, idx) => (
        <group
          key={idx}
          ref={(el) => {
            trafficCarsRef.current[idx] = el;
          }}
        >
          <primitive object={tc.model} />
        </group>
      ))}

      {/* Rigged Walking Pedestrian NPCs (Xbot.glb) */}
      <WalkingNpc startPos={[-18, 0, -28]} axis="z" min={-34} max={-4} speed={1.7} tint="#00f5d4" />
      <WalkingNpc startPos={[18, 0, -22]} axis="z" min={-34} max={-4} speed={1.9} tint="#38bdf8" />
      <WalkingNpc startPos={[-38, 0, 18]} axis="z" min={-30} max={36} speed={1.6} tint="#a855f7" />
      <WalkingNpc startPos={[38, 0, -10]} axis="z" min={-34} max={34} speed={2.1} tint="#f59e0b" />
      <WalkingNpc startPos={[-12, 0, 56]} axis="x" min={-36} max={36} speed={1.8} tint="#f43f5e" />
      <WalkingNpc startPos={[12, 0, -56]} axis="x" min={-36} max={36} speed={1.65} tint="#10b981" />
    </>
  );
}

useGLTF.preload('/models/Xbot.glb');
