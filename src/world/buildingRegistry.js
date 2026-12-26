import { ALL_BUILDINGS } from '../data/districts';

// Mutable shared runtime registry for smooth 60fps door animations, auto-close logic, and interior prop toggles
const doorStateMap = new Map();

function ensureDoorState(id) {
  if (!doorStateMap.has(id)) {
    doorStateMap.set(id, {
      isOpen: false,
      progress: 0, // 0 = closed, 1 = fully open
      autoCloseAt: 0,
      propBoostUntil: 0,
    });
  }
  return doorStateMap.get(id);
}

ALL_BUILDINGS.forEach((b) => ensureDoorState(b.id));

export function getDoorState(buildingId) {
  return ensureDoorState(buildingId);
}

export function setDoorOpen(buildingId, open = true) {
  const st = ensureDoorState(buildingId);
  st.isOpen = open;
  st.autoCloseAt = open ? Date.now() + 2000 : 0;
  return st;
}

export function triggerInteriorProp(buildingId) {
  const st = ensureDoorState(buildingId);
  st.propBoostUntil = Date.now() + 6000;
  return st;
}

// Transform world X,Z into building's local frame (where +Z is front door wall)
export function worldToBuildingLocal(b, wx, wz) {
  const dx = wx - b.position[0];
  const dz = wz - b.position[2];
  const cos = Math.cos(-b.doorYaw);
  const sin = Math.sin(-b.doorYaw);
  return {
    lx: dx * cos - dz * sin,
    lz: dx * sin + dz * cos,
  };
}

// Doorway world position right on the building's front wall threshold
export function getBuildingDoorWorldPos(b) {
  const localZ = b.size[2] / 2 - 0.3;
  const sin = Math.sin(b.doorYaw);
  const cos = Math.cos(b.doorYaw);
  return {
    x: b.position[0] + localZ * sin,
    z: b.position[2] + localZ * cos,
  };
}

// Detect which building interior the player is currently standing inside
export function findBuildingContainingPoint(wx, wy, wz, buildings = ALL_BUILDINGS) {
  if (wy > 5.4) return null;
  for (const b of buildings) {
    const { lx, lz } = worldToBuildingLocal(b, wx, wz);
    const halfW = b.size[0] / 2 - 0.35;
    const halfD = b.size[2] / 2 - 0.35;
    if (Math.abs(lx) < halfW && Math.abs(lz) < halfD) {
      return b;
    }
  }
  return null;
}

// Step all animated building doors each frame and auto-close smoothly once player clears threshold
export function stepBuildingDoors(dt, playerPos, buildings = ALL_BUILDINGS) {
  const now = Date.now();
  for (const b of buildings) {
    const st = ensureDoorState(b.id);
    const doorPos = getBuildingDoorWorldPos(b);
    const distToDoor = playerPos
      ? Math.hypot(playerPos.x - doorPos.x, playerPos.z - doorPos.z)
      : 999;

    if (st.isOpen) {
      // Frame-rate-independent wall-clock auto-close once clear of threshold
      if (distToDoor < 1.5) {
        st.autoCloseAt = Math.max(st.autoCloseAt, now + 1000);
      } else if (now >= st.autoCloseAt) {
        st.isOpen = false;
      }
    }

    const target = st.isOpen ? 1 : 0;
    const step = dt * (st.isOpen ? 4.2 : 3.2);
    if (st.progress < target) {
      st.progress = Math.min(target, st.progress + step);
    } else if (st.progress > target) {
      st.progress = Math.max(target, st.progress - step);
    }
  }
}
