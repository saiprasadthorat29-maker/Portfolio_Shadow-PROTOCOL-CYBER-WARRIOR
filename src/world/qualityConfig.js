// Adaptive Graphics Quality Presets & Hardware/Network Auto-Detection for SHADOW PROTOCOL

export const QUALITY_ORDER = ['low', 'medium', 'high', 'ultra'];

export const QUALITY_PRESETS = {
  low: {
    id: 'low',
    label: 'Low (Max Battery / Mobile / Slow Net)',
    shortLabel: 'LOW',
    dpr: [0.7, 0.95],
    shadows: false,
    shadowMapSize: 512,
    envResolution: 0,
    postFx: 'none',
    interiorLoadRadius: 24,
    interiorLightRange: 0,
    maxInteriorLights: 0,
    lodHighDist: 75,
    trafficCount: 3,
    npcCount: 3,
    maxCertFrames: 6,
    anisotropy: 2,
    roadClearcoat: false,
    starsCount: 600,
    facadeWidth: 256,
    facadeHeight: 512,
  },
  medium: {
    id: 'medium',
    label: 'Medium (Smooth 60 FPS Balanced)',
    shortLabel: 'MEDIUM',
    dpr: [0.85, 1.2],
    shadows: true,
    shadowMapSize: 1024,
    envResolution: 64,
    postFx: 'none',
    interiorLoadRadius: 32,
    interiorLightRange: 20,
    maxInteriorLights: 1,
    lodHighDist: 98,
    trafficCount: 4,
    npcCount: 4,
    maxCertFrames: 8,
    anisotropy: 4,
    roadClearcoat: false,
    starsCount: 1000,
    facadeWidth: 256,
    facadeHeight: 512,
  },
  high: {
    id: 'high',
    label: 'High (PBR + Shadows + IBL • 60 FPS)',
    shortLabel: 'HIGH',
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 1536,
    envResolution: 128,
    postFx: 'none',
    interiorLoadRadius: 38,
    interiorLightRange: 26,
    maxInteriorLights: 2,
    lodHighDist: 125,
    trafficCount: 6,
    npcCount: 6,
    maxCertFrames: 12,
    anisotropy: 8,
    roadClearcoat: true,
    starsCount: 1500,
    facadeWidth: 512,
    facadeHeight: 1024,
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra (Cinematic AAA Showcase)',
    shortLabel: 'ULTRA',
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 2048,
    envResolution: 256,
    postFx: 'ultra',
    interiorLoadRadius: 50,
    interiorLightRange: 38,
    maxInteriorLights: 4,
    lodHighDist: 165,
    trafficCount: 6,
    npcCount: 6,
    maxCertFrames: 12,
    anisotropy: 8,
    roadClearcoat: true,
    starsCount: 2000,
    facadeWidth: 512,
    facadeHeight: 1024,
  },
};

export function normalizeQualityKey(raw) {
  if (!raw) return null;
  if (raw === 'performance') return 'low';
  if (raw === 'balanced') return 'medium';
  if (QUALITY_PRESETS[raw]) return raw;
  return null;
}

export function getNetworkProfile() {
  if (typeof navigator === 'undefined') return { slow: false, saveData: false, effectiveType: '4g' };
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const saveData = Boolean(conn?.saveData);
  const effectiveType = conn?.effectiveType || '4g';
  const slow = saveData || effectiveType === 'slow-2g' || effectiveType === '2g' || effectiveType === '3g';
  return { slow, saveData, effectiveType };
}

export function detectInitialQuality() {
  if (typeof window === 'undefined') return 'high';
  const net = getNetworkProfile();
  const isMobile = window.innerWidth < 860;
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8;
  const mem = typeof navigator !== 'undefined' ? navigator.deviceMemory || 8 : 8;

  if (net.saveData || net.effectiveType === 'slow-2g' || net.effectiveType === '2g') return 'low';
  if (isMobile || cores <= 4 || mem <= 4 || net.effectiveType === '3g') return 'medium';
  return 'high';
}

export function stepDownQuality(current) {
  const idx = QUALITY_ORDER.indexOf(normalizeQualityKey(current) || 'high');
  if (idx <= 0) return 'low';
  return QUALITY_ORDER[idx - 1];
}
