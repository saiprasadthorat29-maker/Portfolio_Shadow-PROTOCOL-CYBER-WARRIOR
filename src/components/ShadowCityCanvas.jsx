import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CITY_BOUNDS, DISTRICTS, PERIMETER_TOWERS } from '../data/districts';

function createBuildingSignTexture(title, subtitle, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(4, 10, 22, 0.94)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = accentHex;
  ctx.fillRect(24, 28, 10, canvas.height - 56);

  ctx.font = 'bold 42px Orbitron, sans-serif';
  ctx.fillStyle = '#eef6ff';
  ctx.fillText(title.toUpperCase(), 54, 86);

  ctx.font = '24px JetBrains Mono, monospace';
  ctx.fillStyle = accentHex;
  ctx.fillText(subtitle.slice(0, 48), 54, 140);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWindowFacadeTexture(accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#070d1a';
  ctx.fillRect(0, 0, 512, 1024);

  // Architectural vertical mullion lines
  ctx.fillStyle = '#0c162b';
  for (let x = 0; x < 512; x += 64) {
    ctx.fillRect(x, 0, 6, 1024);
  }

  for (let y = 18; y < 1000; y += 30) {
    // Occasional dark mechanical floor
    if (y % 240 < 30) {
      ctx.fillStyle = '#040811';
      ctx.fillRect(0, y, 512, 22);
      continue;
    }
    for (let x = 14; x < 498; x += 32) {
      const seed = Math.sin(x * 17.3 + y * 9.7);
      if (seed > 0.05) {
        ctx.fillStyle = seed > 0.68 ? accentHex : '#bae6fd';
        ctx.globalAlpha = seed > 0.68 ? 0.72 : 0.24 + ((x + y) % 4) * 0.08;
      } else {
        ctx.fillStyle = '#0d192e';
        ctx.globalAlpha = 0.92;
      }
      ctx.fillRect(x, y, 20, 18);
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAsphaltRoadTexture(vertical = true) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Dark wet cyber asphalt
  ctx.fillStyle = '#0b101b';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect((i * 73) % 256, (i * 137) % 512, 3, 3);
  }

  // Curb cyan neon edge lines
  ctx.fillStyle = 'rgba(0, 245, 212, 0.45)';
  ctx.fillRect(6, 0, 4, 512);
  ctx.fillRect(246, 0, 4, 512);

  // Dashed lane lines
  ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(125, y + 8, 6, 36);
  }

  // Side lane dashes
  ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(64, y + 12, 3, 28);
    ctx.fillRect(189, y + 12, 3, 28);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, vertical ? 14 : 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSidewalkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#070c17';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 34);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createVerticalHoloBannerTexture(text, colorHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(4, 9, 20, 0.88)';
  ctx.fillRect(0, 0, 128, 512);
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 120, 504);

  ctx.save();
  ctx.translate(64, 256);
  ctx.rotate(-Math.PI / 2);
  ctx.font = 'bold 34px Orbitron, sans-serif';
  ctx.fillStyle = colorHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCertLabelTexture(title, issuer) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(3, 12, 24, 0.92)';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#00f5d4';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 120);

  ctx.font = 'bold 24px Inter, sans-serif';
  ctx.fillStyle = '#eef6ff';
  const shortTitle = title.length > 32 ? title.slice(0, 31) + '…' : title;
  ctx.fillText(shortTitle, 20, 52);

  ctx.font = '19px JetBrains Mono, monospace';
  ctx.fillStyle = '#00f5d4';
  const shortIssuer = issuer.length > 36 ? issuer.slice(0, 35) + '…' : issuer;
  ctx.fillText(shortIssuer, 20, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDome() {
  const geo = new THREE.SphereGeometry(260, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x02040a) },
      midColor: { value: new THREE.Color(0x09162e) },
      horizonColor: { value: new THREE.Color(0x1b1140) },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.05, 0.25, h));
        col = mix(col, topColor, smoothstep(0.25, 0.85, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

// Sculpted humanoid Cyber Warrior (organic capsule limbs, armored chest, visor helmet, trench coat)
function buildRealisticCyberWarrior() {
  const group = new THREE.Group();

  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.45,
    roughness: 0.42,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.82,
    roughness: 0.22,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.25,
    roughness: 0.55,
  });
  const glowCyan = new THREE.MeshStandardMaterial({
    color: 0x00f5d4,
    emissive: 0x00f5d4,
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x0a1628,
    emissive: 0x0284c7,
    emissiveIntensity: 0.22,
    roughness: 0.5,
    metalness: 0.3,
    side: THREE.DoubleSide,
  });

  const shadowMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 28),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55 })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.03;
  group.add(shadowMesh);

  const body = new THREE.Group();
  group.add(body);

  // Pelvis / Waist
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.24, 14), armorMat);
  pelvis.position.y = 1.04;
  body.add(pelvis);

  // Sculpted Torso (tapered chest)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.21, 0.58, 16), suitMat);
  torso.position.y = 1.42;
  torso.castShadow = true;
  body.add(torso);

  // Chest Armor Plate + Arc Reactor Core
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.34), armorMat);
  chestPlate.position.set(0, 1.5, 0.04);
  body.add(chestPlate);

  const core = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 20), glowCyan);
  core.position.set(0, 1.52, 0.22);
  body.add(core);

  const spine = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.44, 4, 8), glowCyan);
  spine.position.set(0, 1.44, -0.2);
  body.add(spine);

  // Neck + Sculpted Cyber Helmet + Curved Visor
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 12), skinMat);
  neck.position.y = 1.76;
  body.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 18), armorMat);
  head.scale.set(0.92, 1.08, 1.02);
  head.position.y = 1.98;
  head.castShadow = true;
  body.add(head);

  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.205, 0.205, 0.075, 18, 1, true, -Math.PI * 0.38, Math.PI * 0.76),
    glowCyan
  );
  visor.position.set(0, 2.0, 0.02);
  body.add(visor);

  // Shoulder Pauldrons
  const pauldronGeo = new THREE.SphereGeometry(0.14, 12, 10);
  const paulL = new THREE.Mesh(pauldronGeo, armorMat);
  paulL.scale.set(1.1, 0.85, 1.1);
  paulL.position.set(-0.34, 1.66, 0);
  const paulR = paulL.clone();
  paulR.position.x = 0.34;
  body.add(paulL, paulR);

  // Cyber Trench Coat Tails
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.05, 4, 4), coatMat);
  cape.position.set(0, 1.12, -0.24);
  cape.rotation.x = 0.12;
  body.add(cape);

  // Articulated Arms (upper + forearm + glowing gauntlet strip)
  const makeArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.34, 1.64, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.28, 6, 10), suitMat);
    upper.position.y = -0.18;
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.26, 6, 10), armorMat);
    forearm.position.y = -0.48;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 6, 16), glowCyan);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.56;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), skinMat);
    hand.position.y = -0.68;
    arm.add(upper, forearm, cuff, hand);
    return arm;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);
  body.add(armL, armR);

  // Articulated Legs (thigh + shin + cyber boot)
  const makeLeg = (side) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.14, 0.96, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.32, 6, 10), suitMat);
    thigh.position.y = -0.22;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.34, 6, 10), armorMat);
    shin.position.y = -0.58;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.3), armorMat);
    boot.position.set(0, -0.88, 0.05);
    const bootGlow = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.035, 0.31), glowCyan);
    bootGlow.position.set(0, -0.92, 0.05);
    leg.add(thigh, shin, boot, bootGlow);
    return leg;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  body.add(legL, legR);

  return { group, body, armL, armR, legL, legR, cape, core, shadowMesh };
}

