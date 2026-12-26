import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { getDoorState } from './buildingRegistry';

// Reusable lightweight architectural furniture components
function OfficeDeskCluster({ position, rotationY = 0, accent = '#38bdf8' }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.08, 0.9]} />
        <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[-0.95, 0.36, 0]}>
        <boxGeometry args={[0.08, 0.72, 0.8]} />
        <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0.95, 0.36, 0]}>
        <boxGeometry args={[0.08, 0.72, 0.8]} />
        <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Dual Glowing Monitors */}
      <mesh position={[-0.45, 1.05, -0.22]} rotation={[0, 0.12, 0]}>
        <boxGeometry args={[0.72, 0.44, 0.04]} />
        <meshStandardMaterial color="#041524" emissive={accent} emissiveIntensity={0.85} />
      </mesh>
      <mesh position={[0.45, 1.05, -0.22]} rotation={[0, -0.12, 0]}>
        <boxGeometry args={[0.72, 0.44, 0.04]} />
        <meshStandardMaterial color="#041524" emissive={accent} emissiveIntensity={0.85} />
      </mesh>
      {/* Ergonomic Chair */}
      <mesh position={[0, 0.44, 0.72]}>
        <boxGeometry args={[0.56, 0.1, 0.52]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.82, 0.96]}>
        <boxGeometry args={[0.5, 0.68, 0.1]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>
    </group>
  );
}

function SofaLoungeSet({ position, rotationY = 0, accent = '#38bdf8' }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Sofa Base & Cushions */}
      <mesh position={[0, 0.25, 0]} receiveShadow>
        <boxGeometry args={[2.8, 0.42, 0.95]} />
        <meshStandardMaterial color="#1e293b" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.62, -0.38]}>
        <boxGeometry args={[2.8, 0.52, 0.2]} />
        <meshStandardMaterial color="#172033" roughness={0.78} />
      </mesh>
      {/* Glass Coffee Table */}
      <mesh position={[0, 0.34, 1.25]}>
        <boxGeometry args={[1.6, 0.06, 0.85]} />
        <meshStandardMaterial color="#0c263d" emissive={accent} emissiveIntensity={0.18} metalness={0.8} roughness={0.12} />
      </mesh>
      <mesh position={[0, 0.16, 1.25]}>
        <boxGeometry args={[1.2, 0.3, 0.5]} />
        <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.35} />
      </mesh>
    </group>
  );
}

function ServerRackUnit({ position, accent = '#38bdf8' }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.05, 2.9, 1.05]} />
        <meshStandardMaterial color="#0b1220" metalness={0.78} roughness={0.28} />
      </mesh>
      {[0.6, 1.1, 1.6, 2.1, 2.5].map((y, i) => (
        <mesh key={i} position={[0, y, 0.54]}>
          <boxGeometry args={[0.78, 0.08, 0.02]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={i % 2 === 0 ? 1.5 : 0.75} />
        </mesh>
      ))}
    </group>
  );
}

function ConferenceRoomSet({ position, accent = '#00f5d4' }) {
  return (
    <group position={position}>
      <RigidBody type="fixed">
        <CuboidCollider args={[1.6, 0.45, 0.9]} position={[0, 0.45, 0]} />
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.2, 0.1, 1.7]} />
          <meshStandardMaterial color="#0f1c30" metalness={0.65} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.36, 0]}>
          <boxGeometry args={[1.8, 0.7, 0.7]} />
          <meshStandardMaterial color="#0a1220" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.81, 0]}>
          <boxGeometry args={[1.8, 0.02, 0.6]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.65} />
        </mesh>
      </RigidBody>
      {[-1.0, 1.0].map((cx) =>
        [-1.15, 1.15].map((cz) => (
          <mesh key={`${cx}-${cz}`} position={[cx, 0.45, cz]}>
            <boxGeometry args={[0.48, 0.48, 0.48]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} />
          </mesh>
        ))
      )}
    </group>
  );
}

