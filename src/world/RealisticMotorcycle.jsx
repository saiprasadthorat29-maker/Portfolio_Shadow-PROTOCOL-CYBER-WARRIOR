import React from 'react';
import { useTexture } from '@react-three/drei';

/**
 * Realistic Two-Wheel Cyber Sportbike Visual (strictly 2 functional wheels, zero training/stabilizer wheels).
 * Supports axle-accurate front/rear wheel spin, steering fork + handlebar rotation,
 * reactive headlight & ground beam, brake taillight, blinking amber turn indicators,
 * suspension body pitch/heave, and optional articulated AI cyber rider.
 */
export default function RealisticMotorcycle({
  accent = '#00f5d4',
  bodyColor = '#1e293b',
  frontForkRef,
  frontWheelRef,
  rearWheelRef,
  brakeMatRef,
  leftIndMatRef,
  rightIndMatRef,
  headMatRef,
  beamMatRef,
  chassisGroupRef,
  withRider = false,
}) {
  const [carbonMap, carbonNorm] = useTexture(['/textures/Carbon.png', '/textures/Carbon_Normal.png']);

  return (
    <group ref={chassisGroupRef}>
      {/* 1. Rear Swingarm + Functional Rear Wheel (radius = 0.36m, planted on y = 0) */}
      <group position={[0, 0.36, -0.82]} ref={rearWheelRef}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.36, 0.36, 0.24, 24]} />
          <meshStandardMaterial color="#181c24" roughness={0.85} metalness={0.12} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.23, 0.23, 0.25, 20]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Disc Rotor */}
        <mesh position={[-0.125, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.16, 0.02, 18]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
        </mesh>
        {/* Crisp 4-Spoke Pattern for unmistakable wheel rotation */}
        <mesh>
          <boxGeometry args={[0.25, 0.44, 0.05]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.65} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <boxGeometry args={[0.25, 0.44, 0.05]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.65} />
        </mesh>
      </group>

      {/* Rear Swingarm Connecting Axle to Frame */}
      <mesh position={[0, 0.42, -0.45]} rotation={[0.14, 0, 0]}>
        <boxGeometry args={[0.24, 0.08, 0.78]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* 2. Steerable Front Fork Assembly + Functional Front Wheel (zero extra wheels) */}
      <group position={[0, 0, 0.65]} ref={frontForkRef}>
        <group position={[0, 0.36, 0.17]} ref={frontWheelRef}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.22, 24]} />
            <meshStandardMaterial color="#181c24" roughness={0.85} metalness={0.12} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.23, 0.23, 0.23, 20]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[0.115, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.17, 0.17, 0.02, 18]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.23, 0.44, 0.05]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.65} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <boxGeometry args={[0.23, 0.44, 0.05]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.65} />
          </mesh>
        </group>

        {/* Inverted Suspension Fork Tubes */}
        {[-0.14, 0.14].map((fx, i) => (
          <mesh key={i} position={[fx, 0.72, 0]} rotation={[-0.36, 0, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.032, 0.78, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
          </mesh>
        ))}

        {/* Steering Handlebars + Grips */}
        <mesh position={[0, 1.04, -0.15]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 0.72, 10]} />
          <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* Front Fender */}
        <mesh position={[0, 0.68, 0.14]} rotation={[0.18, 0, 0]}>
          <boxGeometry args={[0.24, 0.05, 0.42]} />
          <meshStandardMaterial color={bodyColor} metalness={0.7} roughness={0.25} />
        </mesh>
      </group>

      {/* Main Carbon Chassis, Engine & Fuel Tank */}
      <mesh position={[0, 0.66, 0.12]} rotation={[0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.44, 0.34, 1.35]} />
        <meshStandardMaterial map={carbonMap} normalMap={carbonNorm} color={bodyColor} metalness={0.55} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.84, 0.35]} rotation={[0.38, 0, 0]} castShadow>
        <boxGeometry args={[0.42, 0.24, 0.56]} />
        <meshStandardMaterial color={bodyColor} metalness={0.75} roughness={0.22} />
      </mesh>
      {/* Side Engine Casing & Accent Trim */}
      <mesh position={[0, 0.46, 0.06]}>
        <boxGeometry args={[0.38, 0.28, 0.52]} />
        <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.26} />
      </mesh>
      <mesh position={[0, 0.8, -0.35]} rotation={[-0.08, 0, 0]} castShadow>
        <boxGeometry args={[0.32, 0.12, 0.58]} />
        <meshStandardMaterial color="#18181b" roughness={0.9} />
      </mesh>

      {/* Twin Exhaust Pipes */}
      {[-0.18, 0.18].map((ex, i) => (
        <mesh key={i} position={[ex, 0.42, -0.68]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
          <cylinderGeometry args={[0.042, 0.05, 0.65, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.22} />
        </mesh>
      ))}

      {/* Headlight + Subtle Ground Road Cone */}
      <mesh position={[0, 0.82, 0.82]}>
        <boxGeometry args={[0.24, 0.09, 0.05]} />
        <meshStandardMaterial ref={headMatRef} color="#f8fafc" emissive="#e0f2fe" emissiveIntensity={1.8} />
      </mesh>
      <mesh position={[0, 0.045, 3.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.35, 4.2]} />
        <meshBasicMaterial ref={beamMatRef} color="#bae6fd" transparent opacity={0.1} depthWrite={false} />
      </mesh>

      {/* Brake Taillight + Left/Right Turn Indicators */}
      <mesh position={[0, 0.76, -0.78]}>
        <boxGeometry args={[0.24, 0.07, 0.05]} />
        <meshStandardMaterial ref={brakeMatRef} color="#ef4444" emissive="#ef4444" emissiveIntensity={0.7} />
      </mesh>
      <mesh position={[0.2, 0.76, -0.74]}>
        <boxGeometry args={[0.09, 0.06, 0.05]} />
        <meshStandardMaterial ref={leftIndMatRef} color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.08} />
      </mesh>
      <mesh position={[-0.2, 0.76, -0.74]}>
        <boxGeometry args={[0.09, 0.06, 0.05]} />
        <meshStandardMaterial ref={rightIndMatRef} color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.08} />
      </mesh>

      {/* Optional Articulated Cyber Rider (mounted on Autonomous AI City Bikes) */}
      {withRider && (
        <group position={[0, 0.84, -0.22]}>
          <mesh position={[0, 0.28, 0.14]} rotation={[0.42, 0, 0]} castShadow>
            <boxGeometry args={[0.36, 0.44, 0.22]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.45} />
          </mesh>
          {/* Rider Helmet & Glowing Visor */}
          <mesh position={[0, 0.58, 0.28]} castShadow>
            <sphereGeometry args={[0.14, 12, 12]} />
            <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.58, 0.39]}>
            <boxGeometry args={[0.18, 0.06, 0.05]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.8} />
          </mesh>
          {/* Rider Arms gripping handlebars */}
          {[-0.22, 0.22].map((ax, i) => (
            <mesh key={i} position={[ax, 0.3, 0.42]} rotation={[-0.95, 0, 0]}>
              <cylinderGeometry args={[0.045, 0.04, 0.46, 8]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
