import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';

/**
 * Wraps a Three.js Object3D in a clean pivot Group positioned at the mesh group's
 * bounding-box center in `rootSpace` coordinates, preserving world transforms.
 */
function wrapNodeAtAxleCenter(rootSpace, targetNode, parentContainer) {
  if (!targetNode || !targetNode.parent) return null;
  rootSpace.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(targetNode);
  if (box.isEmpty()) return null;

  const worldCenter = new THREE.Vector3();
  box.getCenter(worldCenter);
  const wheelRadius = Math.max(0.22, (box.max.y - box.min.y) * 0.5);

  const steerPivot = new THREE.Group();
  steerPivot.name = `${targetNode.name}_SteerPivot`;
  parentContainer.worldToLocal(steerPivot.position.copy(worldCenter));
  parentContainer.add(steerPivot);

  const spinPivot = new THREE.Group();
  spinPivot.name = `${targetNode.name}_SpinPivot`;
  steerPivot.add(spinPivot);

  const children = [...targetNode.children];
  if (children.length > 0) {
    children.forEach((child) => {
      const cName = (child.name || '').toLowerCase();
      if (cName.includes('brakepad')) {
        steerPivot.attach(child);
      } else {
        spinPivot.attach(child);
      }
    });
  } else {
    spinPivot.attach(targetNode);
  }

  return { steerPivot, spinPivot, wheelRadius };
}

/**
 * Procedural Cyber Patrol SUV or Autonomous Shuttle Van (distinct vehicle silhouettes & lighting)
 * with full 4-wheel spin, front steering, suspension chassis group, headlights, brake lights & indicators.
 */
