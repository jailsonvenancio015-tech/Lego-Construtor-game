import { MAX_HEIGHT_PLATES, PLATE_HEIGHT, SHAPES, SKY_PRESETS } from './catalog';
import type {
  BlockData,
  LightingParams,
  PlacementMode,
  PlacementResult,
  SkyPreset,
  ZoomLevel,
} from './types';

/**
 * Exact rotated world-space extents [widthX, heightY, depthZ] in stud units (Y in world units).
 * Matches Three.js group.rotation.set(tilt * PI/2, yaw * PI/2, 0, 'YXZ').
 */
export function extents(b: Pick<BlockData, 's' | 'yaw' | 'tilt'>): [number, number, number] {
  const shape = SHAPES[b.s] ?? SHAPES[0];
  let e: [number, number, number] = [shape.w, shape.h * PLATE_HEIGHT, shape.d];
  if (Math.abs(b.tilt) % 2 === 1) {
    e = [e[0], e[2], e[1] / PLATE_HEIGHT * PLATE_HEIGHT];
    // After rotating 90deg around X: local Y maps to world Z, local Z maps to world Y
    e = [shape.w, shape.d, shape.h * PLATE_HEIGHT];
  }
  if (Math.abs(b.yaw) % 2 === 1) {
    e = [e[2], e[1], e[0]];
  }
  return e;
}

/**
 * Discrete grid cell dimensions [nx, ny (plates), nz].
 */
export function gridDims(b: Pick<BlockData, 's' | 'yaw' | 'tilt'>): [number, number, number] {
  const [ex, ey, ez] = extents(b);
  return [
    Math.max(1, Math.ceil(ex - 0.01)),
    Math.max(1, Math.ceil(ey / PLATE_HEIGHT - 0.01)),
    Math.max(1, Math.ceil(ez - 0.01)),
  ];
}

export function blockCenterWorld(
  b: Pick<BlockData, 's' | 'yaw' | 'tilt' | 'x' | 'y' | 'z'>,
  mapSizeX: number,
  mapSizeZ: number = mapSizeX
): [number, number, number] {
  const [w, , d] = gridDims(b);
  const [, ey] = extents(b);
  return [b.x + w / 2 - mapSizeX / 2, b.y * PLATE_HEIGHT + ey / 2, b.z + d / 2 - mapSizeZ / 2];
}

export function cellKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

export function occupiedKeys(b: BlockData): string[] {
  const [nx, ny, nz] = gridDims(b);
  const keys: string[] = [];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      for (let k = 0; k < nz; k++) {
        keys.push(cellKey(b.x + i, b.y + j, b.z + k));
      }
    }
  }
  return keys;
}

export function isFree(
  b: BlockData,
  cells: ReadonlyMap<string, BlockData>,
  mapSizeX: number,
  mapSizeZ: number = mapSizeX
): boolean {
  const [nx, ny, nz] = gridDims(b);
  if (
    b.x < 0 ||
    b.y < 0 ||
    b.z < 0 ||
    b.x + nx > mapSizeX ||
    b.z + nz > mapSizeZ ||
    b.y + ny > MAX_HEIGHT_PLATES
  ) {
    return false;
  }
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      for (let k = 0; k < nz; k++) {
        if (cells.has(cellKey(b.x + i, b.y + j, b.z + k))) return false;
      }
    }
  }
  return true;
}

export function isInsidePlayer(
  b: BlockData,
  mapSizeX: number,
  playerPos: { x: number; y: number; z: number },
  walkMode: boolean,
  mapSizeZ: number = mapSizeX
): boolean {
  if (!walkMode) return false;
  const [nx, ny, nz] = gridDims(b);
  const minX = b.x - mapSizeX / 2;
  const minZ = b.z - mapSizeZ / 2;
  const r = 0.28;
  return (
    playerPos.x + r > minX &&
    playerPos.x - r < minX + nx &&
    playerPos.z + r > minZ &&
    playerPos.z - r < minZ + nz &&
    playerPos.y + 2.4 > b.y * PLATE_HEIGHT + 0.02 &&
    playerPos.y < (b.y + ny) * PLATE_HEIGHT - 0.02
  );
}

