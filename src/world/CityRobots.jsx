import React, { memo, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

/**
 * Shared humanoid cyber-robot articulated mesh rig (patrol | security | service).
 * Optimized with lightweight geometry & smooth procedural walking/scanning animations.
 */
function HumanoidRobotVisual({ role = 'patrol', accent = '#00f5d4', refs }) {
  const isSecurity = role === 'security';
  const isService = role === 'service';
  const armorColor = isSecurity ? '#273244' : isService ? '#e2e8f0' : '#94a3b8';
  const trimColor = isSecurity ? '#111827' : isService ? '#334155' : '#1e293b';

  return (
    <group ref={refs.bodyRef}>
      {/* Articulated Left & Right Legs (hip pivot at y = 0.86) */}
      <group position={[0.16, 0.86, 0]} ref={refs.leftLegRef}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <capsuleGeometry args={[0.075, 0.3, 4, 8]} />
          <meshStandardMaterial color={trimColor} metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.44, 0]}>
          <sphereGeometry args={[0.075, 8, 8]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[0, -0.64, 0]} castShadow>
          <boxGeometry args={[0.13, 0.38, 0.16]} />
          <meshStandardMaterial color={armorColor} metalness={0.72} roughness={0.28} />
        </mesh>
        <mesh position={[0, -0.82, 0.04]}>
          <boxGeometry args={[0.15, 0.08, 0.24]} />
          <meshStandardMaterial color="#111827" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>

      <group position={[-0.16, 0.86, 0]} ref={refs.rightLegRef}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <capsuleGeometry args={[0.075, 0.3, 4, 8]} />
          <meshStandardMaterial color={trimColor} metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.44, 0]}>
          <sphereGeometry args={[0.075, 8, 8]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[0, -0.64, 0]} castShadow>
          <boxGeometry args={[0.13, 0.38, 0.16]} />
          <meshStandardMaterial color={armorColor} metalness={0.72} roughness={0.28} />
        </mesh>
        <mesh position={[0, -0.82, 0.04]}>
          <boxGeometry args={[0.15, 0.08, 0.24]} />
          <meshStandardMaterial color="#111827" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>

      {/* Pelvis & Cyber Torso */}
      <group ref={refs.torsoRef} position={[0, 0.9, 0]}>
        <mesh position={[0, 0.04, 0]}>
          <boxGeometry args={[0.38, 0.14, 0.24]} />
          <meshStandardMaterial color={trimColor} metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.34, 0]} castShadow>
          <boxGeometry args={[0.48, 0.48, 0.28]} />
          <meshStandardMaterial color={armorColor} metalness={0.7} roughness={0.25} />
        </mesh>
        {/* Glowing Core Reactor */}
        <mesh position={[0, 0.38, 0.15]}>
          <cylinderGeometry args={[0.075, 0.075, 0.04, 12]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.9} />
        </mesh>
        <mesh position={[0, 0.38, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 0.04, 12]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.9} />
        </mesh>
        {/* Shoulder Pauldrons */}
        {[-0.3, 0.3].map((sx, i) => (
          <mesh key={i} position={[sx, 0.54, 0]} castShadow>
            <boxGeometry args={[0.16, 0.14, 0.24]} />
            <meshStandardMaterial color={armorColor} metalness={0.75} roughness={0.24} />
          </mesh>
        ))}

        {/* Articulated Left & Right Arms */}
        <group position={[0.31, 0.48, 0]} ref={refs.leftArmRef}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.058, 0.34, 4, 8]} />
            <meshStandardMaterial color={armorColor} metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.45, 0.02]}>
            <boxGeometry args={[0.1, 0.12, 0.11]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7} />
          </mesh>
        </group>

        <group position={[-0.31, 0.48, 0]} ref={refs.rightArmRef}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.058, 0.34, 4, 8]} />
            <meshStandardMaterial color={armorColor} metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.45, 0.02]}>
            <boxGeometry args={[0.1, 0.12, 0.11]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7} />
          </mesh>
        </group>

        {/* Sculpted Head & Glowing Cyber Eyes / Visor */}
        <group position={[0, 0.74, 0]} ref={refs.headRef}>
          <mesh castShadow>
            <boxGeometry args={[0.26, 0.24, 0.26]} />
            <meshStandardMaterial color={armorColor} metalness={0.74} roughness={0.22} />
          </mesh>
          {/* Glowing Dual Eyes + Visor Strip */}
          <mesh position={[0, 0.02, 0.135]}>
            <boxGeometry args={[0.22, 0.065, 0.02]} />
            <meshStandardMaterial color="#050b14" roughness={0.2} />
          </mesh>
          <mesh position={[-0.055, 0.02, 0.146]}>
            <boxGeometry args={[0.055, 0.032, 0.015]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={2.5} />
          </mesh>
          <mesh position={[0.055, 0.02, 0.146]}>
            <boxGeometry args={[0.055, 0.032, 0.015]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={2.5} />
          </mesh>
          {/* Antenna / Comms Fin */}
          <mesh position={[0.12, 0.14, -0.04]}>
            <cylinderGeometry args={[0.012, 0.016, 0.18, 6]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.6} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

// Patrol / Security Robot patrolling waypoints with obstacle avoidance & head scanning
function AutonomousPatrolRobot({
  id,
  waypoints,
  role = 'patrol',
  accent = '#00f5d4',
  speed = 1.9,
  playerPosRef,
  playerVehicleInfoRef,
  robotPositionsRef,
}) {
  const rootRef = useRef();
  const bodyRef = useRef();
  const torsoRef = useRef();
  const headRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();

  const stateRef = useRef({
    wpIdx: 0,
    x: waypoints[0][0],
    z: waypoints[0][1],
    yaw: 0,
    cycle: Math.random() * 10,
    pauseTimer: 0,
    scanClock: Math.random() * 6,
  });

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const st = stateRef.current;

    if (robotPositionsRef?.current) {
      robotPositionsRef.current[id] = { x: st.x, z: st.z };
    }

    const p = playerPosRef?.current;
    const pv = playerVehicleInfoRef?.current;
    const distPlayer = p ? Math.hypot(p.x - st.x, p.z - st.z) : 999;
    const nearCar = pv && (Math.hypot(pv.carPos.x - st.x, pv.carPos.z - st.z) < 4.4 || Math.hypot(pv.bikePos.x - st.x, pv.bikePos.z - st.z) < 3.5);
    const blocked = distPlayer < 2.6 || nearCar;

    let moving = false;
    if (!blocked && waypoints.length > 1) {
      if (st.pauseTimer > 0) {
        st.pauseTimer -= dt;
      } else {
        const target = waypoints[st.wpIdx];
        const dx = target[0] - st.x;
        const dz = target[1] - st.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.35) {
          st.wpIdx = (st.wpIdx + 1) % waypoints.length;
          st.pauseTimer = role === 'security' ? 2.1 : 0.7;
        } else {
          moving = true;
          const step = Math.min(dist, speed * dt);
          st.x += (dx / dist) * step;
          st.z += (dz / dist) * step;

          const targetYaw = Math.atan2(dx, dz);
          let diff = targetYaw - st.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          st.yaw += diff * Math.min(1, dt * 8);
        }
      }
    } else if (distPlayer < 6.5 && p) {
      // Security & patrol bots turn head/body to acknowledge nearby visitor
      const targetYaw = Math.atan2(p.x - st.x, p.z - st.z);
      let diff = targetYaw - st.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      st.yaw += diff * Math.min(1, dt * 4);
    }

    if (rootRef.current) {
      rootRef.current.position.set(st.x, 0, st.z);
      rootRef.current.rotation.y = st.yaw;
    }

    st.scanClock += dt;
    if (moving) {
      st.cycle += dt * speed * 3.8;
      const swing = Math.sin(st.cycle) * 0.55;
      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.75;
      if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.75;
      if (torsoRef.current) torsoRef.current.position.y = 0.9 + Math.abs(Math.cos(st.cycle)) * 0.03;
    } else {
      const relax = Math.min(1, dt * 8);
      if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, relax);
      if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, relax);
      if (leftArmRef.current) leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, relax);
      if (rightArmRef.current) rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0, relax);
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(st.scanClock * 1.4) * 0.42;
    }
  });

  return (
    <group ref={rootRef} position={[waypoints[0][0], 0, waypoints[0][1]]}>
      <HumanoidRobotVisual
        role={role}
        accent={accent}
        refs={{ bodyRef, torsoRef, headRef, leftLegRef, rightLegRef, leftArmRef, rightArmRef }}
      />
      {role === 'security' && (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.55, 0.68, 20]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.1} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

// Service Robot inside lazy-loaded building interiors (patrols lobby, interacts politely near guests)
export const InteriorServiceRobot = memo(function InteriorServiceRobot({ color = '#00f5d4', radiusX = 2.6, zCenter = 1.6 }) {
  const rootRef = useRef();
  const bodyRef = useRef();
  const torsoRef = useRef();
  const headRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const clockRef = useRef(Math.random() * 6);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    clockRef.current += dt;
    const t = clockRef.current;

    const px = Math.sin(t * 0.55) * radiusX;
    const pz = zCenter + Math.cos(t * 0.55) * 0.85;
    const vx = Math.cos(t * 0.55) * radiusX * 0.55;
    const vz = -Math.sin(t * 0.55) * 0.85 * 0.55;

    if (rootRef.current) {
      rootRef.current.position.set(px, 0.03, pz);
      rootRef.current.rotation.y = Math.atan2(vx, vz);
    }
    const swing = Math.sin(t * 5.2) * 0.42;
    if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
    if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.65;
    if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.65;
    if (headRef.current) headRef.current.rotation.y = Math.sin(t * 1.6) * 0.45;
  });

  return (
    <group ref={rootRef} position={[0, 0.03, zCenter]} scale={0.92}>
      <HumanoidRobotVisual
        role="service"
        accent={color}
        refs={{ bodyRef, torsoRef, headRef, leftLegRef, rightLegRef, leftArmRef, rightArmRef }}
      />
    </group>
  );
});