// Driveable GTA Cyber-Bike ("SHADOW INTERCEPTOR")
function buildShadowInterceptor() {
  const bike = new THREE.Group();

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x090f1d,
    metalness: 0.85,
    roughness: 0.18,
  });
  const neonMat = new THREE.MeshStandardMaterial({
    color: 0x00f5d4,
    emissive: 0x00f5d4,
    emissiveIntensity: 2.2,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 2.0,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.75,
    metalness: 0.2,
  });

  // Main sleek fairing
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.62, 2.7), chassisMat);
  body.position.y = 0.72;
  body.castShadow = true;
  bike.add(body);

  // Windscreen cowl
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.35, 0.9), chassisMat);
  cowl.position.set(0, 1.02, 0.55);
  cowl.rotation.x = 0.35;
  bike.add(cowl);

  // Neon side strips
  const stripL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 2.3), neonMat);
  stripL.position.set(-0.44, 0.74, 0);
  const stripR = stripL.clone();
  stripR.position.x = 0.44;
  bike.add(stripL, stripR);

  // Front & Rear Tron-style wheels
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 24);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelRimGeo = new THREE.TorusGeometry(0.36, 0.035, 8, 24);
  wheelRimGeo.rotateY(Math.PI / 2);

  const frontWheel = new THREE.Mesh(wheelGeo, tireMat);
  frontWheel.position.set(0, 0.46, 1.15);
  const frontRim = new THREE.Mesh(wheelRimGeo, neonMat);
  frontRim.position.set(0.18, 0.46, 1.15);
  const frontRim2 = frontRim.clone();
  frontRim2.position.x = -0.18;

  const rearWheel = new THREE.Mesh(wheelGeo, tireMat);
  rearWheel.position.set(0, 0.46, -1.15);
  const rearRim = new THREE.Mesh(wheelRimGeo, neonMat);
  rearRim.position.set(0.18, 0.46, -1.15);
  const rearRim2 = rearRim.clone();
  rearRim2.position.x = -0.18;

  bike.add(frontWheel, frontRim, frontRim2, rearWheel, rearRim, rearRim2);

  // Headlight + Taillight
  const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.08), neonMat);
  headlight.position.set(0, 0.88, 1.36);
  const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.08), tailMat);
  taillight.position.set(0, 0.85, -1.36);
  bike.add(headlight, taillight);

  // Subtle underglow
  const underglow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 2.8),
    new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  underglow.rotation.x = -Math.PI / 2;
  underglow.position.y = 0.04;
  bike.add(underglow);

  return bike;
}

function buildTrafficCar(colorHex) {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.8, roughness: 0.25 });
  const accentMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 1.5 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 4.2), bodyMat);
  hull.position.y = 0.52;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.5, 2.0), bodyMat);
  cabin.position.set(0, 1.05, -0.1);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.08), accentMat);
  head.position.set(0, 0.55, 2.11);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.08), tailMat);
  tail.position.set(0, 0.55, -2.11);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 3.8), accentMat);
  strip.position.y = 0.36;

  car.add(hull, cabin, head, tail, strip);
  return car;
}

function buildCyberPedestrian(accentHex) {
  const ped = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const glowMat = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 1.4 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.75, 4, 8), coatMat);
  body.position.y = 0.95;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), coatMat);
  head.position.y = 1.68;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.06), glowMat);
  visor.position.set(0, 1.7, 0.14);
  ped.add(body, head, visor);
  return ped;
}

