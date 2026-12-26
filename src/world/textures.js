import * as THREE from 'three';

export function createRoadTextures(horizontal = false) {
  const albedo = document.createElement('canvas');
  albedo.width = 512;
  albedo.height = 512;
  const ctx = albedo.getContext('2d');

  // Asphalt base (balanced medium-charcoal so roads stay clearly visible day & night)
  ctx.fillStyle = '#262e3d';
  ctx.fillRect(0, 0, 512, 512);

  // Realistic asphalt aggregate grain & subtle tire wear tracks
  for (let i = 0; i < 4500; i++) {
    const x = (i * 197) % 512;
    const y = (i * 313) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(10,14,22,0.22)';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = 'rgba(15,20,30,0.22)';
  ctx.fillRect(96, 0, 72, 512);
  ctx.fillRect(344, 0, 72, 512);

  // Crisp edge gutter & lane markings
  ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.fillRect(16, 0, 8, 512);
  ctx.fillRect(488, 0, 8, 512);

  // Double yellow center line
  ctx.fillStyle = '#facc15';
  ctx.fillRect(247, 0, 6, 512);
  ctx.fillRect(259, 0, 6, 512);

  // Dashed lane lines
  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(132, y, 6, 36);
    ctx.fillRect(374, y, 6, 36);
  }

  const map = new THREE.CanvasTexture(albedo);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 16);
  if (horizontal) {
    map.center.set(0.5, 0.5);
    map.rotation = Math.PI / 2;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  // Roughness map (glossy damp patches + matte asphalt)
  const rough = document.createElement('canvas');
  rough.width = 256;
  rough.height = 256;
  const rctx = rough.getContext('2d');
  rctx.fillStyle = '#b0b0b0';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) {
    const grad = rctx.createRadialGradient(
      (i * 67) % 256,
      (i * 113) % 256,
      4,
      (i * 67) % 256,
      (i * 113) % 256,
      36
    );
    grad.addColorStop(0, '#383838');
    grad.addColorStop(1, 'rgba(176,176,176,0)');
    rctx.fillStyle = grad;
    rctx.fillRect(0, 0, 256, 256);
  }
  const roughnessMap = new THREE.CanvasTexture(rough);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 16);

  return { map, roughnessMap };
}

export function createSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 512, 512);

  // Crisp concrete paver slabs
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const shade = 74 + ((x * 7 + y * 13) % 14);
      ctx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 20})`;
      ctx.fillRect(x + 2, y + 2, 60, 60);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const facadeTextureCache = new Map();

export function createSkyscraperFacadeTextures(accentHex = '#38bdf8', variant = 'glass', width = 512, height = 1024) {
  const cacheKey = `${accentHex}:${variant}:${width}x${height}`;
  if (facadeTextureCache.has(cacheKey)) {
    return facadeTextureCache.get(cacheKey);
  }

  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');

  const e = document.createElement('canvas');
  e.width = width;
  e.height = height;
  const ectx = e.getContext('2d');

  const sx = width / 512;
  const sy = height / 1024;
  ctx.scale(sx, sy);
  ectx.scale(sx, sy);

  const bg = variant === 'apartment' ? '#333d4f' : variant === 'shop' ? '#283347' : '#1e2b40';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 1024);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 512, 1024);

  // Structural columns
  ctx.fillStyle = '#141d2e';
  for (let x = 0; x < 512; x += 64) {
    ctx.fillRect(x, 0, 10, 1024);
  }

  for (let y = 16; y < 1004; y += 34) {
    // Slab spandrel band
    ctx.fillStyle = '#182234';
    ctx.fillRect(0, y - 6, 512, 8);

    for (let x = 14; x < 496; x += 32) {
      const rnd = Math.abs(Math.sin(x * 19.3 + y * 7.1));
      const warm = rnd > 0.68;
      const lit = rnd > 0.25;

      if (variant === 'glass') {
        ctx.fillStyle = lit ? (warm ? '#bae6fd' : '#475569') : '#293548';
      } else {
        ctx.fillStyle = lit ? (warm ? '#fef08a' : '#bae6fd') : '#293548';
      }
      ctx.fillRect(x, y + 4, 22, 20);

      if (lit) {
        ectx.fillStyle = warm ? (variant === 'apartment' ? '#fbbf24' : accentHex) : '#93c5fd';
        ectx.globalAlpha = 0.35 + rnd * 0.45;
        ectx.fillRect(x, y + 4, 22, 20);
        ectx.globalAlpha = 1;
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(e);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  const result = { map, emissiveMap };
  facadeTextureCache.set(cacheKey, result);
  return result;
}

export function createBillboardTexture(headline, subline, accentHex = '#00f5d4') {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 256;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 768, 256);
  grad.addColorStop(0, '#070c18');
  grad.addColorStop(1, '#0f1c34');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 256);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 748, 236);

  ctx.fillStyle = accentHex;
  ctx.fillRect(28, 36, 12, 184);

  ctx.font = 'bold 42px Orbitron, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(headline, 60, 108);

  ctx.font = '24px JetBrains Mono, monospace';
  ctx.fillStyle = accentHex;
  ctx.fillText(subline, 60, 168);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCertLabelTexture(title, issuer) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(4, 12, 24, 0.94)';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 120);

  ctx.font = 'bold 23px Inter, sans-serif';
  ctx.fillStyle = '#f8fafc';
  const shortTitle = title.length > 32 ? title.slice(0, 31) + '…' : title;
  ctx.fillText(shortTitle, 18, 50);

  ctx.font = '18px JetBrains Mono, monospace';
  ctx.fillStyle = '#34d399';
  const shortIssuer = issuer.length > 36 ? issuer.slice(0, 35) + '…' : issuer;
  ctx.fillText(shortIssuer, 18, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