export function buildVariantVehicleInstance({
  variant = 'suv',
  paintHex = '#0ea5e9',
  shadows = true,
} = {}) {
  const isVan = variant === 'shuttle';
  const vehicleRoot = new THREE.Group();
  const wheelLayer = new THREE.Group();
  const chassisGroup = new THREE.Group();
  vehicleRoot.add(wheelLayer);
  vehicleRoot.add(chassisGroup);

  const wheelRadius = isVan ? 0.36 : 0.4;
  const trackX = isVan ? 0.94 : 0.98;
  const frontZ = isVan ? 1.52 : 1.44;
  const rearZ = isVan ? -1.48 : -1.42;
  const tireMat = new THREE.MeshStandardMaterial({ color: '#181c24', roughness: 0.85, metalness: 0.15 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.25, metalness: 0.88 });
  const spokeMat = new THREE.MeshStandardMaterial({ color: paintHex, emissive: paintHex, emissiveIntensity: 0.55 });

  const makeWheel = (wx, wz, isFront) => {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, wheelRadius, wz);
    const spinPivot = new THREE.Group();
    steerPivot.add(spinPivot);

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.26, 20), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = shadows;
    spinPivot.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius * 0.62, wheelRadius * 0.62, 0.27, 16), rimMat);
    rim.rotation.z = Math.PI / 2;
    spinPivot.add(rim);

    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, wheelRadius * 1.1, 0.06), spokeMat);
    spinPivot.add(spoke);

    wheelLayer.add(steerPivot);
    return { steerPivot, spinPivot, isFront };
  };

  const fl = makeWheel(trackX, frontZ, true);
  const fr = makeWheel(-trackX, frontZ, true);
  const rl = makeWheel(trackX, rearZ, false);
  const rr = makeWheel(-trackX, rearZ, false);
  const wheels = [fl, fr, rl, rr];

  const bodyMat = new THREE.MeshStandardMaterial({ color: paintHex, metalness: 0.65, roughness: 0.28 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.5, roughness: 0.45 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#0c243c', metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.82 });

  // Main Body Hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.04, isVan ? 0.82 : 0.7, isVan ? 4.45 : 4.35), bodyMat);
  hull.position.set(0, wheelRadius + (isVan ? 0.46 : 0.42), 0);
  hull.castShadow = shadows;
  hull.receiveShadow = shadows;
  chassisGroup.add(hull);

  // Upper Cabin / Cargo Module
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(isVan ? 1.94 : 1.72, isVan ? 0.76 : 0.58, isVan ? 3.55 : 2.25),
    isVan ? trimMat : glassMat
  );
  cabin.position.set(0, wheelRadius + (isVan ? 1.2 : 1.02), isVan ? -0.15 : -0.18);
  cabin.castShadow = shadows;
  chassisGroup.add(cabin);

  // Roof Bar / Accent Trim
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(isVan ? 1.88 : 1.56, 0.1, isVan ? 3.4 : 1.8),
    isVan ? bodyMat : trimMat
  );
  roof.position.set(0, wheelRadius + (isVan ? 1.62 : 1.34), isVan ? -0.15 : -0.2);
  chassisGroup.add(roof);

  if (variant === 'cruiser') {
    const lightbar = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.12, 0.22),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.8 })
    );
    lightbar.position.set(0, wheelRadius + 1.44, -0.05);
    chassisGroup.add(lightbar);
  } else if (isVan) {
    [-0.99, 0.99].map((sx) => {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.1, 2.8),
        new THREE.MeshStandardMaterial({ color: '#00f5d4', emissive: '#00f5d4', emissiveIntensity: 1.2 })
      );
      strip.position.set(sx, wheelRadius + 0.9, -0.2);
      chassisGroup.add(strip);
    });
  }

  // Headlights, Taillights & Left/Right Blinking Turn Indicators
  const headMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: '#e0f2fe', emissiveIntensity: 1.8 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.6 });
  const leftIndMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 0.1 });
  const rightIndMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 0.1 });

  const zFront = isVan ? 2.24 : 2.19;
  const zBack = isVan ? -2.24 : -2.19;
  const ly = wheelRadius + 0.52;

  [-0.7, 0.7].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.06), headMat);
    hl.position.set(lx, ly, zFront);
    chassisGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.06), tailMat);
    tl.position.set(lx, ly, zBack);
    chassisGroup.add(tl);
  });

  // Left (+X) & Right (-X) corner turn indicator lamps
  [zFront, zBack].forEach((iz) => {
    const li = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), leftIndMat);
    li.position.set(0.94, ly, iz);
    chassisGroup.add(li);

    const ri = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), rightIndMat);
    ri.position.set(-0.94, ly, iz);
    chassisGroup.add(ri);
  });

  // Subtle Additive Headlight Ground Pool (illuminates asphalt ahead at dusk/night with near-zero GPU cost)
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });
  const beamPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.8), beamMat);
  beamPlane.rotation.x = -Math.PI / 2;
  beamPlane.position.set(0, 0.045, zFront + 2.9);
  vehicleRoot.add(beamPlane);

  const animState = {
    spinAngle: 0,
    steerAngle: 0,
    pitch: 0,
    roll: 0,
    heave: 0,
    heaveVel: 0,
    prevSpeed: 0,
    bumpPhase: Math.random() * 10,
    blinkClock: 0,
  };

  const updateRig = (dt, { speed = 0, steerInput = 0, braking = false, nightAmount = 0.25 } = {}) => {
    const safeDt = Math.min(dt, 0.05);
    if (safeDt <= 0) return;

    animState.spinAngle = (animState.spinAngle + (speed / wheelRadius) * safeDt) % (Math.PI * 200);
    animState.steerAngle = THREE.MathUtils.lerp(
      animState.steerAngle,
      THREE.MathUtils.clamp(steerInput, -0.46, 0.46),
      Math.min(1, safeDt * 12)
    );

    fl.steerPivot.rotation.y = animState.steerAngle;
    fr.steerPivot.rotation.y = animState.steerAngle;
    for (const w of wheels) w.spinPivot.rotation.x = animState.spinAngle;

    const accel = (speed - animState.prevSpeed) / safeDt;
    animState.prevSpeed = speed;
    animState.pitch = THREE.MathUtils.lerp(animState.pitch, THREE.MathUtils.clamp(-accel * 0.002, -0.04, 0.04), Math.min(1, safeDt * 9));
    animState.roll = THREE.MathUtils.lerp(animState.roll, THREE.MathUtils.clamp(-animState.steerAngle * (speed / 22) * 0.09, -0.05, 0.05), Math.min(1, safeDt * 9));

    animState.bumpPhase += Math.abs(speed) * safeDt * 3.6;
    const ripple = Math.abs(speed) > 0.4 ? Math.sin(animState.bumpPhase) * Math.min(0.012, Math.abs(speed) * 0.0007) : 0;
    chassisGroup.rotation.x = animState.pitch;
    chassisGroup.rotation.z = animState.roll;
    chassisGroup.position.y = ripple;

    headMat.emissiveIntensity = nightAmount > 0.25 ? 2.6 : 1.5;
    beamMat.opacity = nightAmount > 0.2 ? 0.14 + nightAmount * 0.16 : 0.06;
    tailMat.emissiveIntensity = braking || speed < -0.25 ? 2.8 : 0.6;

    // Blinking turn indicators when steering left or right
    animState.blinkClock += safeDt;
    const blinkOn = Math.sin(animState.blinkClock * 13) > 0;
    leftIndMat.emissiveIntensity = steerInput > 0.12 && blinkOn ? 2.8 : 0.08;
    rightIndMat.emissiveIntensity = steerInput < -0.12 && blinkOn ? 2.8 : 0.08;
  };

  return { root: vehicleRoot, wheelRadius, updateRig, animState };
}