function GlassPartition({ position, args, accent = '#38bdf8' }) {
  return (
    <RigidBody type="fixed" position={position}>
      <CuboidCollider args={[args[0] / 2, args[1] / 2, args[2] / 2]} />
      <mesh userData={{ camCollider: true }}>
        <boxGeometry args={args} />
        <meshStandardMaterial color="#0f253d" emissive={accent} emissiveIntensity={0.12} transparent opacity={0.42} metalness={0.85} roughness={0.12} />
      </mesh>
    </RigidBody>
  );
}

function PottedPlant({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.28, 0.22, 0.6, 10]} />
        <meshStandardMaterial color="#1f2937" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <dodecahedronGeometry args={[0.48, 0]} />
        <meshStandardMaterial color="#15803d" roughness={0.82} />
      </mesh>
    </group>
  );
}

// Animated central holographic centerpiece responsive to player "Interact" prop boost
function AnimatedCenterpiece({ buildingId, kind, color, position }) {
  const ref = useRef();
  useFrame((_, dt) => {
    if (!ref.current) return;
    const st = getDoorState(buildingId);
    const boosted = st.propBoostUntil > Date.now();
    ref.current.rotation.y += dt * (boosted ? 2.4 : 0.65);
  });
  return (
    <group ref={ref} position={position}>
      {kind === 'wireframe' && (
        <>
          <mesh>
            <icosahedronGeometry args={[0.75, 0]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} wireframe />
          </mesh>
          <mesh rotation={[Math.PI / 2.4, 0.3, 0]}>
            <torusGeometry args={[1.15, 0.035, 8, 24]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.3} />
          </mesh>
        </>
      )}
      {kind === 'radar' && (
        <>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.35, 0.045, 8, 28]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.48, 0]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} />
          </mesh>
        </>
      )}
      {kind === 'ann' && (
        <>
          <mesh>
            <sphereGeometry args={[0.55, 14, 14]} />
            <meshStandardMaterial color="#0284c7" emissive="#38bdf8" emissiveIntensity={1.2} wireframe />
          </mesh>
          {[0, 1, 2, 3].map((n) => (
            <mesh key={n} position={[Math.cos((n * Math.PI) / 2) * 0.95, (n % 2 === 0 ? 0.25 : -0.25), Math.sin((n * Math.PI) / 2) * 0.95]}>
              <sphereGeometry args={[0.14, 8, 8]} />
              <meshStandardMaterial color="#00f5d4" emissive="#00f5d4" emissiveIntensity={1.6} />
            </mesh>
          ))}
        </>
      )}
      {kind === 'trophy' && (
        <mesh>
          <octahedronGeometry args={[0.55, 0]} />
          <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.6} />
        </mesh>
      )}
    </group>
  );
}

