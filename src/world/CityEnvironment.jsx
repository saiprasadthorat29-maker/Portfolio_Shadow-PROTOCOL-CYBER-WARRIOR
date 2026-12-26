import React, { Suspense, memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sky, Stars, useAnimations, useGLTF, useTexture } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { SkeletonUtils } from 'three-stdlib';
import ArchitecturalBuildings, { InstancedCityFurniture } from './ArchitecturalBuildings';
import { CityRobots } from './CityRobots';
import RealisticMotorcycle from './RealisticMotorcycle';
import { renderPdfUrlToDataUrl } from '../utils/pdfPreview';
import { ALL_BUILDINGS } from '../data/districts';
import { QUALITY_PRESETS } from './qualityConfig';
import { buildRiggedCarInstance, buildVariantVehicleInstance } from './vehicleRig';
import {
  CITY_BIKE_ROUTES,
  CITY_TRAFFIC_ROUTES,
  INTERSECTIONS,
  SIGNAL_CYCLE,
  isAxisRed,
  sampleLoopAtDistance,
  stepSignalTimer,
} from './trafficSystem';
import {
  createBillboardTexture,
  createCertLabelTexture,
  createRoadTextures,
  createSidewalkTexture,
} from './textures';

function ParkBench({ position, rotationY = 0 }) {
  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[1.0, 0.45, 0.3]} position={[0, 0.45, 0]} />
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
    </RigidBody>
  );
}

