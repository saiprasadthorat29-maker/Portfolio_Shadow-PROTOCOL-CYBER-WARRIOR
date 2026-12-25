import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Detailed } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { CITY_FILLER_BUILDINGS, DISTRICTS } from '../data/districts';
import { createBillboardTexture, createSkyscraperFacadeTextures } from './textures';

// Instanced urban trees, streetlights, benches, and bollards to keep draw calls low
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
      {/* Instanced Tree Trunks & Canopies */}
      <instancedMesh ref={trunkRef} args={[null, null, treePositions.length]} receiveShadow>
        <cylinderGeometry args={[0.16, 0.28, 3.0, 8]} />
        <meshStandardMaterial color="#4a3728" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[null, null, treePositions.length]} receiveShadow>
        <dodecahedronGeometry args={[1.55, 1]} />
        <meshStandardMaterial color="#1f5138" roughness={0.84} />
      </instancedMesh>

      {/* Instanced Streetlamp Poles & Fixtures */}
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

      {/* Instanced Plaza Security Bollards */}
      <instancedMesh ref={bollardRef} args={[null, null, bollardPositions.length]}>
        <cylinderGeometry args={[0.12, 0.14, 0.9, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
      </instancedMesh>
    </group>
  );
}

// Walkable 3D Interior Building with split doorway colliders, interior floor, lighting, and interactive kiosks
function WalkableInteriorBuilding({ district: d, facade, sign, brickMats, nightAmount }) {
  const [bx, , bz] = d.position;
  const [w, h, depth] = d.size;
  const wallT = 0.6;
  const doorW = 4.8;
  const doorH = 4.2;
  const lobbyH = 5.4;
  const upperH = h - lobbyH;
  const windowGlow = THREE.MathUtils.lerp(0.18, 1.0, nightAmount);
  const isBrick = d.style === 'brick-university' || d.style === 'museum-rotunda';

  // Rotate entire building group around its center so local +Z is ALWAYS the front entrance!
  const sideW = Math.max(2, (w - doorW) / 2);

  return (
    <group position={[bx, 0, bz]} rotation={[0, d.doorYaw, 0]}>
      {/* Walkable Interior Floor Slab */}
      <RigidBody type="fixed">
        <CuboidCollider args={[w / 2, 0.1, depth / 2]} position={[0, 0.05, 0]} />
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <boxGeometry args={[w, 0.16, depth]} />
          <meshStandardMaterial color="#0b1322" metalness={0.55} roughness={0.25} />
        </mesh>
      </RigidBody>

      {/* Interior Accent Rug / Strip & Reception Hologram Desk */}
      <mesh position={[0, 0.19, -depth * 0.18]} receiveShadow>
        <boxGeometry args={[w * 0.55, 0.02, depth * 0.45]} />
        <meshStandardMaterial color="#0f1e36" emissive={d.color} emissiveIntensity={0.22} metalness={0.4} roughness={0.35} />
      </mesh>
      {/* Interior Reception / Kiosk Pedestal */}
      <RigidBody type="fixed">
        <CuboidCollider args={[1.6, 0.6, 0.6]} position={[0, 0.75, -depth * 0.25]} />
        <group position={[0, 0.18, -depth * 0.25]}>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.2, 1.1, 1.1]} />
            <meshStandardMaterial color="#111827" metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[0, 1.65, 0]}>
            <boxGeometry args={[2.6, 0.9, 0.08]} />
            <meshStandardMaterial color="#041524" emissive={d.color} emissiveIntensity={1.1} />
          </mesh>
          <mesh position={[0, 1.65, 0.05]}>
            <planeGeometry args={[2.4, 0.75]} />
            <meshBasicMaterial map={sign} />
          </mesh>
        </group>
      </RigidBody>

      {/* Interior Wall Display Panels & Building-Specific Holographic Modules */}
      <mesh position={[-w / 2 + 0.45, 2.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[depth * 0.55, 2.4]} />
        <meshStandardMaterial color="#081426" emissive={d.color} emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[w / 2 - 0.45, 2.5, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[depth * 0.55, 2.4]} />
        <meshStandardMaterial color="#081426" emissive={d.color} emissiveIntensity={0.45} />
      </mesh>

      {d.id === 'cybersecurity-center' && (
        <group position={[0, 2.75, -depth * 0.25]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.4, 0.04, 8, 28]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.6} />
          </mesh>
          <mesh position={[-2.2, -0.4, 0.5]} rotation={[0, 0.4, 0]}>
            <planeGeometry args={[1.7, 1.1]} />
            <meshStandardMaterial color="#03121e" emissive="#0ea5e9" emissiveIntensity={0.9} />
          </mesh>
          <mesh position={[2.2, -0.4, 0.5]} rotation={[0, -0.4, 0]}>
            <planeGeometry args={[1.7, 1.1]} />
            <meshStandardMaterial color="#03121e" emissive="#0ea5e9" emissiveIntensity={0.9} />
          </mesh>
        </group>
      )}

      {(d.id === 'project-dev-center' || d.id === 'research-lab') && (
        <group position={[0, 2.9, -depth * 0.25]}>
          <mesh>
            <icosahedronGeometry args={[0.72, 0]} />
            <meshStandardMaterial color={d.color} emissive={d.color} emissiveIntensity={1.5} wireframe />
          </mesh>
          <mesh rotation={[Math.PI / 2.4, 0.3, 0]}>
            <torusGeometry args={[1.15, 0.035, 8, 24]} />
            <meshStandardMaterial color={d.color} emissive={d.color} emissiveIntensity={1.3} />
          </mesh>
        </group>
      )}

      {(d.id === 'achievement-museum' || d.id === 'certification-hall') && (
        <group>
          {[-w * 0.28, w * 0.28].map((px, i) => (
            <group key={i} position={[px, 0.18, 0.8]}>
              <mesh position={[0, 0.65, 0]}>
                <cylinderGeometry args={[0.42, 0.52, 1.3, 12]} />
                <meshStandardMaterial color="#111827" metalness={0.75} roughness={0.25} />
              </mesh>
              <mesh position={[0, 1.75, 0]}>
                <octahedronGeometry args={[0.35, 0]} />
                <meshStandardMaterial color={d.color} emissive={d.color} emissiveIntensity={1.5} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Interior Ceiling Light */}
      <pointLight position={[0, 4.5, 0]} intensity={12} distance={w * 1.4} color="#e0f2fe" />

      {/* Ground Floor Perimeter Walls with Open Walkable Front Doorway (+Z side) */}
      <RigidBody type="fixed">
        {/* Back wall (-Z) */}
        <CuboidCollider args={[w / 2, lobbyH / 2, wallT / 2]} position={[0, lobbyH / 2, -depth / 2 + wallT / 2]} />
        <mesh position={[0, lobbyH / 2, -depth / 2 + wallT / 2]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[w, lobbyH, wallT]} />
          <meshStandardMaterial color="#131d31" metalness={0.5} roughness={0.4} />
        </mesh>

        {/* Left & Right glass curtain walls */}
        <CuboidCollider args={[wallT / 2, lobbyH / 2, depth / 2]} position={[-w / 2 + wallT / 2, lobbyH / 2, 0]} />
        <mesh position={[-w / 2 + wallT / 2, lobbyH / 2, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[wallT, lobbyH, depth]} />
          <meshStandardMaterial color="#14233b" metalness={0.75} roughness={0.2} transparent opacity={0.82} />
        </mesh>

        <CuboidCollider args={[wallT / 2, lobbyH / 2, depth / 2]} position={[w / 2 - wallT / 2, lobbyH / 2, 0]} />
        <mesh position={[w / 2 - wallT / 2, lobbyH / 2, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[wallT, lobbyH, depth]} />
          <meshStandardMaterial color="#14233b" metalness={0.75} roughness={0.2} transparent opacity={0.82} />
        </mesh>

        {/* Front Left Wall Pier */}
        <CuboidCollider args={[sideW / 2, lobbyH / 2, wallT / 2]} position={[-(doorW / 2 + sideW / 2), lobbyH / 2, depth / 2 - wallT / 2]} />
        <mesh position={[-(doorW / 2 + sideW / 2), lobbyH / 2, depth / 2 - wallT / 2]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[sideW, lobbyH, wallT]} />
          <meshStandardMaterial color="#17243b" metalness={0.7} roughness={0.25} />
        </mesh>

        {/* Front Right Wall Pier */}
        <CuboidCollider args={[sideW / 2, lobbyH / 2, wallT / 2]} position={[doorW / 2 + sideW / 2, lobbyH / 2, depth / 2 - wallT / 2]} />
        <mesh position={[doorW / 2 + sideW / 2, lobbyH / 2, depth / 2 - wallT / 2]} castShadow receiveShadow userData={{ camCollider: true }}>
          <boxGeometry args={[sideW, lobbyH, wallT]} />
          <meshStandardMaterial color="#17243b" metalness={0.7} roughness={0.25} />
        </mesh>

        {/* Door Lintel Header */}
        <CuboidCollider args={[doorW / 2, (lobbyH - doorH) / 2, wallT / 2]} position={[0, doorH + (lobbyH - doorH) / 2, depth / 2 - wallT / 2]} />
        <mesh position={[0, doorH + (lobbyH - doorH) / 2, depth / 2 - wallT / 2]} castShadow>
          <boxGeometry args={[doorW, lobbyH - doorH, wallT]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
        </mesh>

        {/* Upper Architectural Tower Floors (above lobby ceiling) */}
        <CuboidCollider args={[w / 2, upperH / 2, depth / 2]} position={[0, lobbyH + upperH / 2, 0]} />
        <Detailed distances={[0, 125]}>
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
            {/* Architectural Canopy & Crown */}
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
          {/* LOD Low-Detail Far Silhouette */}
          <mesh position={[0, lobbyH + upperH / 2, 0]}>
            <boxGeometry args={[w, upperH, depth]} />
            <meshStandardMaterial color="#131c2e" roughness={0.6} />
          </mesh>
        </Detailed>
      </RigidBody>

      {/* Exterior Illuminated Entrance Ring & Sign */}
      <mesh position={[0, 6.6, depth / 2 + 0.35]}>
        <planeGeometry args={[Math.min(w - 1, 13), 3.1]} />
        <meshBasicMaterial map={sign} />
      </mesh>
      <mesh position={[0, 0.04, depth / 2 + 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.9, 32]} />
        <meshStandardMaterial color={d.color} emissive={d.color} emissiveIntensity={1.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export default function ArchitecturalBuildings({ brickMats, nightAmount }) {
  const districtVisuals = useMemo(() => {
    return DISTRICTS.map((d) => ({
      district: d,
      facade: createSkyscraperFacadeTextures(d.color, d.style === 'brick-university' ? 'apartment' : 'glass'),
      sign: createBillboardTexture(d.name.toUpperCase(), d.subtitle, d.color),
    }));
  }, []);

  const fillerVisuals = useMemo(() => {
    return CITY_FILLER_BUILDINGS.map((b, i) => ({
      ...b,
      facade: createSkyscraperFacadeTextures(i % 2 === 0 ? '#38bdf8' : '#fbbf24', b.style === 'apartment' ? 'apartment' : 'glass'),
    }));
  }, []);

  const windowGlow = THREE.MathUtils.lerp(0.16, 0.95, nightAmount);

  return (
    <group>
      {districtVisuals.map((item) => (
        <WalkableInteriorBuilding
          key={item.district.id}
          district={item.district}
          facade={item.facade}
          sign={item.sign}
          brickMats={brickMats}
          nightAmount={nightAmount}
        />
      ))}

      {/* Background Urban Offices, Apartments & Shops with LOD */}
      {fillerVisuals.map((b, idx) => (
        <RigidBody key={idx} type="fixed">
          <CuboidCollider args={[b.size[0] / 2, b.size[1] / 2, b.size[2] / 2]} position={[b.pos[0], b.size[1] / 2, b.pos[2]]} />
          <Detailed distances={[0, 125]}>
            <group position={b.pos}>
              <mesh position={[0, b.size[1] / 2, 0]} castShadow receiveShadow userData={{ camCollider: true }}>
                <boxGeometry args={b.size} />
                <meshStandardMaterial
                  map={b.facade.map}
                  emissiveMap={b.facade.emissiveMap}
                  emissive="#ffffff"
                  emissiveIntensity={windowGlow}
                  metalness={0.55}
                  roughness={0.32}
                />
              </mesh>
              <mesh position={[0, b.size[1] + 1.1, 0]}>
                <boxGeometry args={[b.size[0] * 0.65, 2.2, b.size[2] * 0.65]} />
                <meshStandardMaterial color="#111827" metalness={0.7} roughness={0.35} />
              </mesh>
            </group>
            <mesh position={[b.pos[0], b.size[1] / 2, b.pos[2]]}>
              <boxGeometry args={b.size} />
              <meshStandardMaterial color="#131c2c" roughness={0.7} />
            </mesh>
          </Detailed>
        </RigidBody>
      ))}
    </group>
  );
}