export function cloneBlockData(b: BlockData): BlockData {
  return {
    s: b.s,
    c: b.c,
    t: b.t,
    yaw: ((b.yaw % 4) + 4) % 4,
    tilt: ((b.tilt % 4) + 4) % 4,
    x: b.x,
    y: b.y,
    z: b.z,
    e: b.e,
  };
}

/**
 * Computes exact flush block placement from a voxel DDA raycast hit.
 * Fixes the original bug where side-face hits snapped to the bottom of tall blocks
 * or silently teleported blocks vertically when space was tight.
 */
export function computePlacement(
  brush: Omit<BlockData, 'x' | 'y' | 'z'>,
  hitCell: [number, number, number],
  normal: [number, number, number],
  hitBlock: BlockData | null,
  cells: ReadonlyMap<string, BlockData>,
  mapSizeX: number,
  playerPos: { x: number; y: number; z: number },
  walkMode: boolean,
  mapSizeZ: number = mapSizeX,
  placementMode: PlacementMode = 'face'
): PlacementResult {
  const placed: BlockData = {
    ...brush,
    x: 0,
    y: 0,
    z: 0,
  };
  const [w, h, d] = gridDims(placed);

  // Start at the empty neighbor cell adjacent to the struck face
  const adjX = hitCell[0] + normal[0];
  const adjY = hitCell[1] + normal[1];
  const adjZ = hitCell[2] + normal[2];

  // Horizontal centering on the hit face for top/bottom/ground clicks
  placed.x = Math.max(0, Math.min(mapSizeX - w, adjX - Math.floor((w - 1) / 2)));
  placed.z = Math.max(0, Math.min(mapSizeZ - d, adjZ - Math.floor((d - 1) / 2)));
  placed.y = Math.max(0, Math.min(MAX_HEIGHT_PLATES - h, adjY));

  if (placementMode === 'grid') {
    // Snap strictly onto coarse block footprint steps
    placed.x = Math.max(0, Math.min(mapSizeX - w, Math.floor(placed.x / w) * w));
    placed.z = Math.max(0, Math.min(mapSizeZ - d, Math.floor(placed.z / d) * d));
    placed.y = hitBlock && normal[1] === 1
      ? Math.min(MAX_HEIGHT_PLATES - h, hitBlock.y + gridDims(hitBlock)[1])
      : Math.max(0, Math.floor(placed.y / h) * h);
  } else if (placementMode === 'stack' && hitBlock) {
    // Easy-stack: always stack neatly directly on top of the struck block
    placed.x = Math.max(0, Math.min(mapSizeX - w, hitBlock.x));
    placed.z = Math.max(0, Math.min(mapSizeZ - d, hitBlock.z));
    placed.y = Math.min(MAX_HEIGHT_PLATES - h, hitBlock.y + gridDims(hitBlock)[1]);
  } else if (hitBlock) {
    if (normal[1] === -1) {
      // Struck underside: hang flush beneath the block
      placed.y = Math.max(0, hitBlock.y - h);
    } else if (normal[0] !== 0) {
      // Struck left/right side face: snap flush against the face horizontally, keep exact hit Y level
      placed.x = normal[0] < 0 ? adjX - (w - 1) : adjX;
      placed.x = Math.max(0, Math.min(mapSizeX - w, placed.x));
      placed.y = Math.max(0, Math.min(MAX_HEIGHT_PLATES - h, adjY));
    } else if (normal[2] !== 0) {
      // Struck front/back side face: snap flush against the face horizontally, keep exact hit Y level
      placed.z = normal[2] < 0 ? adjZ - (d - 1) : adjZ;
      placed.z = Math.max(0, Math.min(mapSizeZ - d, placed.z));
      placed.y = Math.max(0, Math.min(MAX_HEIGHT_PLATES - h, adjY));
    } else if (normal[1] === 1) {
      // Struck top face: sit directly on top of the hit block
      placed.y = Math.min(MAX_HEIGHT_PLATES - h, hitBlock.y + gridDims(hitBlock)[1]);
    }
  }

  const rawY = placed.y;

  // Only perform a tiny upward nudge (max 1-2 plates) if colliding slightly on ground/top;
  // never teleport a block far into the sky on side faces!
  if (!isFree(placed, cells, mapSizeX, mapSizeZ) && (normal[1] === 1 || placementMode === 'stack')) {
    const candidate = { ...placed };
    const maxLift = placementMode === 'stack' ? 6 : 2;
    for (let i = 1; i <= maxLift; i++) {
      candidate.y = placed.y + i;
      if (isFree(candidate, cells, mapSizeX, mapSizeZ)) {
        placed.y = candidate.y;
        break;
      }
    }
  }

  const valid =
    isFree(placed, cells, mapSizeX, mapSizeZ) &&
    !isInsidePlayer(placed, mapSizeX, playerPos, walkMode, mapSizeZ);

  return {
    hitBlock,
    placed,
    hitCell,
    normal,
    rawY,
    valid,
  };
}

