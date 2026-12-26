// Continuous Multi-Route Traffic AI, Signal Control, Lane Following & Collision Avoidance

export const SIGNAL_CYCLE = {
  NS_GREEN: 0,
  NS_AMBER: 1,
  ALL_RED_1: 2,
  EW_GREEN: 3,
  EW_AMBER: 4,
  ALL_RED_2: 5,
};

export function stepSignalTimer(timerRef, phase) {
  // N/S green (5.5s) -> N/S amber (1.6s) -> all-red (0.7s) -> E/W green (5.5s) -> E/W amber (1.6s) -> all-red (0.7s)
  const durations = [5.5, 1.6, 0.7, 5.5, 1.6, 0.7];
  if (timerRef.current >= durations[phase]) {
    timerRef.current = 0;
    return (phase + 1) % 6;
  }
  return phase;
}

export function isAxisRed(phase, axis) {
  if (axis === 'z') return phase !== SIGNAL_CYCLE.NS_GREEN;
  return phase !== SIGNAL_CYCLE.EW_GREEN;
}

// Controlled street intersections matching CityEnvironment asphalt grid & TrafficSignal placements
export const INTERSECTIONS = [
  { x: 0, z: 0 },
  { x: -45, z: 0 },
  { x: 45, z: 0 },
  { x: 0, z: -45 },
  { x: 0, z: 45 },
  { x: -45, z: -45 },
  { x: 45, z: -45 },
  { x: -45, z: 45 },
  { x: 45, z: 45 },
];

// Build a smooth closed polyline with filleted 90-degree corner arcs for natural car turning
function buildRoundedClosedLoop(corners, radius = 4.2, arcSteps = 5, straightStep = 6) {
  const pts = [];
  const n = corners.length;

  for (let i = 0; i < n; i++) {
    const prev = corners[(i - 1 + n) % n];
    const curr = corners[i];
    const next = corners[(i + 1) % n];

    const vInX = curr[0] - prev[0];
    const vInZ = curr[1] - prev[1];
    const lenIn = Math.hypot(vInX, vInZ) || 1;
    const uxIn = vInX / lenIn;
    const uzIn = vInZ / lenIn;

    const vOutX = next[0] - curr[0];
    const vOutZ = next[1] - curr[1];
    const lenOut = Math.hypot(vOutX, vOutZ) || 1;
    const uxOut = vOutX / lenOut;
    const uzOut = vOutZ / lenOut;

    const r = Math.min(radius, lenIn * 0.35, lenOut * 0.35);
    const pStart = [curr[0] - uxIn * r, curr[1] - uzIn * r];
    const pEnd = [curr[0] + uxOut * r, curr[1] + uzOut * r];

    // Add interpolated corner curve (quadratic Bezier through corner point)
    for (let s = 0; s <= arcSteps; s++) {
      const t = s / arcSteps;
      const omt = 1 - t;
      const bx = omt * omt * pStart[0] + 2 * omt * t * curr[0] + t * t * pEnd[0];
      const bz = omt * omt * pStart[1] + 2 * omt * t * curr[1] + t * t * pEnd[1];
      pts.push({ x: bx, z: bz, isCorner: true });
    }

    // Subdivide straight segment into next corner's pStart
    const nextNext = corners[(i + 2) % n];
    const vNextX = nextNext[0] - next[0];
    const vNextZ = nextNext[1] - next[1];
    const lenNext = Math.hypot(vNextX, vNextZ) || 1;
    const rNext = Math.min(radius, lenOut * 0.35, lenNext * 0.35);
    const segEnd = [next[0] - uxOut * rNext, next[1] - uzOut * rNext];

    const segDist = Math.hypot(segEnd[0] - pEnd[0], segEnd[1] - pEnd[1]);
    const steps = Math.max(1, Math.floor(segDist / straightStep));
    for (let k = 1; k < steps; k++) {
      const f = k / steps;
      pts.push({
        x: pEnd[0] + (segEnd[0] - pEnd[0]) * f,
        z: pEnd[1] + (segEnd[1] - pEnd[1]) * f,
        isCorner: false,
      });
    }
  }

  // Precompute segment distances & total loop length for exact arc-length traversal
  let totalLen = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    a.segLen = d;
    a.cumDist = totalLen;
    a.yaw = Math.atan2(b.x - a.x, b.z - a.z);
    totalLen += d;
  }

  return { points: pts, totalLen };
}