const STREET_AND_SECURITY_ROBOTS = [
  // Street Patrol Robots (walk avenues & central plaza edges)
  { id: 'patrol-1', role: 'patrol', accent: '#00f5d4', speed: 2.0, waypoints: [[-10, -18], [-10, 18], [10, 18], [10, -18]] },
  { id: 'patrol-2', role: 'patrol', accent: '#38bdf8', speed: 1.9, waypoints: [[-37, -36], [-37, 36], [-11, 36], [-11, -36]] },
  { id: 'patrol-3', role: 'patrol', accent: '#0ea5e9', speed: 2.0, waypoints: [[37, 36], [37, -36], [11, -36], [11, 36]] },
  { id: 'patrol-4', role: 'patrol', accent: '#a855f7', speed: 1.85, waypoints: [[-36, 56], [36, 56]] },
  { id: 'patrol-5', role: 'patrol', accent: '#22d3ee', speed: 1.95, waypoints: [[36, -56], [-36, -56]] },
  // Security Robots guarding major SHADOW PROTOCOL buildings
  { id: 'sec-cmd', role: 'security', accent: '#00f5d4', speed: 1.4, waypoints: [[-29.5, -16], [-22.5, -16]] },
  { id: 'sec-cyber', role: 'security', accent: '#f43f5e', speed: 1.4, waypoints: [[22.5, -16], [29.5, -16]] },
  { id: 'sec-cert', role: 'security', accent: '#10b981', speed: 1.5, waypoints: [[-6, -65.5], [6, -65.5]] },
  { id: 'sec-recruit', role: 'security', accent: '#f43f5e', speed: 1.4, waypoints: [[-5, 64], [5, 64]] },
  { id: 'sec-proj', role: 'security', accent: '#a855f7', speed: 1.35, waypoints: [[-56, -28], [-56, -20]] },
  { id: 'sec-research', role: 'security', accent: '#38bdf8', speed: 1.35, waypoints: [[56, -20], [56, -28]] },
];

export const CityRobots = memo(function CityRobots({
  count = 11,
  playerPosRef,
  playerVehicleInfoRef,
  robotPositionsRef,
}) {
  const active = useMemo(() => STREET_AND_SECURITY_ROBOTS.slice(0, Math.max(5, count)), [count]);

  return (
    <group>
      {active.map((rob, idx) => (
        <AutonomousPatrolRobot
          key={rob.id}
          id={idx}
          role={rob.role}
          accent={rob.accent}
          speed={rob.speed}
          waypoints={rob.waypoints}
          playerPosRef={playerPosRef}
          playerVehicleInfoRef={playerVehicleInfoRef}
          robotPositionsRef={robotPositionsRef}
        />
      ))}
    </group>
  );
});