export function buildSpan(a: BlockData, b: BlockData, lineOnly = false): BlockData[] {
  const [w, , d] = gridDims(a);
  const res: BlockData[] = [];
  let i1 = Math.round((b.x - a.x) / w);
  let k1 = Math.round((b.z - a.z) / d);
  if (lineOnly) {
    if (Math.abs(b.x - a.x) >= Math.abs(b.z - a.z)) k1 = 0;
    else i1 = 0;
  }
  const si = i1 === 0 ? 1 : Math.sign(i1);
  const sk = k1 === 0 ? 1 : Math.sign(k1);
  for (let i = 0; i <= Math.abs(i1); i++) {
    for (let k = 0; k <= Math.abs(k1); k++) {
      res.push({ ...cloneBlockData(a), x: a.x + i * w * si, z: a.z + k * d * sk });
    }
  }
  return res;
}

export function mirrorBricks(list: BlockData[], mapSize: number, enabled: boolean): BlockData[] {
  if (!enabled) return list;
  const mirrored = list.map((b) => {
    const [w] = gridDims(b);
    return {
      ...cloneBlockData(b),
      x: mapSize - b.x - w,
      yaw: (4 - b.yaw) % 4,
    };
  });
  return list.concat(mirrored);
}

export function buildShell(a: BlockData, b: BlockData, mode: 'dome' | 'sphere' | 'cylinder'): BlockData[] {
  const [sx, sy, sz] = gridDims(a);
  const th = Math.max(sx, sy * PLATE_HEIGHT, sz);
  const r = Math.min(14, Math.max(th * 2, Math.hypot(b.x - a.x, b.z - a.z)));
  const ni = Math.ceil(r / sx);
  const nk = Math.ceil(r / sz);
  const nj = Math.ceil(r / (sy * PLATE_HEIGHT));
  const out: BlockData[] = [];
  const jMin = mode === 'sphere' ? -nj : 0;
  const jMax = mode === 'cylinder' ? Math.ceil(8 / sy) : nj;

  for (let j = jMin; j <= jMax; j++) {
    for (let i = -ni; i <= ni; i++) {
      for (let k = -nk; k <= nk; k++) {
        const dist = Math.hypot(
          i * sx,
          mode === 'cylinder' ? 0 : j * sy * PLATE_HEIGHT,
          k * sz
        );
        if (dist > r - th && dist <= r + th * 0.35) {
          out.push({
            ...cloneBlockData(a),
            x: a.x + i * sx,
            y: a.y + (mode === 'sphere' ? j + nj : j) * sy,
            z: a.z + k * sz,
          });
        }
      }
    }
  }
  return out;
}

