import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Detailed } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { ALL_BUILDINGS } from '../data/districts';
import { getDoorState } from './buildingRegistry';
import BuildingInteriors from './BuildingInteriors';
import { InteriorServiceRobot } from './CityRobots';
import { createBillboardTexture, createSkyscraperFacadeTextures } from './textures';
import { QUALITY_PRESETS } from './qualityConfig';

// Instanced urban trees, streetlights, and plaza bollards to keep draw calls low
export function InstancedCityFurniture({ nightAmount }) {
  const trunkRef = useRef();
  const canopyRef = useRef();
  const poleRef = useRef();
  const bulbRef = useRef();
  const bollardRef = useRef();

  const treePositions = useMemo(
    () => [
      [-15, 0, 15], [-15, 0, 9], [15, 0, 15], [15, 0, 9],
      [-36, 0, -12], [36, 0, -12], [-36, 0, 12], [36, 0, 12],
      [-16, 0, -56], [16, 0, -56], [-36, 0, 36], [36, 0, 36],
      [-36, 0, -56], [36, 0, -56], [-16, 0, 56], [16, 0, 56],
    ],
    []
  );

  const lampPositions = useMemo(
    () => [
      [-8, 0, -24], [8, 0, -24], [-8, 0, 24], [8, 0, 24],
      [-38, 0, -22], [38, 0, -22], [-38, 0, 22], [38, 0, 22],
      [-8, 0, -64], [8, 0, -64], [-8, 0, 64], [8, 0, 64],
      [-52, 0, -8], [52, 0, -8], [-52, 0, 8], [52, 0, 8],
    ],
    []
  );

  const bollardPositions = useMemo(() => {
    const pts = [];
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      pts.push([i * 2.5, 0, -15.5], [i * 2.5, 0, 15.5]);
    }
    return pts;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    treePositions.forEach((p, idx) => {
      const s = 0.9 + (idx % 3) * 0.16;
      dummy.position.set(p[0], 1.5 * s, p[2]);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p[0], 3.7 * s, p[2]);
      dummy.scale.set(s, s * 1.1, s);
      dummy.updateMatrix();
      canopyRef.current?.setMatrixAt(idx, dummy.matrix);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (canopyRef.current) canopyRef.current.instanceMatrix.needsUpdate = true;

    lampPositions.forEach((p, idx) => {
      dummy.position.set(p[0], 3.2, p[2]);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p[0] + (p[0] < 0 ? 0.55 : -0.55), 6.25, p[2]);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bulbRef.current?.setMatrixAt(idx, dummy.matrix);
    });
    if (poleRef.current) poleRef.current.instanceMatrix.needsUpdate = true;
    if (bulbRef.current) bulbRef.current.instanceMatrix.needsUpdate = true;

    bollardPositions.forEach((p, idx) => {
      dummy.position.set(p[0], 0.45, p[2]);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bollardRef.current?.setMatrixAt(idx, dummy.matrix);
    });
    if (bollardRef.current) bollardRef.current.instanceMatrix.needsUpdate = true;
  }, [treePositions, lampPositions, bollardPositions]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[null, null, treePositions.length]} receiveShadow>
        <cylinderGeometry args={[0.16, 0.28, 3.0, 8]} />
        <meshStandardMaterial color="#4a3728" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[null, null, treePositions.length]} receiveShadow>
        <dodecahedronGeometry args={[1.55, 1]} />
        <meshStandardMaterial color="#1f5138" roughness={0.84} />
      </instancedMesh>

      <instancedMesh ref={poleRef} args={[null, null, lampPositions.length]}>
        <cylinderGeometry args={[0.08, 0.13, 6.4, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.28} />
      </instancedMesh>
      <instancedMesh ref={bulbRef} args={[null, null, lampPositions.length]}>
        <boxGeometry args={[1.1, 0.16, 0.28]} />
        <meshStandardMaterial
          color="#e0f2fe"
          emissive="#bae6fd"
          emissiveIntensity={nightAmount > 0.25 ? 2.1 : 0.25}
        />
      </instancedMesh>

      <instancedMesh ref={bollardRef} args={[null, null, bollardPositions.length]}>
        <cylinderGeometry args={[0.12, 0.14, 0.9, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
      </instancedMesh>
    </group>
  );
}

// Animated double sliding glass doors with synchronized kinematic Rapier physics colliders
function AnimatedDoubleDoor({ building, doorW, doorH, wallT }) {
  const { id, position, size, doorYaw, color } = building;
  const [bx, , bz] = position;
  const depth = size[2];
  const leafW = doorW / 2 - 0.04;
  const zLocal = depth / 2 - wallT / 2;

  const leftRbRef = useRef();
  const rightRbRef = useRef();
  const leftMeshRef = useRef();
  const rightMeshRef = useRef();

  const cosY = Math.cos(doorYaw);
  const sinY = Math.sin(doorYaw);
  const quat = useMemo(
    () => ({ x: 0, y: Math.sin(doorYaw / 2), z: 0, w: Math.cos(doorYaw / 2) }),
    [doorYaw]
  );
  const wasMovingRef = useRef(true);

  useFrame(() => {
    const st = getDoorState(id);
    const p = st.progress;
    const active = st.isOpen || p > 0.001;
    if (!active && !wasMovingRef.current) return;
    wasMovingRef.current = active;

    const offset = doorW / 4 + p * (leafW + 0.25);
    const cy = doorH / 2 + 0.04;

    if (leftMeshRef.current) leftMeshRef.current.position.x = -offset;
    if (rightMeshRef.current) rightMeshRef.current.position.x = offset;

    // Immediately clear kinematic colliders once door starts opening so walking never snags
    const physOffset = st.isOpen || p > 0.35 ? doorW / 4 + leafW + 0.35 : doorW / 4;

    if (leftRbRef.current) {
      const lx = -physOffset;
      leftRbRef.current.setNextKinematicTranslation({
        x: bx + lx * cosY + zLocal * sinY,
        y: cy,
        z: bz - lx * sinY + zLocal * cosY,
      });
      leftRbRef.current.setNextKinematicRotation(quat);
    }
    if (rightRbRef.current) {
      const rx = physOffset;
      rightRbRef.current.setNextKinematicTranslation({
        x: bx + rx * cosY + zLocal * sinY,
        y: cy,
        z: bz - rx * sinY + zLocal * cosY,
      });
      rightRbRef.current.setNextKinematicRotation(quat);
    }
  });

  const initLeftX = -doorW / 4;
  const initRightX = doorW / 4;
  const initY = doorH / 2 + 0.08;

  return (
    <>
      {/* World-space kinematic Rapier door colliders */}
      <RigidBody
        ref={leftRbRef}
        type="kinematicPosition"
        colliders={false}
        position={[bx + initLeftX * cosY + zLocal * sinY, initY, bz - initLeftX * sinY + zLocal * cosY]}
        rotation={[0, doorYaw, 0]}
      >
        <CuboidCollider args={[leafW / 2, doorH / 2, 0.14]} />
      </RigidBody>

      <RigidBody
        ref={rightRbRef}
        type="kinematicPosition"
        colliders={false}
        position={[bx + initRightX * cosY + zLocal * sinY, initY, bz - initRightX * sinY + zLocal * cosY]}
        rotation={[0, doorYaw, 0]}
      >
        <CuboidCollider args={[leafW / 2, doorH / 2, 0.14]} />
      </RigidBody>

      {/* Building-local animated visual door leaves placed in world building space */}
      <group position={[bx, 0, bz]} rotation={[0, doorYaw, 0]}>
        <group position={[0, initY, zLocal]}>
          <group ref={leftMeshRef} position={[initLeftX, 0, 0]}>
            <mesh>
              <boxGeometry args={[leafW, doorH - 0.12, 0.1]} />
              <meshPhysicalMaterial color="#0b243b" metalness={0.45} roughness={0.12} transparent opacity={0.76} />
            </mesh>
            <mesh position={[leafW / 2 - 0.06, 0, 0]}>
              <boxGeometry args={[0.07, doorH - 0.12, 0.14]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
            </mesh>
          </group>

          <group ref={rightMeshRef} position={[initRightX, 0, 0]}>
            <mesh>
              <boxGeometry args={[leafW, doorH - 0.12, 0.1]} />
              <meshPhysicalMaterial color="#0b243b" metalness={0.45} roughness={0.12} transparent opacity={0.76} />
            </mesh>
            <mesh position={[-leafW / 2 + 0.06, 0, 0]}>
              <boxGeometry args={[0.07, doorH - 0.12, 0.14]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
            </mesh>
          </group>
        </group>
      </group>
    </>
  );
}

// Unified Walkable Interior Building with lazy proximity interior/light mounting
function WalkableInteriorBuilding({
  building: d,
  facade,
  sign,
  brickMats,
  nightAmount,
  isDistrict,
  playerPosRef,
  qualityPreset,
}) {
  const [bx, , bz] = d.position;
  const [w, h, depth] = d.size;
  const wallT = 0.6;
  const doorW = 4.8;
  const doorH = 4.2;
  const lobbyH = 5.4;
  const upperH = h - lobbyH;
  const windowGlow = THREE.MathUtils.lerp(0.18, 1.0, nightAmount);
  const isBrick = d.style === 'brick-university' || d.style === 'museum-rotunda';
  const sideW = Math.max(2, (w - doorW) / 2);

  const [mountInterior, setMountInterior] = useState(false);
  const [mountLight, setMountLight] = useState(false);
  const checkTimerRef = useRef(Math.random() * 0.15);

  const loadRadiusSq = (qualityPreset.interiorLoadRadius + Math.max(w, depth) * 0.5) ** 2;
  const lightRadiusSq =
    qualityPreset.interiorLightRange > 0
      ? (qualityPreset.interiorLightRange + Math.max(w, depth) * 0.45) ** 2
      : -1;

  useFrame((_, rawDt) => {
    checkTimerRef.current += rawDt;
    if (checkTimerRef.current < 0.18) return;
    checkTimerRef.current = 0;

    const p = playerPosRef?.current;
    const doorOpen = getDoorState(d.id).isOpen;
    if (!p) return;

    const dx = p.x - bx;
    const dz = p.z - bz;
    const dSq = dx * dx + dz * dz;

    const shouldInterior = doorOpen || dSq <= loadRadiusSq;
    if (shouldInterior !== mountInterior) setMountInterior(shouldInterior);

    const shouldLight = lightRadiusSq > 0 && (doorOpen || dSq <= lightRadiusSq);
    if (shouldLight !== mountLight) setMountLight(shouldLight);
  });

  return (
    <group>
      <AnimatedDoubleDoor building={d} doorW={doorW} doorH={doorH} wallT={wallT} />

      <group position={[bx, 0, bz]} rotation={[0, d.doorYaw, 0]}>
        {/* Flush Walkable Interior Floor Slab (top at y = +0.02m — zero step snag at threshold) */}
        <RigidBody type="fixed">
          <CuboidCollider args={[w / 2, 0.1, depth / 2]} position={[0, -0.08, 0]} />
          <mesh position={[0, 0.01, 0]} receiveShadow>
            <boxGeometry args={[w, 0.03, depth]} />
            <meshStandardMaterial color="#1b263b" metalness={0.35} roughness={0.45} />
          </mesh>
        </RigidBody>

        {/* Lazy-loaded Building Interior Furniture, Props & Dynamic Lighting (mounted only when nearby or open) */}
        {mountInterior && (
          <>
            <mesh position={[0, 0.032, -depth * 0.1]} receiveShadow>
              <boxGeometry args={[Math.min(doorW - 0.4, w * 0.42), 0.015, depth * 0.68]} />
              <meshStandardMaterial color="#152844" emissive={d.color} emissiveIntensity={0.28} metalness={0.35} roughness={0.4} />
            </mesh>

            <mesh position={[-w / 2 + 0.45, 2.5, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[depth * 0.52, 2.3]} />
              <meshStandardMaterial color="#0f1f38" emissive={d.color} emissiveIntensity={0.55} />
            </mesh>
            <mesh position={[w / 2 - 0.45, 2.5, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[depth * 0.52, 2.3]} />
              <meshStandardMaterial color="#0f1f38" emissive={d.color} emissiveIntensity={0.55} />
            </mesh>

            <BuildingInteriors building={d} sign={sign} />
            <InteriorServiceRobot color={d.color} radiusX={Math.min(2.8, w * 0.22)} zCenter={Math.min(2.4, depth * 0.14)} />

            {mountLight && (
              <pointLight
                position={[0, 4.7, 0]}
                intensity={isDistrict ? 95 : 75}
                distance={w * 1.8}
                decay={1.1}
                color="#f0f9ff"
              />
            )}
          </>
        )}

        {/* Ground Floor Perimeter Walls + Interior Ceiling + Upper Tower */}
        <RigidBody type="fixed">
          {/* Ceiling Slab (indoor camera raycast collider) */}
          <CuboidCollider args={[w / 2, 0.15, depth / 2]} position={[0, lobbyH, 0]} />
          <mesh position={[0, lobbyH, 0]} userData={{ camCollider: true }}>
            <boxGeometry args={[w, 0.25, depth]} />
            <meshStandardMaterial color="#0f172a" roughness={0.7} />
          </mesh>

          {/* Back wall (-Z) */}
          <CuboidCollider args={[w / 2, lobbyH / 2, wallT / 2]} position={[0, lobbyH / 2, -depth / 2 + wallT / 2]} />
          <mesh position={[0, lobbyH / 2, -depth / 2 + wallT / 2]} castShadow receiveShadow userData={{ camCollider: true }}>
            <boxGeometry args={[w, lobbyH, wallT]} />
            <meshStandardMaterial color="#334563" metalness={0.35} roughness={0.45} />
          </mesh>

          {/* Left & Right glass curtain walls */}
          <CuboidCollider args={[wallT / 2, lobbyH / 2, depth / 2]} position={[-w / 2 + wallT / 2, lobbyH / 2, 0]} />
          <mesh position={[-w / 2 + wallT / 2, lobbyH / 2, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
            <boxGeometry args={[wallT, lobbyH, depth]} />
            <meshStandardMaterial color="#243652" metalness={0.65} roughness={0.22} transparent opacity={0.84} />
          </mesh>

          <CuboidCollider args={[wallT / 2, lobbyH / 2, depth / 2]} position={[w / 2 - wallT / 2, lobbyH / 2, 0]} />
          <mesh position={[w / 2 - wallT / 2, lobbyH / 2, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
            <boxGeometry args={[wallT, lobbyH, depth]} />
            <meshStandardMaterial color="#243652" metalness={0.65} roughness={0.22} transparent opacity={0.84} />
          </mesh>

          {/* Front Left & Right Wall Piers flanking animated doors */}
          <CuboidCollider args={[sideW / 2, lobbyH / 2, wallT / 2]} position={[-(doorW / 2 + sideW / 2), lobbyH / 2, depth / 2 - wallT / 2]} />
          <mesh position={[-(doorW / 2 + sideW / 2), lobbyH / 2, depth / 2 - wallT / 2]} castShadow receiveShadow userData={{ camCollider: true }}>
            <boxGeometry args={[sideW, lobbyH, wallT]} />
            <meshStandardMaterial color="#273a57" metalness={0.6} roughness={0.26} />
          </mesh>

          <CuboidCollider args={[sideW / 2, lobbyH / 2, wallT / 2]} position={[doorW / 2 + sideW / 2, lobbyH / 2, depth / 2 - wallT / 2]} />
          <mesh position={[doorW / 2 + sideW / 2, lobbyH / 2, depth / 2 - wallT / 2]} castShadow receiveShadow userData={{ camCollider: true }}>
            <boxGeometry args={[sideW, lobbyH, wallT]} />
            <meshStandardMaterial color="#273a57" metalness={0.6} roughness={0.26} />
          </mesh>

          {/* Door Header Lintel */}
          <CuboidCollider args={[doorW / 2, (lobbyH - doorH) / 2, wallT / 2]} position={[0, doorH + (lobbyH - doorH) / 2, depth / 2 - wallT / 2]} />
          <mesh position={[0, doorH + (lobbyH - doorH) / 2, depth / 2 - wallT / 2]} castShadow userData={{ camCollider: true }}>
            <boxGeometry args={[doorW, lobbyH - doorH, wallT]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
          </mesh>

          {/* Upper Architectural Tower Floors (LOD) */}
          <CuboidCollider args={[w / 2, upperH / 2, depth / 2]} position={[0, lobbyH + upperH / 2, 0]} />
          <Detailed distances={[0, qualityPreset.lodHighDist]}>
            <group>
              <mesh position={[0, lobbyH + upperH / 2, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
                <boxGeometry args={[w, upperH, depth]} />
                {isBrick ? (
                  <meshStandardMaterial
                    map={brickMats.map}
                    bumpMap={brickMats.bump}
                    bumpScale={0.05}
                    roughnessMap={brickMats.rough}
                    color="#9ca3af"
                  />
                ) : (
                  <meshStandardMaterial
                    map={facade.map}
                    emissiveMap={facade.emissiveMap}
                    emissive="#ffffff"
                    emissiveIntensity={windowGlow}
                    metalness={0.65}
                    roughness={0.25}
                  />
                )}
              </mesh>
              <mesh position={[0, lobbyH + 0.25, depth / 2 + 0.9]} castShadow>
                <boxGeometry args={[doorW + 3.2, 0.35, 2.0]} />
                <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.2} />
              </mesh>
              <mesh position={[0, h + 1.3, 0]} castShadow>
                <boxGeometry args={[w * 0.65, 2.6, depth * 0.65]} />
                <meshStandardMaterial color="#111827" metalness={0.72} roughness={0.28} />
              </mesh>
              <mesh position={[w * 0.14, h + 4.4, 0]}>
                <cylinderGeometry args={[0.08, 0.2, 4.0, 8]} />
                <meshStandardMaterial color={d.color} emissive={d.color} emissiveIntensity={1.4} />
              </mesh>
            </group>
            <mesh position={[0, lobbyH + upperH / 2, 0]}>
              <boxGeometry args={[w, upperH, depth]} />
              <meshStandardMaterial color="#131c2e" roughness={0.6} />
            </mesh>
          </Detailed>
        </RigidBody>

        {/* Illuminated Entrance Signage & Threshold Marker */}
        <mesh position={[0, 6.6, depth / 2 + 0.35]}>
          <planeGeometry args={[Math.min(w - 1, 13), 3.1]} />
          <meshBasicMaterial map={sign} />
        </mesh>
        <mesh position={[0, 0.04, depth / 2 + 2.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.2, 1.65, 28]} />
          <meshStandardMaterial color={d.color} emissive={d.color} emissiveIntensity={1.5} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

const ArchitecturalBuildings = memo(function ArchitecturalBuildings({
  buildings = ALL_BUILDINGS,
  brickMats,
  nightAmount,
  playerPosRef,
  qualityPreset = QUALITY_PRESETS.high,
}) {
  const visuals = useMemo(() => {
    return buildings.map((b, idx) => ({
      building: b,
      isDistrict: idx < 8,
      facade: createSkyscraperFacadeTextures(
        b.color || (idx % 2 === 0 ? '#38bdf8' : '#fbbf24'),
        b.style === 'brick-university' || b.style === 'apartment' ? 'apartment' : 'glass',
        qualityPreset.facadeWidth,
        qualityPreset.facadeHeight
      ),
      sign: createBillboardTexture(b.name.toUpperCase(), b.subtitle || 'SHADOW PROTOCOL DISTRICT', b.color || '#38bdf8'),
    }));
  }, [buildings, qualityPreset.facadeWidth, qualityPreset.facadeHeight]);

  return (
    <group>
      {visuals.map((item) => (
        <WalkableInteriorBuilding
          key={item.building.id}
          building={item.building}
          isDistrict={item.isDistrict}
          facade={item.facade}
          sign={item.sign}
          brickMats={brickMats}
          nightAmount={nightAmount}
          playerPosRef={playerPosRef}
          qualityPreset={qualityPreset}
        />
      ))}
    </group>
  );
});

export default ArchitecturalBuildings;