export default function ShadowCityCanvas({
  certificates,
  activeFloorCategory,
  paused,
  teleportRequest,
  onTeleportHandled,
  onTelemetry,
  onOpenDistrict,
  onOpenCert,
  mobileInputRef,
}) {
  const mountRef = useRef(null);
  const certGroupRef = useRef(null);
  const certFramesMetaRef = useRef([]);
  const textureLoaderRef = useRef(new THREE.TextureLoader());
  const pausedRef = useRef(paused);
  const onOpenDistrictRef = useRef(onOpenDistrict);
  const onOpenCertRef = useRef(onOpenCert);
  const onTelemetryRef = useRef(onTelemetry);

  pausedRef.current = paused;
  onOpenDistrictRef.current = onOpenDistrict;
  onOpenCertRef.current = onOpenCert;
  onTelemetryRef.current = onTelemetry;

  const playerStateRef = useRef({
    pos: new THREE.Vector3(0, 0, 10),
    velY: 0,
    yaw: 0,
    camYaw: 0,
    camPitch: 0.3,
    camDist: 9.8,
    onGround: true,
    walkPhase: 0,
    inVehicle: false,
    speed: 0,
  });

  const bikeStateRef = useRef({
    pos: new THREE.Vector3(5.8, 0, 12.5),
    yaw: -0.35,
    speed: 0,
    lean: 0,
  });

  // Handle teleport requests from HUD / Minimap
  useEffect(() => {
    if (!teleportRequest) return;
    const d = DISTRICTS.find((item) => item.id === teleportRequest.districtId);
    if (d) {
      const p = playerStateRef.current;
      p.inVehicle = false;
      p.pos.set(d.portal[0], 0, d.portal[2] + (d.portal[2] < 0 ? 4.5 : -4.5));
      p.velY = 0;
      p.onGround = true;
      const dx = d.position[0] - p.pos.x;
      const dz = d.position[2] - p.pos.z;
      p.yaw = Math.atan2(dx, dz);
      p.camYaw = p.yaw + Math.PI;
    }
    onTeleportHandled?.();
  }, [teleportRequest, onTeleportHandled]);

  // Rebuild physical 3D holographic certificate frames in Certification Hall Courtyard whenever floor changes
  useEffect(() => {
    const certGroup = certGroupRef.current;
    if (!certGroup) return;

    while (certGroup.children.length > 0) {
      const child = certGroup.children.pop();
      certGroup.remove(child);
    }
    certFramesMetaRef.current = [];

    const floorCerts = certificates.filter((c) => c.category === activeFloorCategory);
    const loader = textureLoaderRef.current;

    if (floorCerts.length === 0) {
      const emptyTex = createCertLabelTexture(
        activeFloorCategory,
        'No uploaded certs on this floor yet — reassign or upload'
      );
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 1.5),
        new THREE.MeshBasicMaterial({ map: emptyTex, transparent: true, side: THREE.DoubleSide })
      );
      plane.position.set(0, 2.8, -42);
      certGroup.add(plane);
      return;
    }

    const perRow = Math.min(6, Math.max(3, Math.ceil(floorCerts.length / 2)));
    const spacingX = 4.6;
    floorCerts.forEach((cert, idx) => {
      const row = Math.floor(idx / perRow);
      const col = idx % perRow;
      const rowCount = row === 0 ? Math.min(perRow, floorCerts.length) : floorCerts.length - perRow;
      const offsetX = (col - (rowCount - 1) / 2) * spacingX;
      const posX = offsetX;
      const posZ = -41 - row * 6.5;

      const frameGroup = new THREE.Group();
      frameGroup.position.set(posX, 0, posZ);

      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.88, 0.55, 8),
        new THREE.MeshStandardMaterial({ color: 0x0b1628, metalness: 0.75, roughness: 0.25 })
      );
      ped.position.y = 0.275;
      frameGroup.add(ped);

      const pedRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.76, 0.04, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0x00f5d4 })
      );
      pedRing.rotation.x = Math.PI / 2;
      pedRing.position.y = 0.56;
      frameGroup.add(pedRing);

      const borderMesh = new THREE.Mesh(
        new THREE.BoxGeometry(3.35, 2.35, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0x041e2b,
          emissive: 0x00f5d4,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.85,
        })
      );
      borderMesh.position.y = 2.15;
      frameGroup.add(borderMesh);

      const tex = loader.load(cert.thumbnailUrl);
      tex.colorSpace = THREE.SRGBColorSpace;
      const cardMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.1, 2.1),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
      cardMesh.position.set(0, 2.15, 0.05);
      frameGroup.add(cardMesh);

      const cardBack = cardMesh.clone();
      cardBack.position.z = -0.05;
      cardBack.rotation.y = Math.PI;
      frameGroup.add(cardBack);

      const labelTex = createCertLabelTexture(cert.title, cert.issuer);
      const labelMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.1, 0.76),
        new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, side: THREE.DoubleSide })
      );
      labelMesh.position.set(0, 0.92, 0.14);
      frameGroup.add(labelMesh);

      certGroup.add(frameGroup);
      certFramesMetaRef.current.push({
        cert,
        group: frameGroup,
        borderMesh,
        x: posX,
        z: posZ,
      });
    });
  }, [certificates, activeFloorCategory]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04070e);
    scene.fog = new THREE.FogExp2(0x060b18, 0.0068);

    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      420
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Sky Dome + Distant Starfield
    scene.add(createSkyDome());
    const starPos = [];
    for (let i = 0; i < 1100; i++) {
      starPos.push((Math.random() - 0.5) * 420, 34 + Math.random() * 140, (Math.random() - 0.5) * 420);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    scene.add(
      new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.75, transparent: true, opacity: 0.75 })
      )
    );

    // Atmospheric Cyber-Rain / Neon Dust Particles
    const rainCount = 700;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 180;
      rainPositions[i * 3 + 1] = Math.random() * 48;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 180;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.22, transparent: true, opacity: 0.48 })
    );
    scene.add(rainPoints);

    // Cinematic Lighting
    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x0b1020, 1.05);
    scene.add(hemi);

    const moonLight = new THREE.DirectionalLight(0xdbeafe, 1.5);
    moonLight.position.set(42, 78, 36);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(2048, 2048);
    moonLight.shadow.camera.left = -95;
    moonLight.shadow.camera.right = 95;
    moonLight.shadow.camera.top = 95;
    moonLight.shadow.camera.bottom = -95;
    scene.add(moonLight);

    const plazaGlow = new THREE.PointLight(0x00f5d4, 3.0, 58);
    plazaGlow.position.set(0, 12, 0);
    scene.add(plazaGlow);

    const hallGlow = new THREE.PointLight(0x00f5d4, 3.5, 65);
    hallGlow.position.set(0, 18, -50);
    scene.add(hallGlow);

    // Ground Sidewalk Deck
    const sidewalkTex = createSidewalkTexture();
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      new THREE.MeshStandardMaterial({
        map: sidewalkTex,
        metalness: 0.35,
        roughness: 0.65,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // GTA Asphalt Street Grid (N-S & E-W Boulevards + Outer Ring Streets)
    const roadTexV = createAsphaltRoadTexture(true);
    const roadTexH = createAsphaltRoadTexture(false);
    const roadMatV = new THREE.MeshStandardMaterial({ map: roadTexV, roughness: 0.25, metalness: 0.55 });
    const roadMatH = new THREE.MeshStandardMaterial({ map: roadTexH, roughness: 0.25, metalness: 0.55 });

    const addRoad = (x, z, w, l, horizontal = false) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), horizontal ? roadMatH : roadMatV);
      m.rotation.x = -Math.PI / 2;
      if (horizontal) m.rotation.z = Math.PI / 2;
      m.position.set(x, 0.025, z);
      m.receiveShadow = true;
      scene.add(m);
    };

    // Main avenues & ring loop
    addRoad(0, 0, 12, 166, false);       // Central North-South Grand Ave
    addRoad(-32, 0, 10, 148, false);     // West Avenue
    addRoad(32, 0, 10, 148, false);      // East Avenue
    addRoad(0, -18, 12, 152, true);      // North Cross Boulevard
    addRoad(0, 26, 12, 152, true);       // South Cross Boulevard
    addRoad(0, -68, 10, 150, true);      // Outer North Ring
    addRoad(0, 68, 10, 150, true);       // Outer South Ring

    // Streetlamps & Neon Plaza Trees
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
    const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    const lampPoolMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.14, side: THREE.DoubleSide });

    const lampCoords = [
      [-7.5, -28], [7.5, -28], [-7.5, -4], [7.5, -4], [-7.5, 16], [7.5, 16], [-7.5, 42], [7.5, 42],
      [-24, -10], [24, -10], [-24, 34], [24, 34], [-44, -10], [44, -10],
    ];
    lampCoords.forEach(([lx, lz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.2, 8), poleMat);
      pole.position.set(lx, 3.1, lz);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.12), poleMat);
      arm.position.set(lx + (lx < 0 ? 0.6 : -0.6), 6.1, lz);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.22), lampBulbMat);
      bulb.position.set(lx + (lx < 0 ? 1.0 : -1.0), 6.02, lz);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), lampPoolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(lx + (lx < 0 ? 1.2 : -1.2), 0.035, lz);
      scene.add(pole, arm, bulb, pool);
    });

    // Quantum Plaza Roundabout Monument
    const plazaRing = new THREE.Mesh(
      new THREE.RingGeometry(9.2, 10.2, 64),
      new THREE.MeshBasicMaterial({ color: 0x00f5d4, side: THREE.DoubleSide })
    );
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.y = 0.045;
    scene.add(plazaRing);

    const centralTitleTex = createBuildingSignTexture('SHADOW PROTOCOL', 'CYBER WARRIOR METROPOLIS', '#00f5d4');
    const centralArch = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 3.4),
      new THREE.MeshBasicMaterial({ map: centralTitleTex, transparent: true, side: THREE.DoubleSide })
    );
    centralArch.position.set(0, 10.5, -24);
    scene.add(centralArch);

    // Colliders & Portals
    const colliders = [];
    const portals = [];

    DISTRICTS.forEach((d, dIdx) => {
      const [bx, , bz] = d.position;
      const [w, h, depth] = d.size;
      const accentColor = new THREE.Color(d.color);

      // Raised urban plaza podium + curb glow
      const podium = new THREE.Mesh(
        new THREE.BoxGeometry(w + 3.0, 0.9, depth + 3.0),
        new THREE.MeshStandardMaterial({ color: 0x0a1324, metalness: 0.7, roughness: 0.3 })
      );
      podium.position.set(bx, 0.45, bz);
      scene.add(podium);

      // Glass Lobby Base
      const lobby = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.8, 3.4, depth + 0.8),
        new THREE.MeshStandardMaterial({
          color: 0x0f253e,
          emissive: accentColor,
          emissiveIntensity: 0.25,
          metalness: 0.9,
          roughness: 0.15,
        })
      );
      lobby.position.set(bx, 2.6, bz);
      scene.add(lobby);

      // Main Architectural Tower
      const facadeTex = createWindowFacadeTexture(d.color);
      const bMat = new THREE.MeshStandardMaterial({
        map: facadeTex,
        color: 0x1e2d4d,
        emissive: accentColor,
        emissiveIntensity: 0.16,
        metalness: 0.75,
        roughness: 0.22,
      });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), bMat);
      tower.position.set(bx, h / 2 + 1.0, bz);
      tower.castShadow = true;
      tower.receiveShadow = true;
      scene.add(tower);

      // Architectural Crown / Step-back Upper Tier
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.68, 4.5, depth * 0.68),
        bMat
      );
      crown.position.set(bx, h + 3.2, bz);
      scene.add(crown);

      // Neon wireframe outline
      const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.22, h + 0.22, depth + 0.22));
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0.9 })
      );
      line.position.copy(tower.position);
      scene.add(line);

      // Vertical Neon Side Banner
      const vBannerTex = createVerticalHoloBannerTexture(d.shortName, d.color);
      const vBanner = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, Math.min(h * 0.65, 14)),
        new THREE.MeshBasicMaterial({ map: vBannerTex, transparent: true, side: THREE.DoubleSide })
      );
      vBanner.position.set(bx + (bx >= 0 ? -w / 2 - 0.3 : w / 2 + 0.3), h * 0.55, bz);
      vBanner.rotation.y = bx >= 0 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(vBanner);

      // Rooftop Beacon Spire
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.55, 9, 8),
        new THREE.MeshBasicMaterial({ color: accentColor })
      );
      spire.position.set(bx, h + 9.5, bz);
      scene.add(spire);

      // Floating District Billboard Sign facing plaza
      const signTex = createBuildingSignTexture(d.name, d.subtitle, d.color);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(w + 2, 19), 4.4),
        new THREE.MeshBasicMaterial({ map: signTex, transparent: true, side: THREE.DoubleSide })
      );
      sign.position.set(bx, Math.min(h * 0.52 + 4.5, 16), bz + (bz < 0 ? depth / 2 + 1.0 : -depth / 2 - 1.0));
      sign.lookAt(0, sign.position.y, 0);
      scene.add(sign);

      // GTA-Style Tall Light-Pillar Entrance Portal
      const [px, , pz] = d.portal;
      const portalGroup = new THREE.Group();
      portalGroup.position.set(px, 0, pz);

      const baseDisk = new THREE.Mesh(
        new THREE.CylinderGeometry(2.3, 2.5, 0.16, 32),
        new THREE.MeshStandardMaterial({ color: 0x04111f, emissive: accentColor, emissiveIntensity: 0.75 })
      );
      baseDisk.position.y = 0.08;
      portalGroup.add(baseDisk);

      const beaconBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.3, 1.8, 18, 24, 1, true),
        new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
      );
      beaconBeam.position.y = 9;
      portalGroup.add(beaconBeam);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.11, 12, 36),
        new THREE.MeshBasicMaterial({ color: accentColor })
      );
      ring.position.y = 2.35;
      ring.lookAt(0, 2.35, 0);
      portalGroup.add(ring);

      scene.add(portalGroup);
      portals.push({ district: d, ring, x: px, z: pz, idx: dIdx });

      colliders.push({
        minX: bx - w / 2 - 1.1,
        maxX: bx + w / 2 + 1.1,
        minZ: bz - depth / 2 - 1.1,
        maxZ: bz + depth / 2 + 1.1,
      });
    });

    // Distant Perimeter Megastructures + Skyline Ring
    PERIMETER_TOWERS.forEach((t) => {
      const [w, h, depth] = t.size;
      const tex = createWindowFacadeTexture('#38bdf8');
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, depth),
        new THREE.MeshStandardMaterial({ map: tex, color: t.color, metalness: 0.75, roughness: 0.3 })
      );
      mesh.position.set(t.pos[0], h / 2, t.pos[2]);
      scene.add(mesh);
      colliders.push({
        minX: t.pos[0] - w / 2 - 1.0,
        maxX: t.pos[0] + w / 2 + 1.0,
        minZ: t.pos[2] - depth / 2 - 1.0,
        maxZ: t.pos[2] + depth / 2 + 1.0,
      });
    });

    // Distant non-colliding mega-skyscrapers outside city border for real GTA skyline depth
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 2;
      const rad = 128 + (i % 3) * 18;
      const mh = 45 + (i % 5) * 16;
      const mw = 14 + (i % 3) * 6;
      const col = i % 3 === 0 ? '#00f5d4' : i % 3 === 1 ? '#a855f7' : '#38bdf8';
      const skyTower = new THREE.Mesh(
        new THREE.BoxGeometry(mw, mh, mw),
        new THREE.MeshStandardMaterial({
          map: createWindowFacadeTexture(col),
          color: 0x0b1224,
          emissive: new THREE.Color(col),
          emissiveIntensity: 0.14,
        })
      );
      skyTower.position.set(Math.cos(angle) * rad, mh / 2, Math.sin(angle) * rad);
      scene.add(skyTower);
    }

    // Autonomous Moving Cyber-Traffic Cars along N-S and E-W avenues
    const trafficCars = [
      { mesh: buildTrafficCar(0x00f5d4), axis: 'z', laneX: 2.8, pos: -50, dir: 1, speed: 14, min: -74, max: 72 },
      { mesh: buildTrafficCar(0xa855f7), axis: 'z', laneX: -2.8, pos: 48, dir: -1, speed: 16, min: -74, max: 72 },
      { mesh: buildTrafficCar(0x38bdf8), axis: 'z', laneX: 34.4, pos: -20, dir: 1, speed: 13, min: -68, max: 68 },
      { mesh: buildTrafficCar(0xf59e0b), axis: 'z', laneX: -34.4, pos: 30, dir: -1, speed: 15, min: -68, max: 68 },
      { mesh: buildTrafficCar(0x00f5d4), axis: 'x', laneZ: -20.6, pos: -55, dir: 1, speed: 14, min: -74, max: 74 },
      { mesh: buildTrafficCar(0xec4899), axis: 'x', laneZ: -15.4, pos: 42, dir: -1, speed: 15, min: -74, max: 74 },
      { mesh: buildTrafficCar(0x38bdf8), axis: 'x', laneZ: 28.6, pos: -32, dir: 1, speed: 13, min: -74, max: 74 },
      { mesh: buildTrafficCar(0x22d3ee), axis: 'x', laneZ: 23.4, pos: 54, dir: -1, speed: 16, min: -74, max: 74 },
    ];
    trafficCars.forEach((tc) => scene.add(tc.mesh));

    // Ambient Walking Sidewalk Citizens
    const pedestrians = [];
    const pedColors = [0x00f5d4, 0x38bdf8, 0xa855f7, 0xf59e0b, 0xec4899, 0x10b981];
    for (let i = 0; i < 10; i++) {
      const pMesh = buildCyberPedestrian(pedColors[i % pedColors.length]);
      scene.add(pMesh);
      const side = i % 2 === 0 ? 1 : -1;
      pedestrians.push({
        mesh: pMesh,
        x: side * (9 + (i % 3) * 4),
        z: -28 + i * 7,
        axis: i % 2 === 0 ? 'z' : 'x',
        dir: i % 2 === 0 ? 1 : -1,
        speed: 2.2 + (i % 3) * 0.4,
        min: -34,
        max: 38,
      });
    }

    // Overhead Flying Drones
    const drones = [];
    for (let i = 0; i < 12; i++) {
      const drone = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.6, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00f5d4 : 0xa855f7 })
      );
      scene.add(drone);
      drones.push({
        mesh: drone,
        radius: 20 + (i % 4) * 16,
        speed: 0.25 + (i % 3) * 0.1,
        phase: i * 0.8,
        height: 15 + (i % 3) * 6,
      });
    }

    // Physical Holographic Certificate Frames Group
    const certGroup = new THREE.Group();
    scene.add(certGroup);
    certGroupRef.current = certGroup;

    // Cyber Warrior + Driveable Shadow Interceptor Bike
    const warrior = buildRealisticCyberWarrior();
    scene.add(warrior.group);

    const bikeMesh = buildShadowInterceptor();
    scene.add(bikeMesh);

    // Input Handling
    const keys = {};
    let isDragging = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const toggleVehicle = () => {
      const p = playerStateRef.current;
      const b = bikeStateRef.current;
      if (p.inVehicle) {
        p.inVehicle = false;
        p.pos.set(b.pos.x - Math.cos(b.yaw) * 1.8, 0, b.pos.z + Math.sin(b.yaw) * 1.8);
        p.velY = 0;
        p.onGround = true;
      } else {
        const distToBike = Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z);
        if (distToBike < 4.5) {
          p.inVehicle = true;
          p.pos.copy(b.pos);
          p.yaw = b.yaw;
        }
      }
    };

    const getNearestInteractable = () => {
      const p = playerStateRef.current.pos;
      let best = null;
      let bestDist = Infinity;

      for (const cf of certFramesMetaRef.current) {
        const dist = Math.hypot(p.x - cf.x, p.z - cf.z);
        if (dist < 3.4 && dist < bestDist) {
          bestDist = dist;
          best = { type: 'cert', cert: cf.cert, dist };
        }
      }
      if (best) return best;

      for (const pt of portals) {
        const dist = Math.hypot(p.x - pt.x, p.z - pt.z);
        if (dist < 4.8 && dist < bestDist) {
          bestDist = dist;
          best = { type: 'district', district: pt.district, dist };
        }
      }
      if (best) return best;

      if (!playerStateRef.current.inVehicle) {
        const b = bikeStateRef.current;
        const distToBike = Math.hypot(p.x - b.pos.x, p.z - b.pos.z);
        if (distToBike < 4.2) {
          return { type: 'bike', dist: distToBike };
        }
      }
      return null;
    };

    const triggerNearestInteraction = () => {
      const target = getNearestInteractable();
      if (!target) return;
      if (target.type === 'bike') {
        toggleVehicle();
        return;
      }
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      if (target.type === 'cert') {
        onOpenCertRef.current?.(target.cert);
      } else if (target.type === 'district') {
        onOpenDistrictRef.current?.(target.district);
      }
    };

    const handleKeyDown = (e) => {
      const code = e.code;
      keys[code] = true;
      if (pausedRef.current) return;

      if (code === 'KeyE') {
        triggerNearestInteraction();
      }
      if (code === 'KeyF') {
        toggleVehicle();
      }
      if (code === 'Space' && !playerStateRef.current.inVehicle && playerStateRef.current.onGround) {
        playerStateRef.current.velY = 9.4;
        playerStateRef.current.onGround = false;
      }
    };

    const handleKeyUp = (e) => {
      keys[e.code] = false;
    };

    const handleMouseDown = (e) => {
      if (pausedRef.current) return;
      isDragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    };

    const handleMouseUp = () => {
      isDragging = false;
    };

    const handleMouseMove = (e) => {
      if (pausedRef.current) return;
      const p = playerStateRef.current;
      if (document.pointerLockElement === renderer.domElement) {
        p.camYaw -= e.movementX * 0.0032;
        p.camPitch = THREE.MathUtils.clamp(p.camPitch + e.movementY * 0.0025, 0.06, 1.05);
      } else if (isDragging) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        p.camYaw -= dx * 0.0055;
        p.camPitch = THREE.MathUtils.clamp(p.camPitch + dy * 0.004, 0.06, 1.05);
      }
    };

    const handleDoubleClick = () => {
      if (!pausedRef.current && renderer.domElement.requestPointerLock) {
        renderer.domElement.requestPointerLock();
      }
    };

    const handleWheel = (e) => {
      if (pausedRef.current) return;
      playerStateRef.current.camDist = THREE.MathUtils.clamp(
        playerStateRef.current.camDist + e.deltaY * 0.008,
        5.5,
        22
      );
    };

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    renderer.domElement.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);
    renderer.domElement.addEventListener('dblclick', handleDoubleClick);
    renderer.domElement.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('resize', handleResize);

    const collides = (nx, nz) => {
      if (nx < CITY_BOUNDS.minX || nx > CITY_BOUNDS.maxX || nz < CITY_BOUNDS.minZ || nz > CITY_BOUNDS.maxZ) {
        return true;
      }
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (nx > c.minX && nx < c.maxX && nz > c.minZ && nz < c.maxZ) {
          return true;
        }
      }
      return false;
    };

    const clock = new THREE.Clock();
    let animId = 0;
    let lastTelemetryTime = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const p = playerStateRef.current;
      const b = bikeStateRef.current;
      const mobile = mobileInputRef.current;

      if (!pausedRef.current && mobile) {
        if (mobile.jumpRequested) {
          mobile.jumpRequested = false;
          if (!p.inVehicle && p.onGround) {
            p.velY = 9.4;
            p.onGround = false;
          }
        }
        if (mobile.interactRequested) {
          mobile.interactRequested = false;
          triggerNearestInteraction();
        }
        if (mobile.vehicleToggleRequested) {
          mobile.vehicleToggleRequested = false;
          toggleVehicle();
        }
      }

      if (!pausedRef.current) {
        let moveForward = 0;
        let moveRight = 0;
        if (keys['KeyW'] || keys['ArrowUp']) moveForward += 1;
        if (keys['KeyS'] || keys['ArrowDown']) moveForward -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) moveRight += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) moveRight -= 1;
        if (mobile) {
          moveRight += mobile.joyX;
          moveForward -= mobile.joyY;
        }
        const isSprinting = Boolean(keys['ShiftLeft'] || keys['ShiftRight'] || mobile?.sprint);

        if (p.inVehicle) {
          // GTA Cyber-Bike Arcade Physics
          const maxSpeed = isSprinting ? 38 : 25;
          if (moveForward > 0.08) {
            b.speed = Math.min(maxSpeed, b.speed + 26 * dt);
          } else if (moveForward < -0.08) {
            b.speed = Math.max(-10, b.speed - 28 * dt);
          } else {
            b.speed *= Math.pow(0.18, dt);
            if (Math.abs(b.speed) < 0.15) b.speed = 0;
          }

          const steerFactor = Math.min(1, Math.abs(b.speed) / 6);
          const steerDir = b.speed >= 0 ? 1 : -1;
          if (Math.abs(moveRight) > 0.08) {
            b.yaw -= moveRight * 2.15 * steerFactor * steerDir * dt;
            b.lean = THREE.MathUtils.lerp(b.lean, -moveRight * 0.28 * steerFactor, 8 * dt);
          } else {
            b.lean = THREE.MathUtils.lerp(b.lean, 0, 8 * dt);
          }

          const stepX = Math.sin(b.yaw) * b.speed * dt;
          const stepZ = Math.cos(b.yaw) * b.speed * dt;
          if (!collides(b.pos.x + stepX, b.pos.z)) b.pos.x += stepX;
          else b.speed *= 0.25;
          if (!collides(b.pos.x, b.pos.z + stepZ)) b.pos.z += stepZ;
          else b.speed *= 0.25;

          p.pos.copy(b.pos);
          p.yaw = b.yaw;
          p.speed = Math.abs(b.speed);

          // Camera gently chases bike heading when moving
          let yawDiff = b.yaw + Math.PI - p.camYaw;
          while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
          while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          if (Math.abs(b.speed) > 2) {
            p.camYaw += yawDiff * Math.min(1, dt * 2.2);
          }
        } else {
          // On-foot Third-Person Cyber Warrior Movement
          const speed = isSprinting ? 19.5 : 11.5;
          const mag = Math.hypot(moveForward, moveRight);
          if (mag > 0.05) {
            const nf = moveForward / Math.max(1, mag);
            const nr = moveRight / Math.max(1, mag);
            const sinY = Math.sin(p.camYaw);
            const cosY = Math.cos(p.camYaw);
            const dirX = -sinY * nf + cosY * nr;
            const dirZ = -cosY * nf - sinY * nr;

            const stepX = dirX * speed * dt;
            const stepZ = dirZ * speed * dt;
            if (!collides(p.pos.x + stepX, p.pos.z)) p.pos.x += stepX;
            if (!collides(p.pos.x, p.pos.z + stepZ)) p.pos.z += stepZ;

            const targetYaw = Math.atan2(dirX, dirZ);
            let diff = targetYaw - p.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            p.yaw += diff * Math.min(1, dt * 12);
            p.speed = speed;

            p.walkPhase += dt * (isSprinting ? 16 : 10);
            warrior.legL.rotation.x = Math.sin(p.walkPhase) * 0.68;
            warrior.legR.rotation.x = -Math.sin(p.walkPhase) * 0.68;
            warrior.armL.rotation.x = -Math.sin(p.walkPhase) * 0.56;
            warrior.armR.rotation.x = Math.sin(p.walkPhase) * 0.56;
            warrior.cape.rotation.x = 0.22 + (isSprinting ? 0.35 : 0.14) + Math.sin(elapsed * 8) * 0.08;
          } else {
            p.speed = 0;
            warrior.legL.rotation.x *= 0.82;
            warrior.legR.rotation.x *= 0.82;
            warrior.armL.rotation.x *= 0.82;
            warrior.armR.rotation.x *= 0.82;
            warrior.cape.rotation.x = 0.12 + Math.sin(elapsed * 2.4) * 0.03;
          }

          if (!p.onGround || p.pos.y > 0) {
            p.velY -= 24 * dt;
            p.pos.y += p.velY * dt;
            if (p.pos.y <= 0) {
              p.pos.y = 0;
              p.velY = 0;
              p.onGround = true;
            }
          }
        }
      }

      // Sync Warrior + Bike meshes
      bikeMesh.position.set(b.pos.x, 0, b.pos.z);
      bikeMesh.rotation.set(0, b.yaw, b.lean);

      if (p.inVehicle) {
        warrior.group.position.set(b.pos.x, 0, b.pos.z);
        warrior.body.position.y = 0.36;
        warrior.body.rotation.set(0.22, b.yaw, b.lean);
        warrior.legL.rotation.x = -0.55;
        warrior.legR.rotation.x = -0.55;
        warrior.armL.rotation.x = -0.75;
        warrior.armR.rotation.x = -0.75;
        warrior.shadowMesh.visible = false;
      } else {
        warrior.group.position.set(p.pos.x, 0, p.pos.z);
        warrior.body.position.y = p.pos.y;
        warrior.body.rotation.set(0, p.yaw, 0);
        warrior.shadowMesh.visible = true;
        warrior.shadowMesh.scale.setScalar(Math.max(0.45, 1 - p.pos.y * 0.15));
      }
      warrior.core.rotation.z = elapsed * 2.4;

      // Animate Traffic Cars
      trafficCars.forEach((tc) => {
        tc.pos += tc.dir * tc.speed * dt;
        if (tc.pos > tc.max) tc.pos = tc.min;
        if (tc.pos < tc.min) tc.pos = tc.max;
        if (tc.axis === 'z') {
          tc.mesh.position.set(tc.laneX, 0, tc.pos);
          tc.mesh.rotation.y = tc.dir > 0 ? 0 : Math.PI;
        } else {
          tc.mesh.position.set(tc.pos, 0, tc.laneZ);
          tc.mesh.rotation.y = tc.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        }
      });

      // Animate Sidewalk Pedestrians
      pedestrians.forEach((pd) => {
        if (pd.axis === 'z') {
          pd.z += pd.dir * pd.speed * dt;
          if (pd.z > pd.max || pd.z < pd.min) pd.dir *= -1;
          pd.mesh.rotation.y = pd.dir > 0 ? 0 : Math.PI;
        } else {
          pd.x += pd.dir * pd.speed * dt;
          if (pd.x > pd.max || pd.x < pd.min) pd.dir *= -1;
          pd.mesh.rotation.y = pd.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        }
        pd.mesh.position.set(pd.x, Math.abs(Math.sin(elapsed * 6 + pd.x)) * 0.06, pd.z);
      });

      // Animate Cyber-Rain Particles
      const rArr = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        rArr[i * 3 + 1] -= 22 * dt;
        if (rArr[i * 3 + 1] < 0) rArr[i * 3 + 1] = 48;
      }
      rainGeo.attributes.position.needsUpdate = true;

      // Animate Portals, Drones & Floating Certificate Frames
      portals.forEach((pt, idx) => {
        pt.ring.rotation.z = elapsed * 0.9 + idx;
      });
      drones.forEach((dr) => {
        const a = elapsed * dr.speed + dr.phase;
        dr.mesh.position.set(
          Math.cos(a) * dr.radius,
          dr.height + Math.sin(elapsed * 2 + dr.phase) * 1.4,
          Math.sin(a) * dr.radius
        );
        dr.mesh.rotation.y = elapsed * 1.5;
      });
      certFramesMetaRef.current.forEach((cf, idx) => {
        cf.group.position.y = Math.sin(elapsed * 1.8 + idx * 0.7) * 0.14;
      });

      // Dynamic FOV warp when boosting on Shadow Interceptor
      const targetFov = p.inVehicle ? 60 + Math.min(16, p.speed * 0.42) : 58;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 6 * dt);
        camera.updateProjectionMatrix();
      }

      // Third-person orbit camera
      const targetLook = new THREE.Vector3(p.pos.x, p.pos.y + (p.inVehicle ? 1.8 : 2.05), p.pos.z);
      const camD = p.inVehicle ? p.camDist + 1.8 : p.camDist;
      const horizDist = Math.cos(p.camPitch) * camD;
      const vertOffset = Math.sin(p.camPitch) * camD;
      camera.position.set(
        targetLook.x + Math.sin(p.camYaw) * horizDist,
        Math.max(1.2, targetLook.y + vertOffset),
        targetLook.z + Math.cos(p.camYaw) * horizDist
      );
      camera.lookAt(targetLook);

      renderer.render(scene, camera);

      // Throttled telemetry to React HUD
      if (elapsed - lastTelemetryTime > 0.08) {
        lastTelemetryTime = elapsed;
        const nearby = getNearestInteractable();
        let currentZone = 'Quantum Plaza';
        for (const d of DISTRICTS) {
          if (Math.hypot(p.pos.x - d.position[0], p.pos.z - d.position[2]) < 26) {
            currentZone = d.name;
            break;
          }
        }
        onTelemetryRef.current?.({
          x: p.pos.x,
          z: p.pos.z,
          yaw: p.yaw,
          inVehicle: p.inVehicle,
          speedKmh: Math.round(p.speed * 3.6),
          nearbyBike: !p.inVehicle && Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z) < 4.5,
          currentZone,
          nearby,
          traffic: trafficCars.map((tc) => ({ x: tc.mesh.position.x, z: tc.mesh.position.z })),
        });
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      renderer.domElement.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      renderer.domElement.removeEventListener('dblclick', handleDoubleClick);
      renderer.domElement.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', handleResize);
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [mobileInputRef]);

  return <div ref={mountRef} className="sp-canvas-wrap" title="Click & drag (or double-click for Pointer Lock) to orbit camera" />;
}