export function buildCircle(a: BlockData, b: BlockData): BlockData[] {
  const r = Math.max(1, Math.hypot(b.x - a.x, b.z - a.z));
  const n = Math.max(8, Math.ceil(r * 7) + 1);
  const seen = new Set<string>();
  const out: BlockData[] = [];
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const x = Math.round(a.x + r * Math.cos(ang));
    const z = Math.round(a.z + r * Math.sin(ang));
    const key = `${x},${z}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ ...cloneBlockData(a), x, z });
    }
  }
  return out;
}

export function buildPyramid(a: BlockData, b: BlockData): BlockData[] {
  const base = buildSpan(a, b, false);
  const [sx, h, sz] = gridDims(a);
  const minX = Math.min(a.x, b.x);
  const minZ = Math.min(a.z, b.z);
  const getI = (o: BlockData) => Math.round((o.x - minX) / sx);
  const getK = (o: BlockData) => Math.round((o.z - minZ) / sz);
  const mi = Math.max(...base.map(getI));
  const mk = Math.max(...base.map(getK));
  const out: BlockData[] = [];
  const levels = Math.floor(Math.min(mi, mk) / 2);
  for (let j = 0; j <= levels; j++) {
    for (const o of base) {
      const i = getI(o);
      const k = getK(o);
      if (
        i >= j &&
        k >= j &&
        i <= mi - j &&
        k <= mk - j &&
        (i === j || k === j || i === mi - j || k === mk - j)
      ) {
        out.push({ ...cloneBlockData(o), y: a.y + j * h });
      }
    }
  }
  return out;
}

export function rectEdges(list: BlockData[]): BlockData[] {
  if (!list.length) return [];
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const o of list) {
    if (o.x < x0) x0 = o.x;
    if (o.x > x1) x1 = o.x;
    if (o.z < z0) z0 = o.z;
    if (o.z > z1) z1 = o.z;
  }
  return list.filter((o) => o.x === x0 || o.x === x1 || o.z === z0 || o.z === z1);
}

export function stackLevels(list: BlockData[], levels: number, stepY: number): BlockData[] {
  const out: BlockData[] = [];
  for (let j = 0; j < levels; j++) {
    for (const o of list) {
      out.push({ ...cloneBlockData(o), y: o.y + j * stepY });
    }
  }
  return out;
}

export function computePaste(
  clip: BlockData[],
  at: Pick<BlockData, 'x' | 'y' | 'z'>,
  cells: ReadonlyMap<string, BlockData>,
  mapSizeX: number,
  playerPos: { x: number; y: number; z: number },
  walkMode: boolean,
  mapSizeZ: number = mapSizeX
): BlockData[] {
  if (!clip.length) return [];
  const maxX = Math.max(...clip.map((o) => o.x + gridDims(o)[0]));
  const maxZ = Math.max(...clip.map((o) => o.z + gridDims(o)[2]));
  const ox = Math.max(0, Math.min(at.x, mapSizeX - maxX));
  const oz = Math.max(0, Math.min(at.z, mapSizeZ - maxZ));

  let y = Math.max(0, at.y);
  for (let attempt = 0; attempt < 60; attempt++, y++) {
    const candidate = clip.map((o) => ({
      ...cloneBlockData(o),
      x: o.x + ox,
      y: o.y + y,
      z: o.z + oz,
    }));
    if (
      candidate.every(
        (o) => isFree(o, cells, mapSizeX, mapSizeZ) && !isInsidePlayer(o, mapSizeX, playerPos, walkMode, mapSizeZ)
      )
    ) {
      return candidate.sort((p, q) => p.y - q.y);
    }
  }
  return clip
    .map((o) => ({
      ...cloneBlockData(o),
      x: o.x + ox,
      y: o.y + Math.max(0, at.y),
      z: o.z + oz,
    }))
    .sort((p, q) => p.y - q.y);
}

// ===== ZOOM C CYCLE: 1x -> 5x -> 10x -> 30x -> 1x =====
const ZOOM_SEQUENCE: readonly ZoomLevel[] = [1, 5, 10, 30];

export function nextZoom(current: ZoomLevel): ZoomLevel {
  const idx = ZOOM_SEQUENCE.indexOf(current);
  if (idx === -1) return 1;
  return ZOOM_SEQUENCE[(idx + 1) % ZOOM_SEQUENCE.length];
}

/**
 * Optical FOV formula for accurate magnification (clamped gently at >= 1.8deg
 * so WebGL depth buffer & raycasts stay rock-solid even at 30x).
 */
export function zoomToFov(baseFovDeg: number, zoom: ZoomLevel): number {
  if (zoom <= 1) return baseFovDeg;
  const halfRad = (baseFovDeg * Math.PI) / 360;
  const zoomedRad = 2 * Math.atan(Math.tan(halfRad) / zoom);
  return Math.max(1.8, Math.min(baseFovDeg, (zoomedRad * 180) / Math.PI));
}

// ===== CALIBRATED 24-HOUR LIGHTING (Never blows out at Dawn / Morning / Noon / Afternoon / Sunset / Night) =====
function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function lerpHex(a: string, b: string, t: number): string {
  const k = clamp01(t);
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const toHex = (v: number) => Math.round(v).toString(16).padStart(2, '0');
  return `#${toHex(lerpNum(ar, br, k))}${toHex(lerpNum(ag, bg, k))}${toHex(lerpNum(ab, bb, k))}`;
}