/**
 * Clones CarConcept.glb, normalizes scale & floor contact (min.y = 0),
 * extracts rotatable/steerable front & rear wheels, suspension chassis group,
 * steering wheel, working headlights, brake taillights, and turn indicators.
 */
export function buildRiggedCarInstance(carScene, { paintHex = '#0ea5e9', shadows = true, targetLength = 4.4 } = {}) {
  const effectivePaint = paintHex || '#0ea5e9';
  const rawClone = SkeletonUtils.clone(carScene);

  const initBox = new THREE.Box3().setFromObject(rawClone);
  const initSize = new THREE.Vector3();
  initBox.getSize(initSize);
  const scale = targetLength / (Math.max(initSize.x, initSize.z) || 1);
  rawClone.scale.setScalar(scale);

  rawClone.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(rawClone);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  rawClone.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

  const vehicleRoot = new THREE.Group();
  const chassisGroup = new THREE.Group();
  const wheelLayer = new THREE.Group();
  vehicleRoot.add(wheelLayer);
  vehicleRoot.add(chassisGroup);
  chassisGroup.add(rawClone);

  const taillightMats = [];
  const headlightMats = [];
  const turnSignalMats = [];

  rawClone.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = shadows;
      obj.receiveShadow = shadows;
      if (obj.material) {
        const mName = (obj.material.name || '').toLowerCase();
        const oName = (obj.name || '').toLowerCase();
        const isBrakeLight = oName.includes('taillight') || mName.includes('brakelight');
        const isHeadlight = oName.includes('headlight') || mName.includes('headlight');
        const isTurnSignal = oName.includes('turnsignal') || mName.includes('signallight');

        if (!mName.includes('glass')) {
          obj.material = obj.material.clone();
          // Strip ALL default Carmine/Red paint & red accents so no red car is ever shown
          const isCarmineOrPaint =
            mName.includes('carmine') ||
            mName.includes('paint') ||
            mName.includes('mechanical') ||
            mName.includes('pearl') ||
            mName.includes('graphite');
          if (isCarmineOrPaint) {
            obj.material.color = new THREE.Color(
              mName.includes('paint 2') || mName.includes('graphite') ? '#1e293b' : effectivePaint
            );
            obj.material.metalness = 0.64;
            obj.material.roughness = 0.26;
          } else if (
            !isBrakeLight &&
            obj.material.color &&
            obj.material.color.r > 0.35 &&
            obj.material.color.g < 0.22 &&
            obj.material.color.b < 0.22
          ) {
            obj.material.color = new THREE.Color(effectivePaint);
          } else if (
            obj.material.color &&
            obj.material.color.r < 0.08 &&
            obj.material.color.g < 0.08 &&
            obj.material.color.b < 0.08 &&
            !mName.includes('tire')
          ) {
            obj.material.color.offsetHSL(0, 0, 0.08);
          }
        }
        if (isBrakeLight) {
          obj.material.emissive = new THREE.Color('#ef4444');
          obj.material.emissiveIntensity = 0.6;
          taillightMats.push(obj.material);
        }
        if (isHeadlight) {
          obj.material.emissive = new THREE.Color('#e0f2fe');
          obj.material.emissiveIntensity = 1.6;
          headlightMats.push(obj.material);
        }
        if (isTurnSignal) {
          obj.material.emissive = new THREE.Color('#f59e0b');
          obj.material.emissiveIntensity = 0.1;
          turnSignalMats.push(obj.material);
        }
      }
    }
  });

  // Left & Right front/rear corner amber indicator lenses + subtle headlight road beam
  const leftIndMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 0.1 });
  const rightIndMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 0.1 });
  [2.05, -2.05].forEach((iz) => {
    const li = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.08), leftIndMat);
    li.position.set(0.86, 0.54, iz);
    chassisGroup.add(li);
    const ri = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.08), rightIndMat);
    ri.position.set(-0.86, 0.54, iz);
    chassisGroup.add(ri);
  });

  const beamMat = new THREE.MeshBasicMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const beamPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.6), beamMat);
  beamPlane.rotation.x = -Math.PI / 2;
  beamPlane.position.set(0, 0.045, 4.9);
  vehicleRoot.add(beamPlane);

  // Deployable Anti-Gravity Flight Wings & Thruster Halo (visible in Flying Car Mode)
  const flightGroup = new THREE.Group();
  flightGroup.visible = false;
  const wingMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.85, roughness: 0.2 });
  const thrusterMat = new THREE.MeshStandardMaterial({
    color: '#00f5d4',
    emissive: '#00f5d4',
    emissiveIntensity: 2.2,
    transparent: true,
    opacity: 0.9,
  });
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.07, 0.95), wingMat);
    wing.position.set(side * 1.48, 0.56, -0.15);
    wing.rotation.z = side * -0.08;
    flightGroup.add(wing);

    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.96), thrusterMat);
    tip.position.set(side * 2.15, 0.52, -0.15);
    flightGroup.add(tip);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.08, 16), thrusterMat);
    pad.position.set(side * 0.78, 0.08, 0.2);
    flightGroup.add(pad);
  });
  chassisGroup.add(flightGroup);

  vehicleRoot.updateMatrixWorld(true);

  const flNode = rawClone.getObjectByName('WheelFrontL');
  const frNode = rawClone.getObjectByName('WheelFrontR');
  const rlNode = rawClone.getObjectByName('WheelRearL');
  const rrNode = rawClone.getObjectByName('WheelRearR');
  const steeringWheelNode = rawClone.getObjectByName('InteriorSteeringCylinder');

  const fl = wrapNodeAtAxleCenter(vehicleRoot, flNode, wheelLayer);
  const fr = wrapNodeAtAxleCenter(vehicleRoot, frNode, wheelLayer);
  const rl = wrapNodeAtAxleCenter(vehicleRoot, rlNode, wheelLayer);
  const rr = wrapNodeAtAxleCenter(vehicleRoot, rrNode, wheelLayer);

  const wheels = [fl, fr, rl, rr].filter(Boolean);
  const avgRadius = wheels.length > 0 ? wheels.reduce((acc, w) => acc + w.wheelRadius, 0) / wheels.length : 0.34;

  const animState = {
    spinAngle: 0,
    steerAngle: 0,
    pitch: 0,
    roll: 0,
    heave: 0,
    heaveVel: 0,
    prevSpeed: 0,
    bumpPhase: Math.random() * 10,
    blinkClock: 0,
  };

  const updateRig = (dt, { speed = 0, steerInput = 0, braking = false, nightAmount = 0.25, flying = false, verticalVel = 0 } = {}) => {
    const safeDt = Math.min(dt, 0.05);
    if (safeDt <= 0) return;

    flightGroup.visible = Boolean(flying);

    const omega = flying ? speed * 0.35 : speed / (avgRadius || 0.34);
    animState.spinAngle = (animState.spinAngle + omega * safeDt) % (Math.PI * 200);

    const targetSteer = THREE.MathUtils.clamp(steerInput, -0.48, 0.48);
    animState.steerAngle = THREE.MathUtils.lerp(animState.steerAngle, targetSteer, Math.min(1, safeDt * 12));

    if (fl) fl.steerPivot.rotation.y = animState.steerAngle;
    if (fr) fr.steerPivot.rotation.y = animState.steerAngle;
    for (const w of wheels) w.spinPivot.rotation.x = animState.spinAngle;

    if (steeringWheelNode) steeringWheelNode.rotation.z = -animState.steerAngle * 2.1;

    const accel = (speed - animState.prevSpeed) / safeDt;
    animState.prevSpeed = speed;

    const targetPitch = flying
      ? THREE.MathUtils.clamp(-verticalVel * 0.018, -0.22, 0.22)
      : THREE.MathUtils.clamp(-accel * 0.0022, -0.045, 0.045);
    const targetRoll = flying
      ? THREE.MathUtils.clamp(-animState.steerAngle * 0.55, -0.26, 0.26)
      : THREE.MathUtils.clamp(-animState.steerAngle * (speed / 22) * 0.095, -0.055, 0.055);
    animState.pitch = THREE.MathUtils.lerp(animState.pitch, targetPitch, Math.min(1, safeDt * 9));
    animState.roll = THREE.MathUtils.lerp(animState.roll, targetRoll, Math.min(1, safeDt * 9));

    animState.bumpPhase += (flying ? 4.5 : Math.abs(speed)) * safeDt * 3.8;
    const roadRipple = flying
      ? Math.sin(animState.bumpPhase * 0.45) * 0.05
      : Math.abs(speed) > 0.4
      ? Math.sin(animState.bumpPhase) * Math.min(0.012, Math.abs(speed) * 0.0007)
      : 0;
    const springF = -animState.heave * 42 - animState.heaveVel * 8.5;
    animState.heaveVel += springF * safeDt;
    animState.heave = THREE.MathUtils.clamp(animState.heave + animState.heaveVel * safeDt, -0.06, 0.06);

    chassisGroup.rotation.x = animState.pitch;
    chassisGroup.rotation.z = animState.roll;
    chassisGroup.position.y = animState.heave + roadRipple;

    const tailIntensity = braking || speed < -0.25 ? 2.8 : 0.6;
    for (const mat of taillightMats) mat.emissiveIntensity = tailIntensity;

    const headIntensity = nightAmount > 0.25 || flying ? 2.6 : 1.5;
    for (const mat of headlightMats) mat.emissiveIntensity = headIntensity;
    beamMat.opacity = flying ? 0.04 : nightAmount > 0.2 ? 0.14 + nightAmount * 0.16 : 0.06;

    animState.blinkClock += safeDt;
    const blinkOn = Math.sin(animState.blinkClock * 13) > 0;
    const turning = Math.abs(steerInput) > 0.12;
    for (const mat of turnSignalMats) mat.emissiveIntensity = turning && blinkOn ? 2.4 : 0.1;
    leftIndMat.emissiveIntensity = steerInput > 0.12 && blinkOn ? 2.8 : 0.08;
    rightIndMat.emissiveIntensity = steerInput < -0.12 && blinkOn ? 2.8 : 0.08;
  };

  return {
    root: vehicleRoot,
    wheelRadius: avgRadius,
    updateRig,
    animState,
  };
}