// Evaluate continuous position, tangent yaw, and turn curvature at distance `s` along loop
export function sampleLoopAtDistance(loop, s) {
  const { points, totalLen } = loop;
  const dist = ((s % totalLen) + totalLen) % totalLen;

  // Binary search for segment containing dist
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (points[mid].cumDist <= dist) lo = mid;
    else hi = mid - 1;
  }

  const a = points[lo];
  const b = points[(lo + 1) % points.length];
  const c = points[(lo + 2) % points.length];
  const t = a.segLen > 0.0001 ? (dist - a.cumDist) / a.segLen : 0;

  const x = a.x + (b.x - a.x) * t;
  const z = a.z + (b.z - a.z) * t;

  // Smooth interpolated tangent yaw across segment transition
  let dYaw = b.yaw - a.yaw;
  while (dYaw > Math.PI) dYaw -= Math.PI * 2;
  while (dYaw < -Math.PI) dYaw += Math.PI * 2;
  const yaw = a.yaw + dYaw * t;

  // Lookahead yaw delta for natural front-wheel steering angle & corner speed modulation
  let turnDelta = c.yaw - a.yaw;
  while (turnDelta > Math.PI) turnDelta -= Math.PI * 2;
  while (turnDelta < -Math.PI) turnDelta += Math.PI * 2;

  return { x, z, yaw, turnDelta, isCorner: a.isCorner || b.isCorner };
}

// 6 Continuous Right-Hand-Drive Closed City Routes with varied vehicle types & vibrant paints
export const CITY_TRAFFIC_ROUTES = [
  // Route 0: Outer Grand Perimeter Loop (Sleek Cyan Coupe)
  {
    id: 'outer-grand',
    variant: 'coupe',
    paint: '#0ea5e9',
    baseSpeed: 12.8,
    startDist: 25,
    loop: buildRoundedClosedLoop([
      [-48, 99],
      [48, 99],
      [48, -99],
      [-48, -99],
    ]),
  },
  // Route 1: East Midtown Loop (Cobalt Security Cruiser SUV)
  {
    id: 'east-midtown',
    variant: 'cruiser',
    paint: '#1d4ed8',
    baseSpeed: 11.8,
    startDist: 10,
    loop: buildRoundedClosedLoop([
      [-4.2, -48],
      [-4.2, 4.2],
      [48, 4.2],
      [48, -48],
    ]),
  },
  // Route 2: West Cyber District Loop (Emerald Sports Coupe — zero red paint)
  {
    id: 'west-cyber',
    variant: 'coupe',
    paint: '#10b981',
    baseSpeed: 11.4,
    startDist: 55,
    loop: buildRoundedClosedLoop([
      [-48, -48],
      [-48, 4.2],
      [4.2, 4.2],
      [4.2, -48],
    ]),
  },
  // Route 3: South University East Loop (Autonomous Teal Shuttle Van)
  {
    id: 'south-university',
    variant: 'shuttle',
    paint: '#0f766e',
    baseSpeed: 11.6,
    startDist: 35,
    loop: buildRoundedClosedLoop([
      [-4.2, -4.2],
      [-4.2, 48],
      [48, 48],
      [48, -4.2],
    ]),
  },
  // Route 4: Southwest Tech Loop (Amber Interceptor Cruiser)
  {
    id: 'southwest-tech',
    variant: 'cruiser',
    paint: '#d97706',
    baseSpeed: 12.0,
    startDist: 80,
    loop: buildRoundedClosedLoop([
      [-48, -4.2],
      [-48, 48],
      [4.2, 48],
      [4.2, -4.2],
    ]),
  },
  // Route 5: North Express Ring (Electric Indigo Sports Coupe)
  {
    id: 'north-express',
    variant: 'coupe',
    paint: '#6366f1',
    baseSpeed: 13.0,
    startDist: 45,
    loop: buildRoundedClosedLoop([
      [-48, -99],
      [-48, -42],
      [48, -42],
      [48, -99],
    ]),
  },
];

// 3 Continuous AI Autonomous Motorcycle Routes (strictly 2-wheel motorcycles cruising city avenues)
export const CITY_BIKE_ROUTES = [
  {
    id: 'ai-bike-central',
    accent: '#00f5d4',
    bodyColor: '#1e293b',
    baseSpeed: 14.5,
    startDist: 22,
    loop: buildRoundedClosedLoop([
      [-4.2, -45],
      [-4.2, 45],
      [4.2, 45],
      [4.2, -45],
    ]),
  },
  {
    id: 'ai-bike-west',
    accent: '#38bdf8',
    bodyColor: '#0f172a',
    baseSpeed: 15.2,
    startDist: 64,
    loop: buildRoundedClosedLoop([
      [-48, -96],
      [-48, 45],
      [-42, 45],
      [-42, -96],
    ]),
  },
  {
    id: 'ai-bike-east',
    accent: '#f59e0b',
    bodyColor: '#1e293b',
    baseSpeed: 14.8,
    startDist: 18,
    loop: buildRoundedClosedLoop([
      [42, -45],
      [42, 96],
      [48, 96],
      [48, -45],
    ]),
  },
];