export function timeLabelForHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h < 5.5 || h >= 20) return 'Noite';
  if (h < 7.5) return 'Alvorada';
  if (h < 11.5) return 'Manhã';
  if (h < 14) return 'Meio-dia';
  if (h < 17.5) return 'Tarde';
  return 'Pôr do sol';
}

export interface SkyOverrideOptions {
  skyPreset?: SkyPreset;
  skyTopColor?: string;
  skyHorizonColor?: string;
  skyGroundColor?: string;
  aoStrength?: number;
  reflectionStrength?: number;
}

export function computeLightingParams(
  hour: number,
  userExposure = 1.0,
  skyOpt?: SkyOverrideOptions
): LightingParams {
  const h = ((hour % 24) + 24) % 24;
  const angle = ((h - 6) / 24) * Math.PI * 2;
  const rawX = Math.cos(angle);
  const rawY = Math.sin(angle);
  const rawZ = 0.36;
  const len = Math.hypot(rawX, rawY, rawZ) || 1;
  const sunDir: [number, number, number] = [rawX / len, rawY / len, rawZ / len];

  const dayAmount = smoothstep(-0.08, 0.32, sunDir[1]);
  const nightAmount = 1 - smoothstep(-0.16, 0.06, sunDir[1]);
  const duskAmount = clamp01(1 - Math.abs(sunDir[1] - 0.04) / 0.28) * (1 - nightAmount * 0.65);
  const isMorning = h < 12;
  // Golden-afternoon boost (14:00–17:30) for warmer, richer, inviting sunlit colors
  const afternoonWarmth =
    clamp01(1 - Math.abs(h - 15.8) / 2.6) * dayAmount * (1 - duskAmount * 0.4);

  // Active light direction (sun by day, moon opposite by night, always >= 0.32 elevation so shadows look clean)
  const useSun = sunDir[1] > -0.02;
  const lx = useSun ? sunDir[0] : -sunDir[0];
  const ly = Math.max(0.32, useSun ? sunDir[1] : -sunDir[1]);
  const lz = useSun ? sunDir[2] : -sunDir[2];
  const llen = Math.hypot(lx, ly, lz) || 1;
  const lightDir: [number, number, number] = [lx / llen, ly / llen, lz / llen];

  // Lush, crisp skies across all 24h with rich golden afternoon tones
  let skyTop = lerpHex('#060f22', '#2072dc', dayAmount);
  skyTop = lerpHex(skyTop, '#2472db', afternoonWarmth * 0.4);
  skyTop = lerpHex(skyTop, isMorning ? '#5678bd' : '#4a4f96', duskAmount * 0.45);

  let skyHorizon = lerpHex('#122240', '#b8dcf6', dayAmount);
  skyHorizon = lerpHex(skyHorizon, '#ffd29a', afternoonWarmth * 0.62);
  skyHorizon = lerpHex(skyHorizon, isMorning ? '#f2c098' : '#eb8952', duskAmount * 0.72);

  let skyGround = lerpHex('#0a152a', '#6fa2cf', dayAmount);
  skyGround = lerpHex(skyGround, '#a8896d', afternoonWarmth * 0.4);

  // Apply sky preset or custom colors when chosen
  const presetId = skyOpt?.skyPreset ?? 'auto';
  if (presetId === 'custom') {
    skyTop = skyOpt?.skyTopColor ?? skyTop;
    skyHorizon = skyOpt?.skyHorizonColor ?? skyHorizon;
    skyGround = skyOpt?.skyGroundColor ?? skyGround;
  } else if (presetId !== 'auto') {
    const preset = SKY_PRESETS.find((p) => p.id === presetId);
    if (preset?.top) skyTop = preset.top;
    if (preset?.horizon) skyHorizon = preset.horizon;
    if (preset?.ground) skyGround = preset.ground;
  }

  const fogColor = lerpHex(skyHorizon, skyTop, 0.14);

  // Rich golden-afternoon sunlight + balanced cool shadows
  let sunColor = useSun ? '#fff5e2' : '#7b99e6';
  if (useSun) {
    sunColor = lerpHex(sunColor, '#ffe2b0', afternoonWarmth * 0.52);
    sunColor = lerpHex(sunColor, isMorning ? '#ffc086' : '#ff9452', duskAmount * 0.6);
  }

  const ao = clamp01(skyOpt?.aoStrength ?? 0.35);
  const reflMult = Math.max(0.2, Math.min(2.2, skyOpt?.reflectionStrength ?? 1.0));

  const sunIntensity = useSun ? lerpNum(0.76, 1.56, dayAmount) - duskAmount * 0.12 : 0.38;
  const hemiSkyColor = useSun
    ? lerpHex(isMorning ? '#d8cce8' : '#d2a8cf', lerpHex('#cfe7ff', '#ffe9cf', afternoonWarmth * 0.32), dayAmount)
    : '#35528a';
  const hemiGroundColor = useSun
    ? lerpHex('#4a423a', lerpHex('#526b4c', '#6e644a', afternoonWarmth * 0.45), dayAmount)
    : '#0e1420';
  // AO control deepens shadow cavities gently by lowering fill irradiance
  const aoFactor = 1.08 - ao * 0.36;
  const hemiIntensity = (useSun ? lerpNum(0.38, 0.6, dayAmount) : 0.2) * aoFactor;
  const envIntensity = (useSun ? lerpNum(0.24, 0.4, dayAmount) : 0.06) * reflMult;

  const autoExposure = useSun ? lerpNum(0.98, 0.94, dayAmount) : 0.86;
  const exposure = Math.max(0.55, Math.min(1.35, autoExposure * userExposure));

  return {
    sunDir,
    lightDir,
    skyTop,
    skyHorizon,
    skyGround,
    fogColor,
    sunColor,
    sunIntensity,
    hemiSkyColor,
    hemiGroundColor,
    hemiIntensity,
    envIntensity,
    exposure,
    nightAmount,
    dayAmount,
    duskAmount,
    label: timeLabelForHour(h),
  };
}