function TrafficSignal({ position, rotationY = 0, phase, ewAxis = false }) {
  const isGreen = ewAxis ? phase === SIGNAL_CYCLE.EW_GREEN : phase === SIGNAL_CYCLE.NS_GREEN;
  const isAmber = ewAxis ? phase === SIGNAL_CYCLE.EW_AMBER : phase === SIGNAL_CYCLE.NS_AMBER;
  const isRed = !isGreen && !isAmber;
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
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={isRed ? 2.4 : 0.08} />
        </mesh>
        <mesh position={[0, 0, 0.17]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={isAmber ? 2.4 : 0.08} />
        </mesh>
        <mesh position={[0, -0.28, 0.17]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={isGreen ? 2.4 : 0.08} />
        </mesh>
      </group>
    </group>
  );
}

// Stateful NPC Pedestrian (sidewalk & crosswalk-aware walking, pauses for signals/vehicles/player)
function StatefulPedestrian({
  id = 0,
  startPos,
  axis = 'z',
  min,
  max,
  speed = 1.75,
  tint = '#38bdf8',
  playerPosRef,
  playerVehicleInfoRef,
  pedPositionsRef,
  trafficPositionsRef,
  crosswalkAxis = null,
  signalPhase = 0,
  shadows = true,
}) {
  const gltf = useGLTF('/models/Xbot.glb', '/draco/');
  const npcScene = useMemo(() => {
    const cloned = SkeletonUtils.clone(gltf.scene);
    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = shadows;
        if (obj.material) {
          obj.material = obj.material.clone();
          if ((obj.material.name || '').toLowerCase().includes('joints')) {
            obj.material.color = new THREE.Color(tint);
            obj.material.emissive = new THREE.Color(tint);
            obj.material.emissiveIntensity = 0.45;
          } else {
            obj.material.color = new THREE.Color('#1f2937');
          }
        }
      }
    });
    return cloned;
  }, [gltf, tint, shadows]);

  const ref = useRef();
  const { actions } = useAnimations(gltf.animations, ref);
  const stateRef = useRef({
    pos: startPos[axis === 'z' ? 2 : 0],
    dir: 1,
    pauseTimer: 0,
    mode: 'walk',
  });

  useEffect(() => {
    const walkAction = actions?.walk || actions?.Walk;
    walkAction?.reset().play();
  }, [actions]);

  const switchNpcAnim = (nextMode) => {
    if (stateRef.current.mode === nextMode || !actions) return;
    const prevAct = stateRef.current.mode === 'walk' ? actions.walk : actions.idle;
    const nextAct = nextMode === 'walk' ? actions.walk : actions.idle;
    if (nextAct) {
      prevAct?.fadeOut(0.22);
      nextAct.reset().fadeIn(0.22).play();
    }
    stateRef.current.mode = nextMode;
  };

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const st = stateRef.current;

    const curX = axis === 'z' ? startPos[0] : st.pos;
    const curZ = axis === 'z' ? st.pos : startPos[2];

    if (pedPositionsRef?.current) {
      pedPositionsRef.current[id] = { x: curX, z: curZ };
    }

    // Yield if player or player vehicle is right in front
    const p = playerPosRef?.current;
    const pv = playerVehicleInfoRef?.current;
    const nearPlayer = p ? Math.hypot(curX - p.x, curZ - p.z) < 2.6 : false;
    const nearPlayerVeh =
      pv &&
      (Math.hypot(curX - pv.carPos.x, curZ - pv.carPos.z) < 4.5 ||
        Math.hypot(curX - pv.bikePos.x, curZ - pv.bikePos.z) < 3.6);

    // Crosswalk behavior: wait at curb edge (~7.3m..8.5m from road center) if traffic signal is green for cars or car is close
    let waitForCrossing = false;
    if (crosswalkAxis) {
      const roadCoord = axis === 'z' ? curZ : curX;
      const nextCoord = roadCoord + st.dir * speed * dt;
      const atCurbEntering = Math.abs(roadCoord) >= 6.8 && Math.abs(roadCoord) <= 8.6 && Math.abs(nextCoord) < Math.abs(roadCoord);
      if (atCurbEntering) {
        const carsMovingAcross = !isAxisRed(signalPhase, crosswalkAxis);
        let carClose = false;
        for (const tc of trafficPositionsRef?.current || []) {
          if (tc && Math.hypot(curX - tc.x, curZ - tc.z) < 12) {
            carClose = true;
            break;
          }
        }
        if (carsMovingAcross || carClose) waitForCrossing = true;
      }
    }

    if (nearPlayer || nearPlayerVeh || waitForCrossing) {
      switchNpcAnim('idle');
    } else if (st.pauseTimer > 0) {
      st.pauseTimer -= dt;
      switchNpcAnim('idle');
    } else {
      switchNpcAnim('walk');
      st.pos += st.dir * speed * dt;
      if (st.pos >= max) {
        st.pos = max;
        st.dir = -1;
        st.pauseTimer = 1.4;
      } else if (st.pos <= min) {
        st.pos = min;
        st.dir = 1;
        st.pauseTimer = 1.4;
      }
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

const sharedThumbLoader = new THREE.TextureLoader();

function CertHologramFrame({ cert, posX, posZ, onRegisterMeta }) {
  const [thumbTex, setThumbTex] = useState(null);
  const labelTex = useMemo(() => createCertLabelTexture(cert.title, cert.issuer), [cert]);

  useEffect(() => {
    onRegisterMeta?.(cert, posX, posZ);
    let cancelled = false;
    const isValidThumb = cert.thumbnailUrl && !String(cert.thumbnailUrl).includes('profile-avatar');
    const sourceUrl = isValidThumb ? cert.thumbnailUrl : cert.fileType === 'image' ? cert.fileUrl : null;

    const loadImg = (url) => {
      sharedThumbLoader.load(
        url,
        (tex) => {
          if (cancelled) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.generateMipmaps = false;
          tex.minFilter = THREE.LinearFilter;
          setThumbTex(tex);
        },
        undefined,
        () => {}
      );
    };

    if (sourceUrl) {
      loadImg(sourceUrl);
    } else if (cert.fileType === 'pdf' && cert.fileUrl) {
      renderPdfUrlToDataUrl(cert.fileUrl)
        .then((dataUrl) => {
          if (!cancelled && dataUrl) loadImg(dataUrl);
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [cert, posX, posZ, onRegisterMeta]);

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
        {thumbTex ? <meshBasicMaterial map={thumbTex} /> : <meshStandardMaterial color="#062834" emissive="#0ea5e9" emissiveIntensity={0.35} />}
      </mesh>
      <mesh position={[0, 2.05, -0.05]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.98, 2.0]} />
        {thumbTex ? <meshBasicMaterial map={thumbTex} /> : <meshStandardMaterial color="#062834" emissive="#0ea5e9" emissiveIntensity={0.35} />}
      </mesh>
      <mesh position={[0, 0.9, 0.14]}>
        <planeGeometry args={[2.9, 0.72]} />
        <meshBasicMaterial map={labelTex} transparent />
      </mesh>
    </group>
  );
}

// Continuous Multi-Route Traffic AI with synchronized wheel spin, steering, suspension & avoidance
function CityVehicleFleet({
  qualityPreset,
  playerPosRef,
  playerVehicleInfoRef,
  pedPositionsRef,
  robotPositionsRef,
  trafficPositionsRef,
  signalPhase,
  nightAmount = 0.25,
  onTrafficTelemetry,
}) {
  const carGltf = useGLTF('/models/CarConcept.glb', '/draco/');
  const trafficCarsRef = useRef([]);
  const radarTimerRef = useRef(0);

  const parkedCars = useMemo(
    () => [
      {
        rig: buildRiggedCarInstance(carGltf.scene, { paintHex: '#2563eb', shadows: qualityPreset.shadows }),
        pos: [-16, 0, -6.5],
        yaw: Math.PI / 2,
      },
      {
        rig: buildVariantVehicleInstance({ variant: 'cruiser', paintHex: '#0ea5e9', shadows: qualityPreset.shadows }),
        pos: [16, 0, -6.5],
        yaw: -Math.PI / 2,
      },
      {
        rig: buildVariantVehicleInstance({ variant: 'shuttle', paintHex: '#10b981', shadows: qualityPreset.shadows }),
        pos: [-38, 0, 14],
        yaw: 0,
      },
      {
        rig: buildRiggedCarInstance(carGltf.scene, { paintHex: '#f59e0b', shadows: qualityPreset.shadows }),
        pos: [38, 0, -14],
        yaw: Math.PI,
      },
    ],
    [carGltf, qualityPreset.shadows]
  );

  const trafficAgents = useMemo(
    () =>
      CITY_TRAFFIC_ROUTES.slice(0, qualityPreset.trafficCount).map((route) => {
        const initSample = sampleLoopAtDistance(route.loop, route.startDist);
        const rig =
          route.variant === 'cruiser' || route.variant === 'shuttle'
            ? buildVariantVehicleInstance({
                variant: route.variant,
                paintHex: route.paint,
                shadows: qualityPreset.shadows,
              })
            : buildRiggedCarInstance(carGltf.scene, {
                paintHex: route.paint,
                shadows: qualityPreset.shadows,
              });
        return {
          route,
          rig,
          s: route.startDist,
          speed: route.baseSpeed * 0.7,
          x: initSample.x,
          z: initSample.z,
          yaw: initSample.yaw,
        };
      }),
    [carGltf, qualityPreset.shadows, qualityPreset.trafficCount]
  );

  const bikeGroupRefs = useRef([]);
  const bikeAnimRefs = useRef(
    CITY_BIKE_ROUTES.map(() => ({
      frontForkRef: { current: null },
      frontWheelRef: { current: null },
      rearWheelRef: { current: null },
      brakeMatRef: { current: null },
      leftIndMatRef: { current: null },
      rightIndMatRef: { current: null },
      headMatRef: { current: null },
      beamMatRef: { current: null },
      chassisGroupRef: { current: null },
      spin: 0,
      steer: 0,
      lean: 0,
    }))
  );

  const bikeAgents = useMemo(
    () =>
      CITY_BIKE_ROUTES.map((route) => {
        const initSample = sampleLoopAtDistance(route.loop, route.startDist);
        return {
          route,
          s: route.startDist,
          speed: route.baseSpeed * 0.75,
          x: initSample.x,
          z: initSample.z,
          yaw: initSample.yaw,
        };
      }),
    []
  );

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const radarTraffic = [];
    const pNow = playerPosRef?.current;
    const pv = playerVehicleInfoRef?.current;
    const peds = pedPositionsRef?.current || [];
    const robots = robotPositionsRef?.current || [];

    // 1. Evaluate obstacle & signal distances from each car's current pose
    for (let i = 0; i < trafficAgents.length; i++) {
      const car = trafficAgents[i];
      const group = trafficCarsRef.current[i];
      if (!group) continue;

      const sample = sampleLoopAtDistance(car.route.loop, car.s);
      const fwdX = Math.sin(sample.yaw);
      const fwdZ = Math.cos(sample.yaw);

      // Slow gently on corners, cruise smoothly on straightaways
      let targetSpeed = sample.isCorner ? Math.min(car.route.baseSpeed, 7.6) : car.route.baseSpeed;
      let braking = false;

      // A. Controlled Intersection Traffic Light Check (stop at stop line 7.2..12.5m before intersection)
      const moveAxis = Math.abs(fwdZ) >= Math.abs(fwdX) ? 'z' : 'x';
      const axisRed = isAxisRed(signalPhase, moveAxis);
      for (const inter of INTERSECTIONS) {
        const dx = inter.x - sample.x;
        const dz = inter.z - sample.z;
        const dot = dx * fwdX + dz * fwdZ;
        const lat = Math.abs(-fwdZ * dx + fwdX * dz);
        if (dot > 7.2 && dot < 12.6 && lat < 6.0) {
          if (axisRed) {
            targetSpeed = 0;
            braking = true;
            break;
          }
          for (let j = 0; j < trafficAgents.length; j++) {
            if (i === j) continue;
            const other = trafficAgents[j];
            if (Math.hypot(other.x - inter.x, other.z - inter.z) < 6.5) {
              const headingDot = fwdX * Math.sin(other.yaw) + fwdZ * Math.cos(other.yaw);
              if (headingDot < 0.5) {
                targetSpeed = 0;
                braking = true;
                break;
              }
            }
          }
        }
      }

      // B. Forward Car-to-Car & Bike Convoy Spacing
      for (let j = 0; j < trafficAgents.length; j++) {
        if (i === j) continue;
        const other = trafficAgents[j];
        const dx = other.x - sample.x;
        const dz = other.z - sample.z;
        const dot = dx * fwdX + dz * fwdZ;
        const lat = Math.abs(-fwdZ * dx + fwdX * dz);
        if (dot > 0.5 && dot < 13.5 && lat < 2.65) {
          const sameHeading = fwdX * Math.sin(other.yaw) + fwdZ * Math.cos(other.yaw);
          if (sameHeading > 0.35 || dot < 8.5) {
            if (dot < 6.8) {
              targetSpeed = 0;
              braking = true;
            } else {
              const gapFactor = (dot - 6.5) / 7.0;
              const matchSpd = Math.max(0, other.speed * 0.95) * gapFactor + 1.5 * gapFactor;
              if (matchSpd < targetSpeed) {
                targetSpeed = matchSpd;
                if (matchSpd < car.speed - 0.8) braking = true;
              }
            }
          }
        }
      }

      // C. Player, Player Vehicles, AI Bikes, Pedestrians & Robots Avoidance
      const checkObstacle = (ox, oz, stopDist, slowDist) => {
        const dx = ox - sample.x;
        const dz = oz - sample.z;
        const dot = dx * fwdX + dz * fwdZ;
        const lat = Math.abs(-fwdZ * dx + fwdX * dz);
        if (dot > 0.5 && dot < slowDist && lat < 2.55) {
          if (dot < stopDist) {
            targetSpeed = 0;
            braking = true;
          } else {
            const cap = car.route.baseSpeed * ((dot - stopDist) / (slowDist - stopDist)) * 0.65;
            if (cap < targetSpeed) {
              targetSpeed = cap;
              braking = true;
            }
          }
        }
      };

      if (pNow && !pv?.inVehicle) checkObstacle(pNow.x, pNow.z, 6.2, 11.5);
      if (pv?.carPos) checkObstacle(pv.carPos.x, pv.carPos.z, 7.2, 13.0);
      if (pv?.bikePos) checkObstacle(pv.bikePos.x, pv.bikePos.z, 6.8, 12.0);
      for (const bk of bikeAgents) checkObstacle(bk.x, bk.z, 6.4, 11.5);
      for (const ped of peds) {
        if (ped) checkObstacle(ped.x, ped.z, 6.0, 10.5);
      }
      for (const rob of robots) {
        if (rob) checkObstacle(rob.x, rob.z, 6.0, 10.5);
      }

      // D. Smooth Acceleration / Braking & Continuous Loop Progression (Zero Teleportation!)
      if (car.speed < targetSpeed) {
        car.speed = Math.min(targetSpeed, car.speed + 7.5 * dt);
      } else if (car.speed > targetSpeed) {
        car.speed = Math.max(targetSpeed, car.speed - 17.5 * dt);
      }

      car.s = (car.s + car.speed * dt) % car.route.loop.totalLen;
      const nextPose = sampleLoopAtDistance(car.route.loop, car.s);
      car.x = nextPose.x;
      car.z = nextPose.z;
      car.yaw = nextPose.yaw;

      group.position.set(car.x, 0, car.z);
      group.rotation.y = car.yaw;

      const cornerSteer = Math.max(-0.45, Math.min(0.45, nextPose.turnDelta * 2.1));
      car.rig.updateRig(dt, {
        speed: car.speed,
        steerInput: cornerSteer,
        braking: braking || car.speed < 0.25,
        nightAmount,
      });

      const posSnap = { x: car.x, z: car.z };
      radarTraffic.push(posSnap);
      if (trafficPositionsRef?.current) {
        trafficPositionsRef.current[i] = posSnap;
      }
    }

    // 2. Automatic Two-Wheel AI City Motorcycles (continuous routes, smooth lean, 2-wheel spin, indicators & avoidance)
    const blinkOn = Math.sin(state.clock.elapsedTime * 13) > 0;
    for (let bIdx = 0; bIdx < bikeAgents.length; bIdx++) {
      const bk = bikeAgents[bIdx];
      const bGroup = bikeGroupRefs.current[bIdx];
      const rigRefs = bikeAnimRefs.current[bIdx];
      if (!bGroup || !rigRefs) continue;

      const sample = sampleLoopAtDistance(bk.route.loop, bk.s);
      const fwdX = Math.sin(sample.yaw);
      const fwdZ = Math.cos(sample.yaw);

      let targetSpeed = sample.isCorner ? Math.min(bk.route.baseSpeed, 8.8) : bk.route.baseSpeed;
      let braking = false;

      const moveAxis = Math.abs(fwdZ) >= Math.abs(fwdX) ? 'z' : 'x';
      const axisRed = isAxisRed(signalPhase, moveAxis);
      for (const inter of INTERSECTIONS) {
        const dx = inter.x - sample.x;
        const dz = inter.z - sample.z;
        const dot = dx * fwdX + dz * fwdZ;
        const lat = Math.abs(-fwdZ * dx + fwdX * dz);
        if (dot > 6.5 && dot < 11.8 && lat < 5.5 && axisRed) {
          targetSpeed = 0;
          braking = true;
          break;
        }
      }

      const checkBikeObs = (ox, oz, stopD, slowD) => {
        const dx = ox - sample.x;
        const dz = oz - sample.z;
        const dot = dx * fwdX + dz * fwdZ;
        const lat = Math.abs(-fwdZ * dx + fwdX * dz);
        if (dot > 0.5 && dot < slowD && lat < 2.2) {
          if (dot < stopD) {
            targetSpeed = 0;
            braking = true;
          } else {
            const cap = bk.route.baseSpeed * ((dot - stopD) / (slowD - stopD)) * 0.65;
            if (cap < targetSpeed) {
              targetSpeed = cap;
              braking = true;
            }
          }
        }
      };

      for (const car of trafficAgents) checkBikeObs(car.x, car.z, 6.4, 12.0);
      for (let k = 0; k < bikeAgents.length; k++) {
        if (k !== bIdx) checkBikeObs(bikeAgents[k].x, bikeAgents[k].z, 5.5, 10.0);
      }
      if (pNow && !pv?.inVehicle) checkBikeObs(pNow.x, pNow.z, 5.8, 10.5);
      if (pv?.carPos) checkBikeObs(pv.carPos.x, pv.carPos.z, 6.4, 12.0);
      if (pv?.bikePos) checkBikeObs(pv.bikePos.x, pv.bikePos.z, 5.8, 10.5);
      for (const ped of peds) if (ped) checkBikeObs(ped.x, ped.z, 5.4, 9.5);
      for (const rob of robots) if (rob) checkBikeObs(rob.x, rob.z, 5.4, 9.5);

      if (bk.speed < targetSpeed) bk.speed = Math.min(targetSpeed, bk.speed + 8.5 * dt);
      else if (bk.speed > targetSpeed) bk.speed = Math.max(targetSpeed, bk.speed - 19 * dt);

      bk.s = (bk.s + bk.speed * dt) % bk.route.loop.totalLen;
      const nextPose = sampleLoopAtDistance(bk.route.loop, bk.s);
      bk.x = nextPose.x;
      bk.z = nextPose.z;
      bk.yaw = nextPose.yaw;

      const targetSteer = Math.max(-0.42, Math.min(0.42, nextPose.turnDelta * 2.2));
      const targetLean = THREE.MathUtils.clamp(-targetSteer * (bk.speed / 13) * 0.42, -0.22, 0.22);
      rigRefs.steer = THREE.MathUtils.lerp(rigRefs.steer, targetSteer, Math.min(1, dt * 10));
      rigRefs.lean = THREE.MathUtils.lerp(rigRefs.lean, targetLean, Math.min(1, dt * 8));
      rigRefs.spin = (rigRefs.spin + (bk.speed / 0.36) * dt) % (Math.PI * 200);

      bGroup.position.set(bk.x, 0, bk.z);
      bGroup.rotation.set(0, bk.yaw, rigRefs.lean, 'YXZ');

      if (rigRefs.frontWheelRef.current) rigRefs.frontWheelRef.current.rotation.x = rigRefs.spin;
      if (rigRefs.rearWheelRef.current) rigRefs.rearWheelRef.current.rotation.x = rigRefs.spin;
      if (rigRefs.frontForkRef.current) rigRefs.frontForkRef.current.rotation.y = rigRefs.steer;
      if (rigRefs.brakeMatRef.current) rigRefs.brakeMatRef.current.emissiveIntensity = braking || bk.speed < 0.25 ? 2.8 : 0.7;
      if (rigRefs.headMatRef.current) rigRefs.headMatRef.current.emissiveIntensity = nightAmount > 0.25 ? 2.6 : 1.6;
      if (rigRefs.beamMatRef.current) rigRefs.beamMatRef.current.opacity = nightAmount > 0.2 ? 0.14 + nightAmount * 0.12 : 0.06;
      if (rigRefs.leftIndMatRef.current) rigRefs.leftIndMatRef.current.emissiveIntensity = targetSteer > 0.12 && blinkOn ? 2.8 : 0.08;
      if (rigRefs.rightIndMatRef.current) rigRefs.rightIndMatRef.current.emissiveIntensity = targetSteer < -0.12 && blinkOn ? 2.8 : 0.08;

      const bSnap = { x: bk.x, z: bk.z };
      radarTraffic.push(bSnap);
      if (trafficPositionsRef?.current) {
        trafficPositionsRef.current[trafficAgents.length + bIdx] = bSnap;
      }
    }

    radarTimerRef.current += dt;
    if (radarTimerRef.current >= 0.25) {
      radarTimerRef.current = 0;
      onTrafficTelemetry?.(radarTraffic);
    }
  });

  return (
    <>
      {parkedCars.map((pc, idx) => (
        <RigidBody key={idx} type="fixed" position={pc.pos} rotation={[0, pc.yaw, 0]}>
          <CuboidCollider args={[1.05, 0.65, 2.2]} position={[0, 0.65, 0]} />
          <primitive object={pc.rig.root} />
        </RigidBody>
      ))}
      {trafficAgents.map((agent, idx) => (
        <group
          key={agent.route.id}
          ref={(el) => {
            trafficCarsRef.current[idx] = el;
          }}
        >
          <primitive object={agent.rig.root} />
        </group>
      ))}
      {bikeAgents.map((agent, idx) => (
        <group
          key={agent.route.id}
          ref={(el) => {
            bikeGroupRefs.current[idx] = el;
          }}
          position={[agent.x, 0, agent.z]}
          rotation={[0, agent.yaw, 0]}
        >
          <RealisticMotorcycle
            accent={agent.route.accent}
            bodyColor={agent.route.bodyColor}
            frontForkRef={bikeAnimRefs.current[idx].frontForkRef}
            frontWheelRef={bikeAnimRefs.current[idx].frontWheelRef}
            rearWheelRef={bikeAnimRefs.current[idx].rearWheelRef}
            brakeMatRef={bikeAnimRefs.current[idx].brakeMatRef}
            leftIndMatRef={bikeAnimRefs.current[idx].leftIndMatRef}
            rightIndMatRef={bikeAnimRefs.current[idx].rightIndMatRef}
            headMatRef={bikeAnimRefs.current[idx].headMatRef}
            beamMatRef={bikeAnimRefs.current[idx].beamMatRef}
            chassisGroupRef={bikeAnimRefs.current[idx].chassisGroupRef}
            withRider
          />
        </group>
      ))}
    </>
  );
}

const CityEnvironment = memo(function CityEnvironment({
  certificates,
  activeFloorCategory,
  allBuildings = ALL_BUILDINGS,
  timeMode,
  graphicsQuality = 'high',
  qualityPreset = QUALITY_PRESETS.high,
  playerPosRef,
  playerVehicleInfoRef,
  onRegisterCertMeta,
  onClearCertMeta,
  onTrafficTelemetry,
  onClockTick,
}) {
  const pedPositionsRef = useRef([]);
  const robotPositionsRef = useRef([]);
  const trafficPositionsRef = useRef([]);

  const [brickMap, brickBump, brickRough, carbonMap, carbonNorm] = useTexture([
    '/textures/brick_diffuse.jpg',
    '/textures/brick_bump.jpg',
    '/textures/brick_roughness.jpg',
    '/textures/Carbon.png',
    '/textures/Carbon_Normal.png',
  ]);

  const brickMats = useMemo(() => {
    [brickMap, brickBump, brickRough].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(3, 3);
    });
    brickMap.colorSpace = THREE.SRGBColorSpace;
    return { map: brickMap, bump: brickBump, rough: brickRough };
  }, [brickMap, brickBump, brickRough]);

  const roadV = useMemo(() => createRoadTextures(false), []);
  const roadH = useMemo(() => createRoadTextures(true), []);
  const sidewalkTex = useMemo(() => createSidewalkTexture(), []);

  useEffect(() => {
    roadV.map.anisotropy = qualityPreset.anisotropy;
    roadH.map.anisotropy = qualityPreset.anisotropy;
  }, [roadV, roadH, qualityPreset.anisotropy]);

  const timeRef = useRef(15.5);
  const sunLightRef = useRef();
  const hemiLightRef = useRef();
  const ambientLightRef = useRef();
  const fogRef = useRef();
  const skyPosRef = useRef(new THREE.Vector3(60, 40, 30));
  const [nightAmountState, setNightAmountState] = React.useState(0.15);
  const [signalPhase, setSignalPhase] = React.useState(0);
  const signalPhaseRef = useRef(0);
  const signalTimerRef = useRef(0);

  const billboards = useMemo(
    () => [
      {
        tex: createBillboardTexture('SHADOW PROTOCOL', 'BUILD. SECURE. INNOVATE. // PRASAD THORAT', '#00f5d4'),
        pos: [10.8, 9.5, -40],
        rotY: -0.22,
      },
      {
        tex: createBillboardTexture('PHISHGUARD AI', '14-FEATURE OFFLINE PHISHING DEFENSE', '#a855f7'),
        pos: [-37.5, 9.5, -14],
        rotY: Math.PI / 2,
      },
      {
        tex: createBillboardTexture('IEEE OCIT 2026', 'UNDERWATER OBSTACLE ANN RESEARCH', '#38bdf8'),
        pos: [37.5, 9.5, -14],
        rotY: -Math.PI / 2,
      },
    ],
    []
  );

  const floorCerts = useMemo(
    () => certificates.filter((c) => c.category === activeFloorCategory),
    [certificates, activeFloorCategory]
  );

  useEffect(() => {
    onClearCertMeta?.();
  }, [activeFloorCategory, certificates, onClearCertMeta]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);

    if (timeMode === 'day') timeRef.current = 13.5;
    else if (timeMode === 'sunset') timeRef.current = 17.8;
    else if (timeMode === 'night') timeRef.current = 22.5;
    else {
      timeRef.current = (timeRef.current + dt * 0.18) % 24;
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
      sunLightRef.current.intensity = THREE.MathUtils.lerp(2.45, 0.72, nightAmt);
      sunLightRef.current.color.setHex(sunElev < 0.28 && sunElev > -0.1 ? 0xfdba74 : 0xf8fafc);
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(1.12, 0.68, nightAmt);
    }
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(0.68, 0.45, nightAmt);
    }
    if (fogRef.current) {
      const dayCol = new THREE.Color('#a8c7e3');
      const duskCol = new THREE.Color('#473859');
      const nightCol = new THREE.Color('#0f1a2e');
      const targetFog =
        nightAmt < 0.5
          ? dayCol.lerp(duskCol, nightAmt * 2)
          : duskCol.lerp(nightCol, (nightAmt - 0.5) * 2);
      fogRef.current.color.copy(targetFog);
      state.scene.background = targetFog;
    }

    signalTimerRef.current += dt;
    const nextPhase = stepSignalTimer(signalTimerRef, signalPhaseRef.current);
    if (nextPhase !== signalPhaseRef.current) {
      signalPhaseRef.current = nextPhase;
      setSignalPhase(nextPhase);
    }
  });

  return (
    <>
      <fog ref={fogRef} attach="fog" args={['#9ab8d3', 55, graphicsQuality === 'low' ? 165 : 225]} />

      <Sky
        distance={450000}
        sunPosition={[skyPosRef.current.x, skyPosRef.current.y, skyPosRef.current.z]}
        inclination={0.48}
        azimuth={0.25}
      />
      {nightAmountState > 0.25 && (
        <Stars radius={160} depth={60} count={qualityPreset.starsCount} factor={4} saturation={0.3} fade />
      )}
      {qualityPreset.envResolution > 0 && (
        <Environment resolution={qualityPreset.envResolution}>
          <Lightformer form="rect" intensity={nightAmountState > 0.5 ? 0.65 : 1.8} color="#bae6fd" scale={[24, 8, 1]} position={[0, 18, 0]} rotation={[Math.PI / 2, 0, 0]} />
          <Lightformer form="rect" intensity={nightAmountState > 0.5 ? 1.1 : 0.9} color="#00f5d4" scale={[18, 6, 1]} position={[-25, 10, -25]} rotation={[0, Math.PI / 4, 0]} />
          <Lightformer form="rect" intensity={nightAmountState > 0.5 ? 0.9 : 1.2} color="#38bdf8" scale={[18, 6, 1]} position={[25, 10, 25]} rotation={[0, -Math.PI * 0.75, 0]} />
        </Environment>
      )}

      <ambientLight ref={ambientLightRef} intensity={0.62} color="#dcebff" />
      <hemisphereLight ref={hemiLightRef} args={['#cfe9ff', '#334155', 1.05]} />
      {nightAmountState > 0.22 && qualityPreset.interiorLightRange > 0 && (
        <>
          <pointLight position={[0, 7, -22]} intensity={80} distance={36} decay={1.2} color="#bae6fd" />
          <pointLight position={[0, 7, 22]} intensity={80} distance={36} decay={1.2} color="#bae6fd" />
        </>
      )}
      <directionalLight
        ref={sunLightRef}
        position={[60, 75, 40]}
        intensity={2.4}
        castShadow={qualityPreset.shadows}
        shadow-mapSize={[qualityPreset.shadowMapSize, qualityPreset.shadowMapSize]}
        shadow-camera-left={-100}
        shadow-camera-right={100}
        shadow-camera-top={100}
        shadow-camera-bottom={-100}
        shadow-bias={-0.0005}
      />

      {/* Continuous Ground Physics Slab + Sidewalk Deck */}
      <RigidBody type="fixed" friction={1}>
        <CuboidCollider args={[140, 0.5, 140]} position={[0, -0.5, 0]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[280, 280]} />
          <meshStandardMaterial map={sidewalkTex} roughness={0.82} metalness={0.08} />
        </mesh>
      </RigidBody>

      {/* Wet-Reflective Asphalt Road Grid */}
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
          <meshPhysicalMaterial
            map={r.tex.map}
            roughnessMap={r.tex.roughnessMap}
            roughness={0.52}
            metalness={0.22}
            clearcoat={qualityPreset.roadClearcoat && nightAmountState > 0.4 ? 0.35 : 0}
            clearcoatRoughness={0.3}
          />
        </mesh>
      ))}

      {/* Zebra Crosswalks */}
      {[
        [0, 8], [0, -8], [8, 0], [-8, 0],
        [0, -38], [0, 38], [-38, 0], [38, 0],
      ].map(([cx, cz], idx) => (
        <group key={idx} position={[cx, 0.032, cz]}>
          {[-4, -2, 0, 2, 4].map((stripe) => (
            <mesh
              key={stripe}
              position={[Math.abs(cx) > Math.abs(cz) ? 0 : stripe, 0, Math.abs(cx) > Math.abs(cz) ? stripe : 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[Math.abs(cx) > Math.abs(cz) ? 3.2 : 0.75, Math.abs(cx) > Math.abs(cz) ? 0.75 : 3.2]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Synchronized Traffic Signals at Controlled Intersections */}
      <TrafficSignal position={[-8, 0, -8]} rotationY={0} phase={signalPhase} />
      <TrafficSignal position={[8, 0, 8]} rotationY={Math.PI} phase={signalPhase} />
      <TrafficSignal position={[-8, 0, 8]} rotationY={Math.PI / 2} phase={signalPhase} ewAxis />
      <TrafficSignal position={[8, 0, -8]} rotationY={-Math.PI / 2} phase={signalPhase} ewAxis />
      <TrafficSignal position={[-38, 0, -8]} rotationY={Math.PI / 2} phase={signalPhase} ewAxis />
      <TrafficSignal position={[38, 0, 8]} rotationY={-Math.PI / 2} phase={signalPhase} ewAxis />
      <TrafficSignal position={[-8, 0, -38]} rotationY={0} phase={signalPhase} />
      <TrafficSignal position={[8, 0, 38]} rotationY={Math.PI} phase={signalPhase} />

      {/* Central Cyber Park & Multi-Tiered Landmark Monument */}
      <group position={[0, 0, 0]}>
        <mesh position={[-13, 0.04, 12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[8, 12]} />
          <meshStandardMaterial color="#1f4e37" roughness={0.92} />
        </mesh>
        <mesh position={[13, 0.04, 12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[8, 12]} />
          <meshStandardMaterial color="#1f4e37" roughness={0.92} />
        </mesh>
        <RigidBody type="fixed">
          <CuboidCollider args={[2.6, 1.5, 2.6]} position={[0, 1.5, -10]} />
          <group position={[0, 0, -10]}>
            <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[3.4, 3.8, 0.7, 12]} />
              <meshStandardMaterial color="#3b4d6b" metalness={0.42} roughness={0.38} />
            </mesh>
            <mesh position={[0, 0.76, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[2.7, 24]} />
              <meshPhysicalMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={0.22} roughness={0.14} metalness={0.2} clearcoat={0.9} />
            </mesh>
            <mesh position={[0, 3.8, 0]} castShadow>
              <cylinderGeometry args={[0.35, 0.9, 6.2, 6]} />
              <meshStandardMaterial map={carbonMap} normalMap={carbonNorm} color="#475569" emissive="#0ea5e9" emissiveIntensity={0.16} metalness={0.42} roughness={0.32} />
            </mesh>
            <mesh position={[0, 7.3, 0]}>
              <octahedronGeometry args={[0.68, 0]} />
              <meshStandardMaterial color="#00f5d4" emissive="#00f5d4" emissiveIntensity={1.9} />
            </mesh>
          </group>
        </RigidBody>
      </group>

      {/* Park Benches (with Rapier colliders) + Instanced City Furniture */}
      <ParkBench position={[-10.5, 0, 14]} rotationY={Math.PI / 2} />
      <ParkBench position={[10.5, 0, 14]} rotationY={-Math.PI / 2} />
      <ParkBench position={[-10.5, 0, 10]} rotationY={Math.PI / 2} />
      <InstancedCityFurniture nightAmount={nightAmountState} />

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

      {/* 8 Walkable-Interior Portfolio Buildings & LOD Urban Skyline */}
      <ArchitecturalBuildings
        buildings={allBuildings}
        brickMats={brickMats}
        nightAmount={nightAmountState}
        playerPosRef={playerPosRef}
        qualityPreset={qualityPreset}
      />

      {/* Certification Hall Forecourt & Interior Holographic Gallery (clear center walkway to doors) */}
      <group>
        {floorCerts.slice(0, qualityPreset.maxCertFrames).map((cert, idx, list) => {
          const perRow = Math.min(6, Math.max(3, Math.ceil(list.length / 2)));
          const row = Math.floor(idx / perRow);
          const col = idx % perRow;
          const rowCount = row === 0 ? Math.min(perRow, list.length) : list.length - perRow;
          const rawX = (col - (rowCount - 1) / 2) * 4.4;
          const posX = rawX >= 0 ? rawX + 1.6 : rawX - 1.6;
          const posZ = -56.5 - row * 4.2;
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

      {/* Progressively Streamed City Cars (Non-blocking Suspense) */}
      <Suspense fallback={null}>
        <CityVehicleFleet
          qualityPreset={qualityPreset}
          playerPosRef={playerPosRef}
          playerVehicleInfoRef={playerVehicleInfoRef}
          pedPositionsRef={pedPositionsRef}
          robotPositionsRef={robotPositionsRef}
          trafficPositionsRef={trafficPositionsRef}
          signalPhase={signalPhase}
          nightAmount={nightAmountState}
          onTrafficTelemetry={onTrafficTelemetry}
        />
      </Suspense>

      {/* Living Humanoid Street Patrol & Building Security Robots */}
      <CityRobots
        count={graphicsQuality === 'low' ? 6 : 11}
        playerPosRef={playerPosRef}
        playerVehicleInfoRef={playerVehicleInfoRef}
        robotPositionsRef={robotPositionsRef}
      />

      {/* Progressively Streamed Walking & Crosswalk-Aware Pedestrian NPCs */}
      <Suspense fallback={null}>
        {[
          { startPos: [-18, 0, -28], axis: 'z', min: -34, max: -9.5, speed: 1.7, tint: '#00f5d4' },
          { startPos: [18, 0, -22], axis: 'z', min: -34, max: -9.5, speed: 1.9, tint: '#38bdf8' },
          { startPos: [-8, 0, 8.2], axis: 'x', min: -10, max: 10, speed: 1.65, tint: '#a855f7', crosswalkAxis: 'z' },
          { startPos: [8.2, 0, -8], axis: 'z', min: -10, max: 10, speed: 1.7, tint: '#f59e0b', crosswalkAxis: 'x' },
          { startPos: [-12, 0, 56], axis: 'x', min: -36, max: 36, speed: 1.8, tint: '#f43f5e' },
          { startPos: [12, 0, -56], axis: 'x', min: -36, max: 36, speed: 1.65, tint: '#10b981' },
        ]
          .slice(0, qualityPreset.npcCount)
          .map((npc, idx) => (
            <StatefulPedestrian
              key={idx}
              id={idx}
              {...npc}
              playerPosRef={playerPosRef}
              playerVehicleInfoRef={playerVehicleInfoRef}
              pedPositionsRef={pedPositionsRef}
              trafficPositionsRef={trafficPositionsRef}
              signalPhase={signalPhase}
              shadows={qualityPreset.shadows}
            />
          ))}
      </Suspense>
    </>
  );
});

export default CityEnvironment;