export default function BuildingInteriors({ building, sign }) {
  const { id, style, color, size } = building;
  const [w, , depth] = size;
  const xSpan = w * 0.31;
  const zBack = -depth * 0.26;

  // Reception desk / central station collider present cleanly in rear-center of all 18 buildings
  const renderReceptionBase = (labelY = 1.65) => (
    <RigidBody type="fixed">
      <CuboidCollider args={[1.65, 0.6, 0.6]} position={[0, 0.75, zBack]} />
      {/* Reception desk / central station placed cleanly on flush floor (y = 0.02m) */}
      <group position={[0, 0.02, zBack]}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.3, 1.1, 1.15]} />
          <meshStandardMaterial color="#27364d" metalness={0.55} roughness={0.3} />
        </mesh>
        <mesh position={[0, labelY, 0]}>
          <boxGeometry args={[2.6, 0.9, 0.08]} />
          <meshStandardMaterial color="#041524" emissive={color} emissiveIntensity={1.0} />
        </mesh>
        <mesh position={[0, labelY, 0.05]}>
          <planeGeometry args={[2.4, 0.75]} />
          <meshBasicMaterial map={sign} />
        </mesh>
      </group>
    </RigidBody>
  );

  // Portfolio Buildings (8 distinct architectural multi-room interiors)
  if (id === 'command-center') {
    return (
      <group>
        {renderReceptionBase()}
        <AnimatedCenterpiece buildingId={id} kind="radar" color="#00f5d4" position={[0, 2.95, zBack]} />
        <GlassPartition position={[-xSpan + 0.9, 2.5, -1.5]} args={[0.18, 4.6, depth * 0.48]} accent="#00f5d4" />
        <ConferenceRoomSet position={[xSpan + 0.3, 0.16, 0]} accent="#00f5d4" />
        <OfficeDeskCluster position={[-xSpan - 0.5, 0.16, -2.5]} rotationY={Math.PI / 2} accent="#00f5d4" />
        <SofaLoungeSet position={[-xSpan - 0.4, 0.16, 3.2]} rotationY={Math.PI / 2} accent="#00f5d4" />
        <PottedPlant position={[w * 0.4, 0.16, depth * 0.32]} />
      </group>
    );
  }

  if (id === 'cybersecurity-center') {
    return (
      <group>
        {renderReceptionBase()}
        <AnimatedCenterpiece buildingId={id} kind="radar" color="#38bdf8" position={[0, 2.95, zBack]} />
        {/* Isolated Glass Server Vault on Left Flank */}
        <GlassPartition position={[-xSpan + 1.1, 2.5, -1.0]} args={[0.18, 4.6, depth * 0.58]} accent="#38bdf8" />
        <ServerRackUnit position={[-xSpan - 0.8, 0.18, -3.5]} accent="#38bdf8" />
        <ServerRackUnit position={[-xSpan - 0.8, 0.18, -1.0]} accent="#00f5d4" />
        <ServerRackUnit position={[-xSpan - 0.8, 0.18, 1.5]} accent="#38bdf8" />
        {/* SOC Tier-1 Operations Desks on Right Flank */}
        <OfficeDeskCluster position={[xSpan + 0.3, 0.16, -2.2]} rotationY={-Math.PI / 2} accent="#38bdf8" />
        <OfficeDeskCluster position={[xSpan + 0.3, 0.16, 2.2]} rotationY={-Math.PI / 2} accent="#00f5d4" />
      </group>
    );
  }

  if (id === 'project-dev-center') {
    return (
      <group>
        {renderReceptionBase()}
        <AnimatedCenterpiece buildingId={id} kind="wireframe" color="#a855f7" position={[0, 3.05, zBack]} />
        <GlassPartition position={[xSpan - 1.1, 2.5, 0]} args={[0.18, 4.6, depth * 0.52]} accent="#a855f7" />
        {/* Hardware Prototyping & Dual-Monitor Dev Workbenches */}
        <OfficeDeskCluster position={[-xSpan - 0.6, 0.16, -2.4]} rotationY={Math.PI / 2} accent="#a855f7" />
        <OfficeDeskCluster position={[-xSpan - 0.6, 0.16, 2.4]} rotationY={Math.PI / 2} accent="#00f5d4" />
        {/* Secondary Floating Hologram Pods */}
        <AnimatedCenterpiece buildingId={id} kind="wireframe" color="#00f5d4" position={[xSpan + 0.5, 1.8, -3.0]} />
        <AnimatedCenterpiece buildingId={id} kind="radar" color="#a855f7" position={[xSpan + 0.5, 1.8, 2.8]} />
      </group>
    );
  }

  if (id === 'research-lab') {
    return (
      <group>
        {renderReceptionBase()}
        <AnimatedCenterpiece buildingId={id} kind="ann" color="#0ea5e9" position={[0, 3.05, zBack]} />
        {/* Glowing Acoustic Ocean Sensor Cylinder on Left */}
        <mesh position={[-xSpan - 0.5, 1.4, -1.5]}>
          <cylinderGeometry args={[1.1, 1.1, 2.4, 18]} />
          <meshStandardMaterial color="#0284c7" emissive="#0ea5e9" emissiveIntensity={0.55} transparent opacity={0.55} roughness={0.15} />
        </mesh>
        <ConferenceRoomSet position={[xSpan + 0.4, 0.16, 0]} accent="#38bdf8" />
        <PottedPlant position={[-xSpan - 0.6, 0.16, 3.8]} />
      </group>
    );
  }

  if (id === 'certification-hall') {
    return (
      <group>
        {renderReceptionBase()}
        {/* Grand Museum Colonnade & Trophy Plinths */}
        {[-w * 0.34, w * 0.34].map((px) =>
          [-3.2, 3.2].map((pz) => (
            <group key={`${px}-${pz}`} position={[px, 0.18, pz]}>
              <mesh position={[0, 2.4, 0]}>
                <cylinderGeometry args={[0.38, 0.46, 4.8, 12]} />
                <meshStandardMaterial color="#111827" metalness={0.75} roughness={0.25} />
              </mesh>
              <mesh position={[0, 1.6, 0]}>
                <torusGeometry args={[0.52, 0.04, 8, 20]} />
                <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={1.2} />
              </mesh>
            </group>
          ))
        )}
        <AnimatedCenterpiece buildingId={id} kind="trophy" color="#10b981" position={[-w * 0.2, 1.9, 1.2]} />
        <AnimatedCenterpiece buildingId={id} kind="trophy" color="#00f5d4" position={[w * 0.2, 1.9, 1.2]} />
        <SofaLoungeSet position={[0, 0.16, 3.6]} accent="#10b981" />
      </group>
    );
  }

  if (id === 'recruitment-hq') {
    return (
      <group>
        {renderReceptionBase()}
        {/* Glass-Walled Executive Interview Conference Suite on Right */}
        <GlassPartition position={[xSpan - 1.2, 2.5, -0.5]} args={[0.18, 4.6, depth * 0.56]} accent="#f43f5e" />
        <ConferenceRoomSet position={[xSpan + 0.5, 0.16, -0.5]} accent="#f43f5e" />
        {/* Visitor Waiting Lounge on Left */}
        <SofaLoungeSet position={[-xSpan - 0.5, 0.16, 1.2]} rotationY={Math.PI / 2} accent="#f43f5e" />
        <PottedPlant position={[-xSpan - 0.8, 0.16, -3.5]} />
      </group>
    );
  }

  if (id === 'education-campus') {
    return (
      <group>
        {renderReceptionBase()}
        {/* Sanjivani Lecture Desks & Academic Bookshelf Stacks */}
        <OfficeDeskCluster position={[-xSpan - 0.5, 0.16, -2.2]} rotationY={Math.PI / 2} accent="#22c55e" />
        <OfficeDeskCluster position={[-xSpan - 0.5, 0.16, 2.2]} rotationY={Math.PI / 2} accent="#22c55e" />
        <OfficeDeskCluster position={[xSpan + 0.5, 0.16, -2.2]} rotationY={-Math.PI / 2} accent="#22c55e" />
        {/* Academic Bookshelf Wall on Right */}
        <mesh position={[w / 2 - 0.9, 1.5, 2.5]}>
          <boxGeometry args={[0.6, 2.6, 3.4]} />
          <meshStandardMaterial color="#422006" roughness={0.8} />
        </mesh>
        <PottedPlant position={[xSpan + 0.4, 0.16, 4.2]} />
      </group>
    );
  }

  if (id === 'achievement-museum') {
    return (
      <group>
        {renderReceptionBase()}
        {/* Amber Rotunda Trophy Pedestals */}
        {[-xSpan - 0.4, xSpan + 0.4].map((px) =>
          [-2.8, 2.4].map((pz) => (
            <group key={`${px}-${pz}`} position={[px, 0.18, pz]}>
              <mesh position={[0, 0.65, 0]}>
                <cylinderGeometry args={[0.45, 0.55, 1.3, 12]} />
                <meshStandardMaterial color="#111827" metalness={0.78} roughness={0.22} />
              </mesh>
              <AnimatedCenterpiece buildingId={id} kind="trophy" color="#fbbf24" position={[0, 1.75, 0]} />
            </group>
          ))
        )}
      </group>
    );
  }

  // City Filler Buildings (10 real walkable, uniquely furnished interiors)
  if (style === 'apartment') {
    return (
      <group>
        {renderReceptionBase()}
        <SofaLoungeSet position={[-xSpan, 0.16, 0.4]} rotationY={Math.PI / 2} accent={color} />
        <GlassPartition position={[xSpan - 0.9, 2.5, -0.5]} args={[0.18, 4.6, depth * 0.5]} accent={color} />
        <OfficeDeskCluster position={[xSpan + 0.4, 0.16, 0]} rotationY={-Math.PI / 2} accent={color} />
        <PottedPlant position={[-xSpan, 0.16, -3.5]} />
      </group>
    );
  }

  if (style === 'datacenter') {
    return (
      <group>
        {renderReceptionBase()}
        {[-xSpan - 0.5, xSpan + 0.5].map((rx) =>
          [-3.0, 0, 3.0].map((rz) => (
            <ServerRackUnit key={`${rx}-${rz}`} position={[rx, 0.18, rz]} accent={color} />
          ))
        )}
        <AnimatedCenterpiece buildingId={id} kind="radar" color={color} position={[0, 2.9, zBack]} />
      </group>
    );
  }

  if (style === 'cafe') {
    return (
      <group>
        {renderReceptionBase()}
        <SofaLoungeSet position={[-xSpan + 0.2, 0.16, 1.0]} rotationY={Math.PI / 2} accent="#f59e0b" />
        {[1.5, -1.8].map((tz) => (
          <group key={tz} position={[xSpan - 0.3, 0.16, tz]}>
            <mesh position={[0, 0.42, 0]}>
              <cylinderGeometry args={[0.58, 0.22, 0.84, 12]} />
              <meshStandardMaterial color="#3f2718" roughness={0.6} />
            </mesh>
            <mesh position={[-0.75, 0.28, 0]}>
              <cylinderGeometry args={[0.22, 0.22, 0.52, 8]} />
              <meshStandardMaterial color="#1e293b" roughness={0.6} />
            </mesh>
          </group>
        ))}
        <PottedPlant position={[w * 0.36, 0.16, depth * 0.32]} />
      </group>
    );
  }

  if (style === 'retail') {
    return (
      <group>
        {renderReceptionBase()}
        {[-xSpan, xSpan].map((px, i) => (
          <group key={i} position={[px, 0.18, 0]}>
            <mesh position={[0, 0.5, 0]} castShadow>
              <boxGeometry args={[1.6, 0.9, 2.8]} />
              <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.25} />
            </mesh>
            <AnimatedCenterpiece buildingId={id} kind="wireframe" color={color} position={[0, 1.45, 0]} />
          </group>
        ))}
      </group>
    );
  }

  // Corporate Offices (NEXUS TOWER, SENTINEL PLAZA, QUANTUM CORP, HORIZON EXCHANGE)
  return (
    <group>
      {renderReceptionBase()}
      <GlassPartition position={[-xSpan + 0.9, 2.5, -0.5]} args={[0.18, 4.6, depth * 0.5]} accent={color} />
      <ConferenceRoomSet position={[xSpan + 0.2, 0.16, 0]} accent={color} />
      <OfficeDeskCluster position={[-xSpan - 0.3, 0.16, -2.0]} rotationY={Math.PI / 2} accent={color} />
      <SofaLoungeSet position={[-xSpan - 0.2, 0.16, 2.8]} rotationY={Math.PI / 2} accent={color} />
      <PottedPlant position={[w * 0.38, 0.16, depth * 0.32]} />
    </group>
  );
}
