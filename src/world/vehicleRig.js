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
  // Convert worldCenter into parentContainer local space (since rootSpace IS parentContainer or aligned with it)
  parentContainer.worldToLocal(steerPivot.position.copy(worldCenter));
  parentContainer.add(steerPivot);

  const spinPivot = new THREE.Group();
  spinPivot.name = `${targetNode.name}_SpinPivot`;
  steerPivot.add(spinPivot);

  // Move non-caliper meshes into spinPivot (brake pad stays on steerPivot so calipers steer without spinning!)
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
 * Clones CarConcept.glb, normalizes scale & floor contact (min.y = 0),
 * extracts rotatable/steerable front & rear wheels, suspension chassis group,
 * steering wheel, and brake taillights.
 */
export function buildRiggedCarInstance(carScene, { paintHex = null, shadows = true, targetLength = 4.4 } = {}) {
  const rawClone = SkeletonUtils.clone(carScene);

  // Normalize car dimensions cleanly so bottom of tires rests on y = 0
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
  const chassisGroup = new THREE.Group(); // Suspended body shell (pitch, roll, vertical heave)
  const wheelLayer = new THREE.Group(); // Unsprung wheels planted on the road
  vehicleRoot.add(wheelLayer);
  vehicleRoot.add(chassisGroup);
  chassisGroup.add(rawClone);

  const taillightMats = [];

  rawClone.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = shadows;
      obj.receiveShadow = shadows;
      if (obj.material) {
        const mName = (obj.material.name || '').toLowerCase();
        const oName = (obj.name || '').toLowerCase();
        if (paintHex && !mName.includes('glass')) {
          if (mName.includes('mechanical') || mName.includes('paint 1') || mName.includes('paint 2')) {
            obj.material = obj.material.clone();
            if (mName.includes('mechanical') || mName.includes('paint 1')) {
              obj.material.color = new THREE.Color(paintHex);
            }
          }
        }
        if (oName.includes('taillight') || mName.includes('brakelight')) {
          obj.material = obj.material.clone();
          obj.material.emissive = new THREE.Color('#ef4444');
          obj.material.emissiveIntensity = 0.45;
          taillightMats.push(obj.material);
        }
      }
    }
  });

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
  };

  /**
   * Updates wheel rotation, front steering angle, suspension spring pitch/roll/heave, and brake lights.
   */
  const updateRig = (dt, { speed = 0, steerInput = 0, braking = false } = {}) => {
    const safeDt = Math.min(dt, 0.05);
    if (safeDt <= 0) return;

    // 1. Exact angular wheel rolling speed: omega = v / r (+Z forward => positive X rotation rolls forward)
    const omega = speed / (avgRadius || 0.34);
    animState.spinAngle = (animState.spinAngle + omega * safeDt) % (Math.PI * 200);

    // Smoothly interpolate front wheel steering angle (max +-0.46 rad ~ 26 deg)
    const targetSteer = THREE.MathUtils.clamp(steerInput, -0.48, 0.48);
    animState.steerAngle = THREE.MathUtils.lerp(animState.steerAngle, targetSteer, Math.min(1, safeDt * 12));

    if (fl) fl.steerPivot.rotation.y = animState.steerAngle;
    if (fr) fr.steerPivot.rotation.y = animState.steerAngle;
    for (const w of wheels) {
      w.spinPivot.rotation.x = animState.spinAngle;
    }

    if (steeringWheelNode) {
      steeringWheelNode.rotation.z = -animState.steerAngle * 2.1;
    }

    // 2. Suspension spring-damper chassis pitch (squat on accel, dive on brake) + cornering roll
    const accel = (speed - animState.prevSpeed) / safeDt;
    animState.prevSpeed = speed;

    const targetPitch = THREE.MathUtils.clamp(-accel * 0.0022, -0.045, 0.045);
    const targetRoll = THREE.MathUtils.clamp(-animState.steerAngle * (speed / 22) * 0.095, -0.055, 0.055);
    animState.pitch = THREE.MathUtils.lerp(animState.pitch, targetPitch, Math.min(1, safeDt * 9));
    animState.roll = THREE.MathUtils.lerp(animState.roll, targetRoll, Math.min(1, safeDt * 9));

    // Subtle road tire vibration & damped vertical heave
    animState.bumpPhase += Math.abs(speed) * safeDt * 3.8;
    const roadRipple = Math.abs(speed) > 0.4 ? Math.sin(animState.bumpPhase) * Math.min(0.012, Math.abs(speed) * 0.0007) : 0;
    const springF = -animState.heave * 42 - animState.heaveVel * 8.5;
    animState.heaveVel += springF * safeDt;
    animState.heave = THREE.MathUtils.clamp(animState.heave + animState.heaveVel * safeDt, -0.06, 0.06);

    chassisGroup.rotation.x = animState.pitch;
    chassisGroup.rotation.z = animState.roll;
    chassisGroup.position.y = animState.heave + roadRipple;

    // 3. Responsive brake / reverse taillights
    const tailIntensity = braking || speed < -0.25 ? 2.6 : 0.45;
    for (const mat of taillightMats) {
      mat.emissiveIntensity = tailIntensity;
    }
  };

  const triggerSuspensionBump = (impulse = -0.35) => {
    animState.heaveVel += impulse;
  };

  return {
    root: vehicleRoot,
    wheelRadius: avgRadius,
    updateRig,
    triggerSuspensionBump,
    animState,
  };
}
