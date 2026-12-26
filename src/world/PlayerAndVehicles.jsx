import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF, useTexture } from '@react-three/drei';
import { CapsuleCollider, CuboidCollider, RigidBody, useRapier } from '@react-three/rapier';
import { SkeletonUtils } from 'three-stdlib';
import { ALL_BUILDINGS, CITY_BOUNDS, DISTRICTS } from '../data/districts';
import { shadowAudio } from './audioEngine';
import { buildRiggedCarInstance } from './vehicleRig';
import {
  findBuildingContainingPoint,
  getBuildingDoorWorldPos,
  getDoorState,
  setDoorOpen,
  stepBuildingDoors,
  triggerInteriorProp,
} from './buildingRegistry';

function CyberMotorcycle({ frontForkRef, frontWheelRef, rearWheelRef, brakeMatRef }) {
  const [carbonMap, carbonNorm] = useTexture(['/textures/Carbon.png', '/textures/Carbon_Normal.png']);
  return (
    <group>
      {/* Rear Tire & Rim (rolls around X axle) */}
      <group position={[0, 0.36, -0.82]} ref={rearWheelRef}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.36, 0.36, 0.24, 24]} />
          <meshStandardMaterial color="#111827" roughness={0.85} metalness={0.1} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.23, 0.23, 0.25, 20]} />
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0.13, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.19, 0.015, 8, 20]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Visual spoke marker so rotation is unmistakably clear */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.26, 0.42, 0.05]} />
          <meshStandardMaterial color="#0ea5e9" emissive="#00f5d4" emissiveIntensity={0.7} />
        </mesh>
      </group>

      {/* Steerable Front Fork & Spinning Front Wheel */}
      <group position={[0, 0, 0.65]} ref={frontForkRef}>
        <group position={[0, 0.36, 0.17]} ref={frontWheelRef}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.22, 24]} />
            <meshStandardMaterial color="#111827" roughness={0.85} metalness={0.1} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.23, 0.23, 0.23, 20]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0.12, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.19, 0.015, 8, 20]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.24, 0.42, 0.05]} />
            <meshStandardMaterial color="#0ea5e9" emissive="#00f5d4" emissiveIntensity={0.7} />
          </mesh>
        </group>
        {[-0.14, 0.14].map((fx, i) => (
          <mesh key={i} position={[fx, 0.72, 0]} rotation={[-0.36, 0, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.028, 0.76, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.18} />
          </mesh>
        ))}
        <mesh position={[0, 1.04, -0.15]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 0.68, 10]} />
          <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      <mesh position={[0, 0.66, 0.12]} rotation={[0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.44, 0.34, 1.35]} />
        <meshStandardMaterial map={carbonMap} normalMap={carbonNorm} color="#1e293b" metalness={0.65} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.84, 0.35]} rotation={[0.38, 0, 0]} castShadow>
        <boxGeometry args={[0.42, 0.24, 0.56]} />
        <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.8, -0.35]} rotation={[-0.08, 0, 0]} castShadow>
        <boxGeometry args={[0.32, 0.12, 0.58]} />
        <meshStandardMaterial color="#18181b" roughness={0.9} />
      </mesh>
      {[-0.18, 0.18].map((ex, i) => (
        <mesh key={i} position={[ex, 0.42, -0.68]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
          <cylinderGeometry args={[0.042, 0.05, 0.65, 10]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.22} />
        </mesh>
      ))}
      <mesh position={[0, 0.82, 0.82]}>
        <boxGeometry args={[0.24, 0.09, 0.05]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#00f5d4" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0, 0.76, -0.78]}>
        <boxGeometry args={[0.24, 0.07, 0.05]} />
        <meshStandardMaterial ref={brakeMatRef} color="#ef4444" emissive="#ef4444" emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
}

export function useNormalizedGLB(url, targetLength) {
  const { scene } = useGLTF(url, '/draco/');
  return useMemo(() => {
    const cloned = SkeletonUtils.clone(scene);
    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = targetLength / (Math.max(size.x, size.z) || 1);
    cloned.scale.setScalar(scale);

    const scaledBox = new THREE.Box3().setFromObject(cloned);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    cloned.position.x -= scaledCenter.x;
    cloned.position.z -= scaledCenter.z;
    cloned.position.y -= scaledBox.min.y;
    return cloned;
  }, [scene, targetLength]);
}

export default function PlayerAndVehicles({
  paused,
  nightAmount,
  shadows = true,
  districts = DISTRICTS,
  allBuildings = ALL_BUILDINGS,
  initialPlayerPos,
  playerPosRef,
  playerVehicleInfoRef,
  teleportRequest,
  onTeleportHandled,
  certFramesMetaRef,
  onOpenDistrict,
  onOpenCert,
  onCityInteract,
  onTelemetry,
  mobileInputRef,
  cameraSensitivity = 1,
  reducedMotion = false,
}) {
  const { camera, gl, scene } = useThree();
  const { rapier, world } = useRapier();

  // Rigged Soldier GLB customized to black tactical streetwear + cyan visor
  const soldierGltf = useGLTF('/models/Soldier.glb', '/draco/');
  const soldierScene = useMemo(() => {
    const cloned = SkeletonUtils.clone(soldierGltf.scene);
    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.material) {
          obj.material = obj.material.clone();
          const mName = (obj.material.name || '').toLowerCase();
          if (mName.includes('visor')) {
            obj.material.color = new THREE.Color('#0ea5e9');
            obj.material.emissive = new THREE.Color('#00f5d4');
            obj.material.emissiveIntensity = 1.4;
            obj.material.roughness = 0.15;
            obj.material.metalness = 0.85;
          } else {
            obj.material.color = new THREE.Color('#3b4a62');
            obj.material.roughness = 0.55;
            obj.material.metalness = 0.22;
          }
        }
      }
    });
    return cloned;
  }, [soldierGltf]);

  const soldierVisualRef = useRef();
  const { actions } = useAnimations(soldierGltf.animations, soldierVisualRef);
  const currentAnimRef = useRef('Idle');

  const carGltf = useGLTF('/models/CarConcept.glb', '/draco/');
  const playerCarRig = useMemo(
    () => buildRiggedCarInstance(carGltf.scene, { paintHex: '#0ea5e9', shadows, targetLength: 4.5 }),
    [carGltf, shadows]
  );

  const playerRbRef = useRef();
  const carRbRef = useRef();
  const bikeRbRef = useRef();
  const carLightRef = useRef();
  const bikeForkRef = useRef();
  const bikeFrontWheelRef = useRef();
  const bikeRearWheelRef = useRef();
  const bikeBrakeMatRef = useRef();

  const stateRef = useRef({
    yaw: Math.PI,
    camYaw: 0,
    camPitch: 0.28,
    camDist: 7.0,
    smoothLook: new THREE.Vector3(initialPlayerPos?.[0] || 0, 1.5, initialPlayerPos?.[2] || 8),
    onGround: true,
    stamina: 100,
    indoorBlend: 0,
    inVehicle: null,
    carPos: new THREE.Vector3(7.6, 0.2, 14),
    carYaw: Math.PI,
    carSpeed: 0,
    carSteer: 0,
    carFlying: false,
    carVertVel: 0,
    bikePos: new THREE.Vector3(-7.6, 0.2, 14),
    bikeYaw: Math.PI,
    bikeSpeed: 0,
    bikeLean: 0,
    bikeWheelSpin: 0,
    bikeSteer: 0,
    lastTelemetry: 0,
  });

  const keysRef = useRef({});
  const dragRef = useRef({ active: false, x: 0, y: 0 });
  const raycasterRef = useRef(new THREE.Raycaster());
  const camCollidersRef = useRef([]);
  const pendingTeleportRef = useRef(null);

  // Cache camera collider meshes once instead of traversing the entire scene every frame
  useEffect(() => {
    const collect = () => {
      const cols = [];
      scene.traverse((obj) => {
        if (obj.isMesh && obj.userData?.camCollider === true) cols.push(obj);
      });
      camCollidersRef.current = cols;
    };
    const t = setTimeout(collect, 400);
    return () => clearTimeout(t);
  }, [scene, allBuildings]);

  useEffect(() => {
    const idleAction = actions?.Idle;
    if (idleAction) {
      idleAction.reset().fadeIn(0.2).play();
      currentAnimRef.current = 'Idle';
    }
  }, [actions]);

  useEffect(() => {
    if (!teleportRequest) return;
    const d = allBuildings.find((item) => item.id === teleportRequest.districtId);
    if (d) {
      const s = stateRef.current;
      s.inVehicle = null;
      const localZ = d.size[2] / 2 + 4.2;
      const tx = d.position[0] + localZ * Math.sin(d.doorYaw);
      const tz = d.position[2] + localZ * Math.cos(d.doorYaw);
      s.yaw = d.doorYaw + Math.PI;
      s.camYaw = d.doorYaw;
      s.lastTelemetry = -1;
      pendingTeleportRef.current = { tx, tz, yaw: s.yaw, camYaw: s.camYaw };

      if (playerRbRef.current) {
        playerRbRef.current.setTranslation({ x: tx, y: 1.2, z: tz }, true);
        playerRbRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
      }

      onTelemetry?.({
        x: tx,
        z: tz,
        yaw: s.yaw,
        stamina: Math.round(s.stamina),
        inVehicle: null,
        speedKmh: 0,
        currentZone: d.name,
        nearby: getDoorState(d.id).isOpen ? null : { type: 'door', building: d, isInside: false },
      });
    }
    onTeleportHandled?.();
  }, [teleportRequest, onTeleportHandled, allBuildings, onTelemetry]);

  useEffect(() => {
    const findNearby = () => {
      const pPos = playerRbRef.current?.translation();
      if (!pPos) return null;
      const s = stateRef.current;

      for (const cf of certFramesMetaRef.current || []) {
        if (Math.hypot(pPos.x - cf.x, pPos.z - cf.z) < 3.1) {
          return { type: 'cert', cert: cf.cert };
        }
      }

      const insideBuilding = findBuildingContainingPoint(pPos.x, pPos.y, pPos.z, allBuildings);

      // 1. Check closed animated doorways (outside OR inside exit threshold)
      if (!s.inVehicle) {
        for (const b of allBuildings) {
          const doorPos = getBuildingDoorWorldPos(b);
          const distDoor = Math.hypot(pPos.x - doorPos.x, pPos.z - doorPos.z);
          if (distDoor < 4.4) {
            const st = getDoorState(b.id);
            if (!st.isOpen) {
              return {
                type: 'door',
                building: b,
                isInside: Boolean(insideBuilding && insideBuilding.id === b.id),
              };
            }
          }
        }
      }

      // 2. Inside a building: interact with central terminal, exhibits, or furnished room props
      if (insideBuilding) {
        const isPortfolioDistrict = districts.some((d) => d.id === insideBuilding.id);
        if (isPortfolioDistrict) {
          return { type: 'district', district: insideBuilding, inside: true };
        }
        return { type: 'city-prop', building: insideBuilding, inside: true };
      }

      if (!s.inVehicle) {
        if (Math.hypot(pPos.x - s.carPos.x, pPos.z - s.carPos.z) < 4.2) {
          return { type: 'vehicle', vehicle: 'car', label: 'ENTER CYBER SPORTS CAR' };
        }
        if (Math.hypot(pPos.x - s.bikePos.x, pPos.z - s.bikePos.z) < 3.8) {
          return { type: 'vehicle', vehicle: 'bike', label: 'RIDE CARBON MOTORCYCLE' };
        }
      }
      return null;
    };

    const toggleVehicle = (preferred) => {
      const s = stateRef.current;
      const pRb = playerRbRef.current;
      if (!pRb) return;
      if (s.inVehicle) {
        const vPos = s.inVehicle === 'car' ? s.carPos : s.bikePos;
        const vYaw = s.inVehicle === 'car' ? s.carYaw : s.bikeYaw;
        if (s.inVehicle === 'car') {
          s.carFlying = false;
          carRbRef.current?.setGravityScale?.(1, true);
        }
        s.inVehicle = null;
        pRb.setTranslation(
          { x: vPos.x - Math.cos(vYaw) * 2.3, y: Math.max(1.1, vPos.y + 0.8), z: vPos.z + Math.sin(vYaw) * 2.3 },
          true
        );
        pRb.setLinvel({ x: 0, y: 0, z: 0 }, true);
        shadowAudio.playChime('interact');
        return;
      }
      const pPos = pRb.translation();
      const dCar = Math.hypot(pPos.x - s.carPos.x, pPos.z - s.carPos.z);
      const dBike = Math.hypot(pPos.x - s.bikePos.x, pPos.z - s.bikePos.z);
      if (preferred === 'car' || (dCar < 4.6 && dCar <= dBike)) {
        if (dCar < 4.6) {
          s.inVehicle = 'car';
          shadowAudio.playChime('interact');
        }
      } else if (dBike < 4.4) {
        s.inVehicle = 'bike';
        shadowAudio.playChime('interact');
      }
    };

    const triggerInteract = () => {
      const nearby = findNearby();
      if (!nearby) return;
      if (nearby.type === 'vehicle') {
        toggleVehicle(nearby.vehicle);
        return;
      }
      if (nearby.type === 'door') {
        setDoorOpen(nearby.building.id, true);
        shadowAudio.playChime('door');
        return;
      }
      if (nearby.type === 'city-prop') {
        triggerInteriorProp(nearby.building.id);
        shadowAudio.playChime('interact');
        onCityInteract?.(nearby.building);
        return;
      }
      shadowAudio.playChime('interact');
      if (document.pointerLockElement === gl.domElement) {
        document.exitPointerLock?.();
      }
      if (nearby.type === 'cert') onOpenCert?.(nearby.cert);
      if (nearby.type === 'district') {
        triggerInteriorProp(nearby.district.id);
        onOpenDistrict?.(nearby.district);
      }
    };

    const onKeyDown = (e) => {
      keysRef.current[e.code] = true;
      if (paused) return;

      if (e.code === 'KeyE') triggerInteract();
      if (e.code === 'KeyF') toggleVehicle();
      if (e.code === 'KeyV') {
        const s = stateRef.current;
        if (s.inVehicle === 'car') {
          s.carFlying = !s.carFlying;
          carRbRef.current?.setGravityScale?.(s.carFlying ? 0 : 1, true);
          if (s.carFlying) s.carVertVel = 4.5;
          shadowAudio.playChime('interact');
        }
      }
      if (e.code === 'KeyC') {
        const s = stateRef.current;
        s.camDist = s.camDist < 6.2 ? 7.0 : s.camDist < 9.2 ? 10.5 : 5.2;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        const pRb = playerRbRef.current;
        if (!stateRef.current.inVehicle && pRb && stateRef.current.onGround) {
          const vel = pRb.linvel();
          pRb.setLinvel({ x: vel.x, y: 8.8, z: vel.z }, true);
          stateRef.current.onGround = false;
        }
      }
    };

    const onKeyUp = (e) => {
      keysRef.current[e.code] = false;
    };

    const onMouseDown = (e) => {
      if (paused) return;
      dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    };
    const onMouseUp = () => {
      dragRef.current.active = false;
    };
    const onMouseMove = (e) => {
      if (paused) return;
      const s = stateRef.current;
      const sens = cameraSensitivity;
      if (document.pointerLockElement === gl.domElement) {
        s.camYaw -= e.movementX * 0.003 * sens;
        s.camPitch = THREE.MathUtils.clamp(s.camPitch + e.movementY * 0.0024 * sens, 0.06, 1.02);
      } else if (dragRef.current.active) {
        const dx = e.clientX - dragRef.current.x;
        const dy = e.clientY - dragRef.current.y;
        dragRef.current.x = e.clientX;
        dragRef.current.y = e.clientY;
        s.camYaw -= dx * 0.005 * sens;
        s.camPitch = THREE.MathUtils.clamp(s.camPitch + dy * 0.004 * sens, 0.06, 1.02);
      }
    };
    const onDblClick = () => {
      if (!paused && gl.domElement.requestPointerLock) {
        gl.domElement.requestPointerLock();
      }
    };
    const onWheel = (e) => {
      if (paused) return;
      stateRef.current.camDist = THREE.MathUtils.clamp(
        stateRef.current.camDist + e.deltaY * 0.007,
        4.0,
        15
      );
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    gl.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    gl.domElement.addEventListener('dblclick', onDblClick);
    gl.domElement.addEventListener('wheel', onWheel, { passive: true });

    stateRef.current.triggerInteract = triggerInteract;
    stateRef.current.toggleVehicle = toggleVehicle;
    stateRef.current.findNearby = findNearby;

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      gl.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      gl.domElement.removeEventListener('dblclick', onDblClick);
      gl.domElement.removeEventListener('wheel', onWheel);
    };
  }, [paused, gl, cameraSensitivity, certFramesMetaRef, districts, allBuildings, onOpenCert, onOpenDistrict, onCityInteract]);

  const switchAnim = (nextName, timeScale = 1.0) => {
    if (!actions) return;
    const next = actions[nextName];
    if (!next) return;
    next.timeScale = timeScale;
    if (currentAnimRef.current === nextName) return;
    const prev = actions[currentAnimRef.current];
    prev?.fadeOut(0.18);
    next.reset().fadeIn(0.18).play();
    currentAnimRef.current = nextName;
  };

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const s = stateRef.current;
    const keys = keysRef.current;
    const mobile = mobileInputRef.current;
    const pRb = playerRbRef.current;
    if (!pRb) return;

    if (!paused && pendingTeleportRef.current) {
      const tp = pendingTeleportRef.current;
      pendingTeleportRef.current = null;
      pRb.setTranslation({ x: tp.tx, y: 1.2, z: tp.tz }, true);
      pRb.setLinvel({ x: 0, y: 0, z: 0 }, true);
      s.yaw = tp.yaw;
      s.camYaw = tp.camYaw;
      s.lastTelemetry = -1;
    }

    if (!paused && mobile) {
      if (mobile.camDeltaX || mobile.camDeltaY) {
        s.camYaw -= mobile.camDeltaX * 0.006 * cameraSensitivity;
        s.camPitch = THREE.MathUtils.clamp(
          s.camPitch + mobile.camDeltaY * 0.0045 * cameraSensitivity,
          0.06,
          1.02
        );
        mobile.camDeltaX = 0;
        mobile.camDeltaY = 0;
      }
      if (mobile.jumpRequested) {
        mobile.jumpRequested = false;
        if (!s.inVehicle && s.onGround) {
          const vel = pRb.linvel();
          pRb.setLinvel({ x: vel.x, y: 8.8, z: vel.z }, true);
          s.onGround = false;
        }
      }
      if (mobile.interactRequested) {
        mobile.interactRequested = false;
        s.triggerInteract?.();
      }
      if (mobile.vehicleToggleRequested) {
        mobile.vehicleToggleRequested = false;
        s.toggleVehicle?.();
      }
      if (mobile.flightToggleRequested) {
        mobile.flightToggleRequested = false;
        if (s.inVehicle === 'car') {
          s.carFlying = !s.carFlying;
          carRbRef.current?.setGravityScale?.(s.carFlying ? 0 : 1, true);
          if (s.carFlying) s.carVertVel = 4.5;
        }
      }
    }

    let moveForward = 0;
    let moveRight = 0;
    if (!paused) {
      if (keys['KeyW'] || keys['ArrowUp']) moveForward += 1;
      if (keys['KeyS'] || keys['ArrowDown']) moveForward -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) moveRight += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) moveRight -= 1;
      if (mobile) {
        moveRight += mobile.joyX || 0;
        moveForward -= mobile.joyY || 0;
      }
    }
    const wantBoost = Boolean(keys['ShiftLeft'] || keys['ShiftRight'] || mobile?.sprint);
    const canSprint = wantBoost && s.stamina > 2;

    const curPos = pRb.translation();
    const curVel = pRb.linvel();

    // Rapier downward raycast ground check (accurate on roads, sidewalks, plaza plinths, & interior floors)
    if (world && rapier && !s.inVehicle) {
      const ray = new rapier.Ray({ x: curPos.x, y: curPos.y - 0.85, z: curPos.z }, { x: 0, y: -1, z: 0 });
      const hit = world.castRay(ray, 0.25, true);
      s.onGround = Boolean(hit) || (curPos.y < 1.15 && Math.abs(curVel.y) < 0.2);
    }

    const clampCity = (x, z) => ({
      x: THREE.MathUtils.clamp(x, CITY_BOUNDS.minX + 3, CITY_BOUNDS.maxX - 3),
      z: THREE.MathUtils.clamp(z, CITY_BOUNDS.minZ + 3, CITY_BOUNDS.maxZ - 3),
    });

    const handbrake = Boolean(keys['Space']);

    if (s.inVehicle === 'car' && carRbRef.current) {
      const flying = Boolean(s.carFlying);
      const maxSpd = flying ? (canSprint ? 48 : 34) : (canSprint ? 35 : 23);
      if (canSprint && (moveForward > 0.1 || flying)) s.stamina = Math.max(0, s.stamina - 14 * dt);
      else s.stamina = Math.min(100, s.stamina + 14 * dt);

      const flyUp = flying && (Boolean(keys['Space']) || Boolean(mobile?.jump));
      const flyDown = flying && (Boolean(keys['KeyQ']) || Boolean(keys['ControlLeft']) || Boolean(mobile?.descend));
      const isBraking = !flying && (handbrake || (moveForward < -0.08 && s.carSpeed > 0.5) || (moveForward > 0.08 && s.carSpeed < -0.5));

      if (handbrake && !flying) {
        const stepBrake = 54 * dt;
        if (Math.abs(s.carSpeed) <= stepBrake) s.carSpeed = 0;
        else s.carSpeed -= Math.sign(s.carSpeed) * stepBrake;
      } else if (moveForward > 0.08) {
        const accel = s.carSpeed < 0 ? 34 : (flying ? 26 : 21) * (1 - Math.max(0, s.carSpeed) / (maxSpd * 1.35));
        s.carSpeed = Math.min(maxSpd, s.carSpeed + accel * dt);
      } else if (moveForward < -0.08) {
        const decel = s.carSpeed > 0 ? 36 : 16;
        s.carSpeed = Math.max(-11, s.carSpeed - decel * dt);
      } else {
        s.carSpeed *= Math.pow(flying ? 0.45 : 0.28, dt);
        if (Math.abs(s.carSpeed) < 0.1) s.carSpeed = 0;
      }

      const targetSteer = Math.abs(moveRight) > 0.05 ? -moveRight * 0.42 : 0;
      s.carSteer = THREE.MathUtils.lerp(s.carSteer, targetSteer, Math.min(1, dt * 10));

      const steerFactor = flying
        ? 1.0
        : Math.min(1, Math.abs(s.carSpeed) / 3.8) * (s.carSpeed >= 0 ? 1 : -1);
      const speedTurnDamp = 1 - Math.min(0.38, Math.abs(s.carSpeed) / 60);
      if (Math.abs(moveRight) > 0.08 && (flying || Math.abs(s.carSpeed) > 0.25)) {
        s.carYaw -= moveRight * (flying ? 1.85 : 2.15) * steerFactor * speedTurnDamp * dt;
      }

      const cpNow = carRbRef.current.translation();
      let vy = carRbRef.current.linvel().y;
      if (flying) {
        const targetVy = flyUp ? (canSprint ? 20 : 14) : flyDown ? -14 : cpNow.y < 1.8 ? 2.5 : 0;
        s.carVertVel = THREE.MathUtils.lerp(s.carVertVel, targetVy, Math.min(1, dt * 6.5));
        if (cpNow.y >= 82 && s.carVertVel > 0) s.carVertVel = 0;
        if (cpNow.y <= 0.65 && s.carVertVel < 0) s.carVertVel = 0;
        vy = s.carVertVel;
        carRbRef.current.setGravityScale?.(0, true);
      } else {
        s.carVertVel = 0;
        carRbRef.current.setGravityScale?.(1, true);
      }

      const vx = Math.sin(s.carYaw) * s.carSpeed;
      const vz = Math.cos(s.carYaw) * s.carSpeed;
      carRbRef.current.setLinvel({ x: vx, y: vy, z: vz }, true);
      carRbRef.current.setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.carYaw), true);

      const cp = carRbRef.current.translation();
      const clampedCar = clampCity(cp.x, cp.z);
      if (clampedCar.x !== cp.x || clampedCar.z !== cp.z) {
        carRbRef.current.setTranslation({ x: clampedCar.x, y: cp.y, z: clampedCar.z }, true);
      }
      s.carPos.set(clampedCar.x, cp.y, clampedCar.z);
      pRb.setTranslation({ x: clampedCar.x, y: cp.y + 0.6, z: clampedCar.z }, true);
      pRb.setLinvel({ x: 0, y: 0, z: 0 }, true);
      s.yaw = s.carYaw;

      playerCarRig.updateRig(dt, {
        speed: s.carSpeed,
        steerInput: s.carSteer,
        braking: isBraking,
        nightAmount,
        flying,
        verticalVel: s.carVertVel,
      });

      if (Math.abs(s.carSpeed) > 2 || flying) {
        let diff = s.carYaw + Math.PI - s.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        s.camYaw += diff * Math.min(1, dt * 2.4);
      }
      switchAnim('Idle');
      shadowAudio.updateVehicleEngine(true, flying ? Math.max(12, Math.abs(s.carSpeed)) : s.carSpeed);
    } else if (s.inVehicle === 'bike' && bikeRbRef.current) {
      // Gyro-stabilized Carbon Sportbike Physics (predictable cornering, zero spinouts/tipping)
      const maxSpd = canSprint ? 30 : 22;
      if (canSprint && moveForward > 0.1) s.stamina = Math.max(0, s.stamina - 16 * dt);
      else s.stamina = Math.min(100, s.stamina + 16 * dt);

      const bikeBraking = handbrake || (moveForward < -0.08 && s.bikeSpeed > 0.5);
      if (handbrake) {
        const stepBrake = 62 * dt;
        if (Math.abs(s.bikeSpeed) <= stepBrake) s.bikeSpeed = 0;
        else s.bikeSpeed -= Math.sign(s.bikeSpeed) * stepBrake;
      } else if (moveForward > 0.08) {
        const accel = s.bikeSpeed < 0 ? 32 : 19 * (1 - Math.max(0, s.bikeSpeed) / (maxSpd * 1.4));
        s.bikeSpeed = Math.min(maxSpd, s.bikeSpeed + accel * dt);
      } else if (moveForward < -0.08) {
        s.bikeSpeed = Math.max(-8, s.bikeSpeed - 26 * dt);
      } else {
        s.bikeSpeed *= Math.pow(0.2, dt);
        if (Math.abs(s.bikeSpeed) < 0.1) s.bikeSpeed = 0;
      }

      const steerCurve = Math.min(1, Math.abs(s.bikeSpeed) / 3.2) * (s.bikeSpeed >= 0 ? 1 : -1);
      const highSpeedStabilizer = 1 - Math.min(0.45, Math.abs(s.bikeSpeed) / 38);
      const targetBikeSteer = Math.abs(moveRight) > 0.05 ? -moveRight * 0.36 : 0;
      s.bikeSteer = THREE.MathUtils.lerp(s.bikeSteer, targetBikeSteer, Math.min(1, dt * 10));

      if (Math.abs(moveRight) > 0.08 && Math.abs(s.bikeSpeed) > 0.25) {
        s.bikeYaw -= moveRight * 1.65 * steerCurve * highSpeedStabilizer * dt;
        s.bikeLean = THREE.MathUtils.lerp(s.bikeLean, -moveRight * 0.14 * steerCurve, Math.min(1, dt * 9));
      } else {
        s.bikeLean = THREE.MathUtils.lerp(s.bikeLean, 0, Math.min(1, dt * 12));
      }

      const vx = Math.sin(s.bikeYaw) * s.bikeSpeed;
      const vz = Math.cos(s.bikeYaw) * s.bikeSpeed;
      const bikeCurVel = bikeRbRef.current.linvel();
      const clampedVy = Math.min(1.5, bikeCurVel.y);
      bikeRbRef.current.setLinvel({ x: vx, y: clampedVy, z: vz }, true);
      bikeRbRef.current.setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s.bikeYaw, s.bikeLean)), true);

      const bp = bikeRbRef.current.translation();
      const clampedBike = clampCity(bp.x, bp.z);
      if (clampedBike.x !== bp.x || clampedBike.z !== bp.z) {
        bikeRbRef.current.setTranslation({ x: clampedBike.x, y: bp.y, z: clampedBike.z }, true);
      }
      s.bikePos.set(clampedBike.x, bp.y, clampedBike.z);
      pRb.setTranslation({ x: clampedBike.x, y: bp.y + 0.5, z: clampedBike.z }, true);
      pRb.setLinvel({ x: 0, y: 0, z: 0 }, true);
      s.yaw = s.bikeYaw;

      s.bikeWheelSpin = (s.bikeWheelSpin + (s.bikeSpeed / 0.36) * dt) % (Math.PI * 200);
      if (bikeFrontWheelRef.current) bikeFrontWheelRef.current.rotation.x = s.bikeWheelSpin;
      if (bikeRearWheelRef.current) bikeRearWheelRef.current.rotation.x = s.bikeWheelSpin;
      if (bikeForkRef.current) bikeForkRef.current.rotation.y = s.bikeSteer;
      if (bikeBrakeMatRef.current) bikeBrakeMatRef.current.emissiveIntensity = bikeBraking ? 2.8 : 0.7;

      if (Math.abs(s.bikeSpeed) > 1.5) {
        let diff = s.bikeYaw + Math.PI - s.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        s.camYaw += diff * Math.min(1, dt * 2.8);
      }
      switchAnim('Idle');
      shadowAudio.updateVehicleEngine(true, s.bikeSpeed);
    } else {
      // Smooth coast-down and wheel spin settle if player exited vehicle while still rolling
      if (Math.abs(s.carSpeed) > 0.05 && carRbRef.current) {
        s.carSpeed *= Math.pow(0.06, dt);
        if (Math.abs(s.carSpeed) < 0.08) s.carSpeed = 0;
        const vx = Math.sin(s.carYaw) * s.carSpeed;
        const vz = Math.cos(s.carYaw) * s.carSpeed;
        carRbRef.current.setLinvel({ x: vx, y: carRbRef.current.linvel().y, z: vz }, true);
        playerCarRig.updateRig(dt, { speed: s.carSpeed, steerInput: s.carSteer * 0.5, braking: true, nightAmount });
      } else {
        playerCarRig.updateRig(dt, { speed: 0, steerInput: 0, braking: false, nightAmount });
      }
      if (Math.abs(s.bikeSpeed) > 0.05 && bikeRbRef.current) {
        s.bikeSpeed *= Math.pow(0.06, dt);
        if (Math.abs(s.bikeSpeed) < 0.08) s.bikeSpeed = 0;
        s.bikeWheelSpin = (s.bikeWheelSpin + (s.bikeSpeed / 0.36) * dt) % (Math.PI * 200);
        if (bikeFrontWheelRef.current) bikeFrontWheelRef.current.rotation.x = s.bikeWheelSpin;
        if (bikeRearWheelRef.current) bikeRearWheelRef.current.rotation.x = s.bikeWheelSpin;
      }
      shadowAudio.updateVehicleEngine(false, 0);
      const mag = Math.hypot(moveForward, moveRight);
      if (mag > 0.05) {
        const nf = moveForward / Math.max(1, mag);
        const nr = moveRight / Math.max(1, mag);
        const sinY = Math.sin(s.camYaw);
        const cosY = Math.cos(s.camYaw);
        const dirX = -sinY * nf + cosY * nr;
        const dirZ = -cosY * nf - sinY * nr;

        const speed = canSprint ? 13.8 : 6.4;
        if (canSprint) s.stamina = Math.max(0, s.stamina - 22 * dt);
        else s.stamina = Math.min(100, s.stamina + 16 * dt);

        pRb.setLinvel({ x: dirX * speed, y: curVel.y, z: dirZ * speed }, true);

        const targetYaw = Math.atan2(dirX, dirZ);
        let diff = targetYaw - s.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        s.yaw += diff * Math.min(1, dt * 11);

        if (!s.onGround) {
          switchAnim('Run', 0.35);
        } else if (canSprint) {
          switchAnim('Run', 1.35);
          shadowAudio.playFootstep(state.clock.elapsedTime, true);
        } else {
          switchAnim('Walk', 1.05);
          shadowAudio.playFootstep(state.clock.elapsedTime, false);
        }
      } else {
        s.stamina = Math.min(100, s.stamina + 20 * dt);
        pRb.setLinvel({ x: curVel.x * 0.72, y: curVel.y, z: curVel.z * 0.72 }, true);
        switchAnim(!s.onGround ? 'Run' : 'Idle', !s.onGround ? 0.25 : 1.0);
      }

      const cl = clampCity(curPos.x, curPos.z);
      if (cl.x !== curPos.x || cl.z !== curPos.z) {
        pRb.setTranslation({ x: cl.x, y: curPos.y, z: cl.z }, true);
      }

      if (carRbRef.current) {
        const cp = carRbRef.current.translation();
        s.carPos.set(cp.x, cp.y, cp.z);
      }
      if (bikeRbRef.current) {
        const bp = bikeRbRef.current.translation();
        s.bikePos.set(bp.x, bp.y, bp.z);
      }
    }

    if (carLightRef.current) {
      carLightRef.current.intensity = s.inVehicle === 'car' ? (nightAmount > 0.2 ? 14 : 3) : 0;
    }

    if (soldierVisualRef.current) {
      soldierVisualRef.current.rotation.y = s.yaw + Math.PI;
      soldierVisualRef.current.visible = !s.inVehicle;
    }

    // Update shared playerPosRef & step animated building doors (auto-closing behind player)
    const pNow = pRb.translation();
    if (playerPosRef?.current) {
      playerPosRef.current.set(pNow.x, pNow.y, pNow.z);
    }
    if (playerVehicleInfoRef?.current) {
      playerVehicleInfoRef.current.carPos.copy(s.carPos);
      playerVehicleInfoRef.current.bikePos.copy(s.bikePos);
      playerVehicleInfoRef.current.inVehicle = s.inVehicle;
    }
    stepBuildingDoors(dt, pNow, allBuildings);

    // Seamless Indoor/Outdoor third-person shoulder camera + ceiling clamp + raycast wall collision
    const insideBuilding = findBuildingContainingPoint(pNow.x, pNow.y, pNow.z, allBuildings);
    s.indoorBlend = THREE.MathUtils.lerp(s.indoorBlend || 0, insideBuilding ? 1 : 0, Math.min(1, dt * 6));

    const desiredLook = new THREE.Vector3(
      pNow.x,
      pNow.y + THREE.MathUtils.lerp(1.15, 0.85, s.indoorBlend),
      pNow.z
    );
    s.smoothLook.lerp(desiredLook, reducedMotion ? 1 : Math.min(1, dt * 15));

    const outdoorDist = s.inVehicle ? s.camDist + 2.2 : s.camDist;
    const desiredDist = THREE.MathUtils.lerp(outdoorDist, Math.min(s.camDist, 3.65), s.indoorBlend);
    const activePitch = THREE.MathUtils.lerp(s.camPitch, Math.min(s.camPitch, 0.34), s.indoorBlend);
    const horiz = Math.cos(activePitch) * desiredDist;
    const vert = Math.sin(activePitch) * desiredDist;
    const maxCamY = s.carFlying ? 115 : THREE.MathUtils.lerp(42, 4.65, s.indoorBlend);
    const idealCamPos = new THREE.Vector3(
      s.smoothLook.x + Math.sin(s.camYaw) * horiz,
      Math.min(maxCamY, Math.max(1.0, s.smoothLook.y + vert)),
      s.smoothLook.z + Math.cos(s.camYaw) * horiz
    );

    const camDir = idealCamPos.clone().sub(s.smoothLook);
    const camLen = camDir.length();
    if (camLen > 0.1 && camCollidersRef.current.length > 0) {
      camDir.normalize();
      raycasterRef.current.set(s.smoothLook, camDir);
      raycasterRef.current.far = camLen;
      const hits = raycasterRef.current.intersectObjects(camCollidersRef.current, false);
      const validHit = hits.find((h) => h.distance > 1.2);
      if (validHit) {
        idealCamPos.copy(s.smoothLook).addScaledVector(camDir, Math.max(1.4, validHit.distance - 0.35));
      }
    }

    camera.position.lerp(idealCamPos, Math.min(1, dt * 14));
    camera.lookAt(s.smoothLook);

    const elapsed = state.clock.elapsedTime;
    if (elapsed - s.lastTelemetry > 0.12) {
      s.lastTelemetry = elapsed;
      const nearby = s.findNearby?.() || null;

      let currentZone = 'Central Cyber Park';
      if (insideBuilding) {
        currentZone = `${insideBuilding.name} (Indoor)`;
      } else {
        for (const d of allBuildings) {
          if (Math.hypot(pNow.x - d.position[0], pNow.z - d.position[2]) < 24) {
            currentZone = d.name;
            break;
          }
        }
      }

      const activeSpeed =
        s.inVehicle === 'car'
          ? Math.abs(s.carSpeed)
          : s.inVehicle === 'bike'
          ? Math.abs(s.bikeSpeed)
          : Math.hypot(curVel.x, curVel.z);

      onTelemetry?.({
        x: pNow.x,
        z: pNow.z,
        yaw: s.yaw,
        stamina: Math.round(s.stamina),
        inVehicle: s.inVehicle,
        carFlying: s.inVehicle === 'car' && s.carFlying,
        altitude: Math.max(0, Math.round(pNow.y)),
        speedKmh: Math.round(activeSpeed * 3.6),
        currentZone,
        nearby,
      });
    }
  });

  return (
    <>
      <RigidBody
        ref={playerRbRef}
        colliders={false}
        mass={1}
        type="dynamic"
        position={[initialPlayerPos?.[0] || 0, 1.2, initialPlayerPos?.[2] || 8]}
        enabledRotations={[false, false, false]}
        linearDamping={0.5}
      >
        <CapsuleCollider args={[0.55, 0.36]} />
        <group ref={soldierVisualRef} position={[0, -0.91, 0]}>
          <primitive object={soldierScene} />
        </group>
      </RigidBody>

      <RigidBody
        ref={carRbRef}
        colliders={false}
        mass={2.5}
        type="dynamic"
        position={[7.6, 0.45, 14]}
        enabledRotations={[false, false, false]}
        linearDamping={1.5}
      >
        <CuboidCollider args={[1.05, 0.65, 2.25]} position={[0, 0.65, 0]} />
        <primitive object={playerCarRig.root} />
        <spotLight
          ref={carLightRef}
          position={[0, 0.8, 2.2]}
          angle={0.45}
          penumbra={0.5}
          intensity={0}
          distance={36}
          color="#e0f2fe"
        />
      </RigidBody>

      <RigidBody
        ref={bikeRbRef}
        colliders={false}
        mass={2.2}
        type="dynamic"
        position={[-7.6, 0.45, 14]}
        enabledRotations={[false, false, false]}
        linearDamping={2.4}
      >
        <CuboidCollider args={[0.58, 0.55, 1.18]} position={[0, 0.55, 0]} />
        <CyberMotorcycle
          frontForkRef={bikeForkRef}
          frontWheelRef={bikeFrontWheelRef}
          rearWheelRef={bikeRearWheelRef}
          brakeMatRef={bikeBrakeMatRef}
        />
      </RigidBody>
    </>
  );
}

useGLTF.preload('/models/Soldier.glb', '/draco/');
useGLTF.preload('/models/CarConcept.glb', '/draco/');
