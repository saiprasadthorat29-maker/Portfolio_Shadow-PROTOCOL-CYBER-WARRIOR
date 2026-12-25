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
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#091120';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 16; y < 500; y += 26) {
    for (let x = 14; x < 242; x += 28) {
      const lit = Math.sin(x * 13.7 + y * 7.3) > -0.15;
      if (lit) {
        ctx.fillStyle = accentHex;
        ctx.globalAlpha = 0.25 + ((x + y) % 5) * 0.12;
      } else {
        ctx.fillStyle = '#0f1c33';
        ctx.globalAlpha = 0.85;
      }
      ctx.fillRect(x, y, 16, 14);
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGroundGridTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#050914';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(0, 245, 212, 0.16)';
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

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 32; i < 512; i += 64) {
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
  tex.repeat.set(36, 36);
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

function buildCyberWarrior() {
  const group = new THREE.Group();

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.72,
    roughness: 0.28,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.55,
    roughness: 0.35,
  });
  const glowCyan = new THREE.MeshStandardMaterial({
    color: 0x00f5d4,
    emissive: 0x00f5d4,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
  });

  // Shadow ring on floor
  const shadowMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.48 })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.03;
  group.add(shadowMesh);

  // Body container so jump offsets limbs cleanly
  const body = new THREE.Group();
  group.add(body);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.44), armorMat);
  torso.position.y = 1.48;
  torso.castShadow = true;
  body.add(torso);

  // Chest core reactor
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowCyan);
  core.position.set(0, 1.56, 0.23);
  body.add(core);

  // Spine neon strip
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.06), glowCyan);
  spine.position.set(0, 1.5, -0.23);
  body.add(spine);

  // Shoulder pauldrons
  const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.46), trimMat);
  pauldronL.position.set(-0.5, 1.88, 0);
  const pauldronR = pauldronL.clone();
  pauldronR.position.x = 0.5;
  body.add(pauldronL, pauldronR);

  // Cyber Helmet + Visor
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), armorMat);
  head.position.y = 2.22;
  head.castShadow = true;
  body.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.06), glowCyan);
  visor.position.set(0, 2.24, 0.23);
  body.add(visor);

  // Holo-Cloak
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.15), cloakMat);
  cape.position.set(0, 1.32, -0.32);
  cape.rotation.x = 0.14;
  body.add(cape);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.22, 0.78, 0.24);
  const armL = new THREE.Group();
  armL.position.set(-0.52, 1.82, 0);
  const armLMesh = new THREE.Mesh(armGeo, trimMat);
  armLMesh.position.y = -0.34;
  const wristL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.26), glowCyan);
  wristL.position.y = -0.62;
  armL.add(armLMesh, wristL);

  const armR = new THREE.Group();
  armR.position.set(0.52, 1.82, 0);
  const armRMesh = new THREE.Mesh(armGeo, trimMat);
  armRMesh.position.y = -0.34;
  const wristR = wristL.clone();
  armR.add(armRMesh, wristR);
  body.add(armL, armR);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.26, 0.88, 0.28);
  const legL = new THREE.Group();
  legL.position.set(-0.2, 1.0, 0);
  const legLMesh = new THREE.Mesh(legGeo, armorMat);
  legLMesh.position.y = -0.44;
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.34), glowCyan);
  bootL.position.set(0, -0.85, 0.03);
  legL.add(legLMesh, bootL);

  const legR = new THREE.Group();
  legR.position.set(0.2, 1.0, 0);
  const legRMesh = new THREE.Mesh(legGeo, armorMat);
  legRMesh.position.y = -0.44;
  const bootR = bootL.clone();
  legR.add(legRMesh, bootR);
  body.add(legL, legR);

  return { group, body, armL, armR, legL, legR, cape, core, shadowMesh };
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
    yaw: 0, // facing -Z toward Certification Hall
    camYaw: 0,
    camPitch: 0.34,
    camDist: 10.5,
    onGround: true,
    walkPhase: 0,
  });

  // Handle teleport requests from HUD / Minimap
  useEffect(() => {
    if (!teleportRequest) return;
    const d = DISTRICTS.find((item) => item.id === teleportRequest.districtId);
    if (d) {
      const p = playerStateRef.current;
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

      // Cyber pedestal
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.88, 0.55, 8),
        new THREE.MeshStandardMaterial({ color: 0x0b1628, metalness: 0.7, roughness: 0.3 })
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

      // Holographic backing border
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

      // Real certificate thumbnail texture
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

      // Floating plaque below frame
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
    scene.fog = new THREE.FogExp2(0x04070e, 0.0085);

    const camera = new THREE.PerspectiveCamera(
      58,
      container.clientWidth / container.clientHeight,
      0.1,
      360
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Lighting
    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x090d1a, 0.95);
    scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xe0f2fe, 1.35);
    dirLight.position.set(35, 68, 30);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    scene.add(dirLight);

    const plazaLight = new THREE.PointLight(0x00f5d4, 2.2, 52);
    plazaLight.position.set(0, 12, 0);
    scene.add(plazaLight);

    const hallLight = new THREE.PointLight(0x00f5d4, 2.8, 65);
    hallLight.position.set(0, 18, -50);
    scene.add(hallLight);

    // Starfield
    const starPos = [];
    for (let i = 0; i < 900; i++) {
      starPos.push(
        (Math.random() - 0.5) * 340,
        24 + Math.random() * 110,
        (Math.random() - 0.5) * 340
      );
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.7, transparent: true, opacity: 0.75 })
    );
    scene.add(stars);

    // Ground Cyber Grid
    const groundTex = createGroundGridTexture();
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({
        map: groundTex,
        metalness: 0.45,
        roughness: 0.55,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Central Quantum Plaza & Neon Roads
    const plazaRing = new THREE.Mesh(
      new THREE.RingGeometry(8.5, 9.4, 48),
      new THREE.MeshBasicMaterial({ color: 0x00f5d4, side: THREE.DoubleSide })
    );
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.y = 0.04;
    scene.add(plazaRing);

    const centralTitleTex = createBuildingSignTexture('SHADOW PROTOCOL', 'CYBER WARRIOR METROPOLIS', '#00f5d4');
    const centralArch = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 3.2),
      new THREE.MeshBasicMaterial({ map: centralTitleTex, transparent: true, side: THREE.DoubleSide })
    );
    centralArch.position.set(0, 9.6, -18);
    scene.add(centralArch);

    // Road strips to districts
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x0b1426,
      emissive: 0x0284c7,
      emissiveIntensity: 0.16,
      roughness: 0.4,
    });
    const mainAve = new THREE.Mesh(new THREE.PlaneGeometry(9, 130), roadMat);
    mainAve.rotation.x = -Math.PI / 2;
    mainAve.position.set(0, 0.02, -4);
    scene.add(mainAve);

    const crossAve = new THREE.Mesh(new THREE.PlaneGeometry(120, 8), roadMat);
    crossAve.rotation.x = -Math.PI / 2;
    crossAve.position.set(0, 0.02, 8);
    scene.add(crossAve);

    // Build AABB collision list & District Buildings
    const colliders = [];
    const portals = [];

    DISTRICTS.forEach((d) => {
      const [bx, , bz] = d.position;
      const [w, h, depth] = d.size;
      const accentColor = new THREE.Color(d.color);

      // Podium
      const podium = new THREE.Mesh(
        new THREE.BoxGeometry(w + 2.4, 1.1, depth + 2.4),
        new THREE.MeshStandardMaterial({ color: 0x09111f, metalness: 0.65, roughness: 0.35 })
      );
      podium.position.set(bx, 0.55, bz);
      scene.add(podium);

      // Main Building Tower
      const facadeTex = createWindowFacadeTexture(d.color);
      const bMat = new THREE.MeshStandardMaterial({
        map: facadeTex,
        color: 0x16243d,
        emissive: accentColor,
        emissiveIntensity: 0.12,
        metalness: 0.65,
        roughness: 0.3,
      });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), bMat);
      tower.position.set(bx, h / 2 + 1.1, bz);
      tower.castShadow = true;
      tower.receiveShadow = true;
      scene.add(tower);

      // Neon wireframe outline
      const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.18, h + 0.18, depth + 0.18));
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: accentColor, transparent: true, opacity: 0.85 })
      );
      line.position.copy(tower.position);
      scene.add(line);

      // Rooftop Beacon Spire
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.6, 8, 8),
        new THREE.MeshBasicMaterial({ color: accentColor })
      );
      spire.position.set(bx, h + 5, bz);
      scene.add(spire);

      // Floating District Billboard Sign facing plaza
      const signTex = createBuildingSignTexture(d.name, d.subtitle, d.color);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(w + 2, 19), 4.4),
        new THREE.MeshBasicMaterial({ map: signTex, transparent: true, side: THREE.DoubleSide })
      );
      sign.position.set(bx, Math.min(h * 0.52 + 4, 15), bz + (bz < 0 ? depth / 2 + 0.9 : -depth / 2 - 0.9));
      sign.lookAt(0, sign.position.y, 0);
      scene.add(sign);

      // Interactive Entrance Portal Ring
      const [px, , pz] = d.portal;
      const portalGroup = new THREE.Group();
      portalGroup.position.set(px, 0, pz);

      const baseDisk = new THREE.Mesh(
        new THREE.CylinderGeometry(2.3, 2.5, 0.16, 28),
        new THREE.MeshStandardMaterial({
          color: 0x04111f,
          emissive: accentColor,
          emissiveIntensity: 0.65,
        })
      );
      baseDisk.position.y = 0.08;
      portalGroup.add(baseDisk);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.11, 12, 36),
        new THREE.MeshBasicMaterial({ color: accentColor })
      );
      ring.position.y = 2.35;
      ring.lookAt(0, 2.35, 0);
      portalGroup.add(ring);

      scene.add(portalGroup);
      portals.push({ district: d, ring, x: px, z: pz });

      colliders.push({
        minX: bx - w / 2 - 0.9,
        maxX: bx + w / 2 + 0.9,
        minZ: bz - depth / 2 - 0.9,
        maxZ: bz + depth / 2 + 0.9,
      });
    });

    // Perimeter skyline towers
    PERIMETER_TOWERS.forEach((t) => {
      const [w, h, depth] = t.size;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, depth),
        new THREE.MeshStandardMaterial({ color: t.color, metalness: 0.7, roughness: 0.35 })
      );
      mesh.position.set(t.pos[0], h / 2, t.pos[2]);
      scene.add(mesh);
      colliders.push({
        minX: t.pos[0] - w / 2 - 0.8,
        maxX: t.pos[0] + w / 2 + 0.8,
        minZ: t.pos[2] - depth / 2 - 0.8,
        maxZ: t.pos[2] + depth / 2 + 0.8,
      });
    });

    // Floating cyber drones circling overhead
    const drones = [];
    for (let i = 0; i < 10; i++) {
      const drone = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00f5d4 : 0xa855f7 })
      );
      scene.add(drone);
      drones.push({
        mesh: drone,
        radius: 18 + (i % 4) * 14,
        speed: 0.25 + (i % 3) * 0.12,
        phase: i * 0.9,
        height: 12 + (i % 3) * 5,
      });
    }

    // Group for physical holographic certificate frames in Certification Hall Courtyard
    const certGroup = new THREE.Group();
    scene.add(certGroup);
    certGroupRef.current = certGroup;

    // Cyber Warrior Player
    const warrior = buildCyberWarrior();
    scene.add(warrior.group);

    // Input handling
    const keys = {};
    let isDragging = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const handleKeyDown = (e) => {
      const code = e.code;
      keys[code] = true;
      if (pausedRef.current) return;

      if (code === 'KeyE') {
        triggerNearestInteraction();
      }
      if (code === 'Space' && playerStateRef.current.onGround) {
        playerStateRef.current.velY = 9.2;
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
        p.camPitch = THREE.MathUtils.clamp(p.camPitch + e.movementY * 0.0025, 0.08, 1.08);
      } else if (isDragging) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        p.camYaw -= dx * 0.0055;
        p.camPitch = THREE.MathUtils.clamp(p.camPitch + dy * 0.004, 0.08, 1.08);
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
        6,
        20
      );
    };

    const getNearestInteractable = () => {
      const p = playerStateRef.current.pos;
      let best = null;
      let bestDist = Infinity;

      // Check physical 3D holographic certificate frames first (tight radius 3.4m)
      for (const cf of certFramesMetaRef.current) {
        const dist = Math.hypot(p.x - cf.x, p.z - cf.z);
        if (dist < 3.4 && dist < bestDist) {
          bestDist = dist;
          best = { type: 'cert', cert: cf.cert, dist };
        }
      }
      if (best) return best;

      // Check district portals (radius 4.6m)
      for (const pt of portals) {
        const dist = Math.hypot(p.x - pt.x, p.z - pt.z);
        if (dist < 4.6 && dist < bestDist) {
          bestDist = dist;
          best = { type: 'district', district: pt.district, dist };
        }
      }
      return best;
    };

    const triggerNearestInteraction = () => {
      const target = getNearestInteractable();
      if (!target) return;
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      if (target.type === 'cert') {
        onOpenCertRef.current?.(target.cert);
      } else if (target.type === 'district') {
        onOpenDistrictRef.current?.(target.district);
      }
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
      if (
        nx < CITY_BOUNDS.minX ||
        nx > CITY_BOUNDS.maxX ||
        nz < CITY_BOUNDS.minZ ||
        nz > CITY_BOUNDS.maxZ
      ) {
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

      // Mobile trigger actions
      const mobile = mobileInputRef.current;
      if (!pausedRef.current && mobile) {
        if (mobile.jumpRequested) {
          mobile.jumpRequested = false;
          if (p.onGround) {
            p.velY = 9.2;
            p.onGround = false;
          }
        }
        if (mobile.interactRequested) {
          mobile.interactRequested = false;
          triggerNearestInteraction();
        }
      }

      if (!pausedRef.current) {
        // Movement input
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
        const speed = isSprinting ? 19.5 : 11.5;

        const mag = Math.hypot(moveForward, moveRight);
        if (mag > 0.05) {
          const nf = moveForward / Math.max(1, mag);
          const nr = moveRight / Math.max(1, mag);

          // Camera-relative planar forward & right
          const sinY = Math.sin(p.camYaw);
          const cosY = Math.cos(p.camYaw);
          // Camera sits at (+sinY, +cosY) relative to player, so forward into screen is (-sinY, -cosY)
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

          p.walkPhase += dt * (isSprinting ? 16 : 10);
          warrior.legL.rotation.x = Math.sin(p.walkPhase) * 0.65;
          warrior.legR.rotation.x = -Math.sin(p.walkPhase) * 0.65;
          warrior.armL.rotation.x = -Math.sin(p.walkPhase) * 0.55;
          warrior.armR.rotation.x = Math.sin(p.walkPhase) * 0.55;
          warrior.cape.rotation.x = 0.25 + (isSprinting ? 0.35 : 0.12) + Math.sin(elapsed * 8) * 0.08;
        } else {
          warrior.legL.rotation.x *= 0.82;
          warrior.legR.rotation.x *= 0.82;
          warrior.armL.rotation.x *= 0.82;
          warrior.armR.rotation.x *= 0.82;
          warrior.cape.rotation.x = 0.14 + Math.sin(elapsed * 2.5) * 0.04;
        }

        // Vertical jump physics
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

      // Apply transform to cyber warrior
      warrior.group.position.set(p.pos.x, 0, p.pos.z);
      warrior.body.position.y = p.pos.y;
      warrior.body.rotation.y = p.yaw;
      warrior.shadowMesh.scale.setScalar(Math.max(0.45, 1 - p.pos.y * 0.15));
      warrior.core.rotation.y = elapsed * 2.4;

      // Animate portals, drones, and floating holographic cert frames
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

      // Third-person orbit camera
      const targetLook = new THREE.Vector3(p.pos.x, p.pos.y + 2.1, p.pos.z);
      const horizDist = Math.cos(p.camPitch) * p.camDist;
      const vertOffset = Math.sin(p.camPitch) * p.camDist;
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
        onTelemetryRef.current?.({
          x: p.pos.x,
          z: p.pos.z,
          yaw: p.yaw,
          nearby,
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
