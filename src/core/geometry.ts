import * as THREE from 'three';
import { PLATE_HEIGHT, SHAPES } from './catalog';
import type { StudStyle } from './types';

let useHollowBricks = true;
const geometryCache = new Map<string, THREE.BufferGeometry>();
const edgesCache = new Map<string, THREE.EdgesGeometry>();

export function setHollowBricksEnabled(enabled: boolean): void {
  if (useHollowBricks === enabled) return;
  useHollowBricks = enabled;
  disposeAllGeometries();
}

export function getHollowBricksEnabled(): boolean {
  return useHollowBricks;
}

function normalizeToNonIndexed(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    const count = g.attributes.position.count;
    const uvs = new Float32Array(count * 2);
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  return g;
}

function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (parts.length === 0) {
    return new THREE.BoxGeometry(0.95, PLATE_HEIGHT * 3 - 0.02, 0.95).toNonIndexed();
  }
  const normalized = parts.map(normalizeToNonIndexed);
  let totalVerts = 0;
  for (const p of normalized) {
    totalVerts += p.attributes.position.count;
  }

  const posArr = new Float32Array(totalVerts * 3);
  const nrmArr = new Float32Array(totalVerts * 3);
  const uvArr = new Float32Array(totalVerts * 2);

  let offset = 0;
  for (const p of normalized) {
    const count = p.attributes.position.count;
    posArr.set(p.attributes.position.array as Float32Array, offset * 3);
    nrmArr.set(p.attributes.normal.array as Float32Array, offset * 3);
    uvArr.set(p.attributes.uv.array as Float32Array, offset * 2);
    offset += count;
    p.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(nrmArr, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

function prism(
  pts: Array<[number, number]>,
  len: number,
  hole?: (p: THREE.Path) => void
): THREE.BufferGeometry {
  const shape = new THREE.Shape(pts.map(([px, py]) => new THREE.Vector2(px, py)));
  if (hole) {
    const path = new THREE.Path();
    hole(path);
    shape.holes.push(path);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
  g.translate(0, 0, -len / 2);
  g.computeVertexNormals();
  return g;
}

function hollowTube(
  ro: number,
  ri: number,
  h: number,
  px = 0,
  py = 0,
  pz = 0,
  segments = 18
): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(ri, -h / 2),
    new THREE.Vector2(ro, -h / 2),
    new THREE.Vector2(ro, h / 2),
    new THREE.Vector2(ri, h / 2),
    new THREE.Vector2(ri, -h / 2),
  ];
  const g = new THREE.LatheGeometry(pts, segments);
  g.computeVertexNormals();
  g.translate(px, py, pz);
  return g;
}

/**
 * Generates and caches the exact BufferGeometry for any shape + stud style.
 * Supports authentic hollow LEGO brick undersides: perimeter walls, coupling tubes (w>1 && d>1),
 * center pins (1xN / Nx1), hollow cylinders, hollow cones, hollowed slopes, and hollow studs (e==1).
 */
export function getShapeGeometry(shapeIndex: number, studStyle: StudStyle = 0): THREE.BufferGeometry {
  const safeIdx = Math.max(0, Math.min(SHAPES.length - 1, shapeIndex));
  const hollowFlag = useHollowBricks ? 1 : 0;
  const key = `${safeIdx}_${studStyle}_${hollowFlag}`;
  const cached = geometryCache.get(key);
  if (cached) return cached;

  const { w, d, h, k } = SHAPES[safeIdx];
  const W = w - 0.03;
  const D = d - 0.03;
  const Y = h * PLATE_HEIGHT - 0.015;
  const x = W / 2;
  const y = Y / 2;
  const z = D / 2;
  const g: THREE.BufferGeometry[] = [];

  const B = (bw: number, bh: number, bd: number, px = 0, py = 0, pz = 0) => {
    const q = new THREE.BoxGeometry(bw, bh, bd);
    q.translate(px, py, pz);
    g.push(q);
  };
  const Cyl = (rt: number, rb: number, hh: number, px = 0, py = 0, pz = 0, seg = 16) => {
    const q = new THREE.CylinderGeometry(rt, rb, hh, seg);
    q.translate(px, py, pz);
    g.push(q);
  };
  const addStud = (px: number, pz: number, py = y + 0.09) => {
    if (studStyle === 1) {
      g.push(hollowTube(0.29, 0.17, 0.18, px, py, pz, 12));
    } else {
      Cyl(0.29, 0.29, 0.18, px, py, pz, 12);
    }
  };
  const addStudGrid = (nz = d, zOffset = 0) => {
    if (studStyle === 2) return;
    if (studStyle === 3) {
      addStud(0, zOffset);
      return;
    }
    for (let a = 0; a < w; a++) {
      for (let b = 0; b < nz; b++) {
        addStud(a - (w - 1) / 2, b - (d - 1) / 2 + zOffset);
      }
    }
  };
  const addStudRowsBack = (rows: number) => {
    if (studStyle === 2) return;
    if (studStyle === 3) {
      addStud(0, -(d - rows) / 2);
      return;
    }
    for (let a = 0; a < w; a++) {
      for (let b = 0; b < rows; b++) {
        addStud(a - (w - 1) / 2, b - (d - 1) / 2);
      }
    }
  };

  /**
   * True hollow LEGO underside shell:
   * - Top plate (0.08 thick)
   * - 4 thin perimeter walls (0.10 thick)
   * - Underside hollow coupling tubes (ro=0.39, ri=0.29) for w>1 && d>1
   * - Underside inner pins (r=0.16) for 1xN or Nx1 bricks
   */
  const addShell = (hollowOverride = useHollowBricks) => {
    const wallT = 0.1;
    const topT = Math.min(0.085, Y * 0.35);
    const innerH = Y - topT;
    if (!hollowOverride || innerH < 0.08 || Math.min(W, D) < 0.35) {
      B(W, Y, D, 0, 0, 0);
      return;
    }

    // Top ceiling plate
    B(W, topT, D, 0, y - topT / 2, 0);

    // 4 perimeter walls (front, back, left, right)
    const wallCenterY = -topT / 2;
    for (const sgn of [-1, 1]) {
      B(W, innerH, wallT, 0, wallCenterY, sgn * (z - wallT / 2));
      B(wallT, innerH, Math.max(0.05, D - wallT * 2), sgn * (x - wallT / 2), wallCenterY, 0);
    }

    // Limit internal tube count on giant baseplates so geometry stays fast
    const maxInternal = 24;
    if (w > 1 && d > 1) {
      const totalTubes = (w - 1) * (d - 1);
      if (totalTubes <= maxInternal) {
        for (let a = 0; a < w - 1; a++) {
          for (let b = 0; b < d - 1; b++) {
            g.push(hollowTube(0.38, 0.28, innerH, a - (w - 2) / 2, wallCenterY, b - (d - 2) / 2, 10));
          }
        }
      } else {
        // Structural cross ribs on huge plates
        B(W - wallT * 2, innerH * 0.72, 0.12, 0, -y + innerH * 0.36, 0);
        B(0.12, innerH * 0.72, D - wallT * 2, 0, -y + innerH * 0.36, 0);
      }
    } else if (Math.max(w, d) > 1) {
      const len = Math.max(w, d);
      if (len - 1 <= maxInternal) {
        for (let a = 0; a < len - 1; a++) {
          const off = a - (len - 2) / 2;
          Cyl(0.16, 0.16, innerH, w > 1 ? off : 0, wallCenterY, w > 1 ? 0 : off, 8);
        }
      }
    }
  };

  const ramp = (pts: Array<[number, number]>, len: number, px = 0) => {
    const q = prism(pts, len);
    q.rotateY(-Math.PI / 2);
    q.translate(px, 0, 0);
    g.push(q);
  };

  switch (k) {
    case 'box':
      addShell();
      addStudGrid();
      break;
    case 'tile':
      addShell();
      break;
    case 'slope': {
      const top = d > 1 ? -z + 1 : -z + 0.35;
      if (useHollowBricks && d >= 2 && w >= 1 && Y > 0.5) {
        // Thin side walls + angled top plate + rear wall for genuine hollow slope
        const wallT = 0.1;
        const sidePts: Array<[number, number]> = [[-z, -y], [z, -y], [z, -y + 0.16], [top, y], [-z, y]];
        for (const sgn of [-1, 1]) {
          const sw = prism(sidePts, wallT);
          sw.rotateY(-Math.PI / 2);
          sw.translate(sgn * (x - wallT / 2), 0, 0);
          g.push(sw);
        }
        // Top angled roof cap (solid skin)
        const dx = z - top;
        const dy = y - (-y + 0.16);
        const slopeLen = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx);
        const cap = new THREE.BoxGeometry(W, 0.14, slopeLen);
        cap.rotateX(ang);
        cap.translate(0, (y + (-y + 0.16)) / 2 - 0.04, (top + z) / 2);
        g.push(cap);
        // Back wall & flat crest
        B(W, Y, wallT, 0, 0, -z + wallT / 2);
        B(W, 0.1, Math.max(0.1, top - (-z)), 0, y - 0.05, (-z + top) / 2);
        // Inner coupling tube for 2xN+ slopes
        if (w > 1 && d > 1) {
          g.push(hollowTube(0.36, 0.26, Y - 0.18, 0, -0.08, -z + 0.6, 10));
        }
      } else {
        ramp([[-z, -y], [z, -y], [z, -y + 0.16], [top, y], [-z, y]], W);
      }
      if (d > 1) addStudRowsBack(1);
      break;
    }
    case 'inv': {
      const top = d > 1 ? -z + 1 : -z + 0.35;
      ramp([[-z, y], [top, -y], [z, y]], W);
      B(W, Y, Math.min(1, D * 0.45), 0, 0, -z + Math.min(0.5, D * 0.225));
      addStudGrid();
      break;
    }
    case 'slopeCorner': {
      ramp([[-z, -y], [z, -y], [z, -y + 0.16], [-z + 0.6, y], [-z, y]], W * 0.55, -W * 0.225);
      const q = prism([[-x, -y], [x, -y], [x, -y + 0.16], [-x + 0.6, y], [-x, y]], D * 0.55);
      q.translate(0, 0, -D * 0.225);
      g.push(q);
      B(0.96, Y, 0.96, -x + 0.48, 0, -z + 0.48);
      if (studStyle !== 2) addStud(-x + 0.48, -z + 0.48);
      break;
    }
    case 'roofPeak':
      ramp([[-z, -y], [z, -y], [z, -y + 0.16], [0, y], [-z, -y + 0.16]], W);
      break;
    case 'awning':
      B(W, Y * 0.25, D * 0.35, 0, y - Y * 0.125, -z + D * 0.175);
      ramp([[-z + D * 0.2, y], [z, -y * 0.2], [z, -y * 0.45], [-z + D * 0.2, y - 0.28]], W);
      break;
    case 'round': {
      if (useHollowBricks && x >= 0.42 && Y > 0.2) {
        const wallT = Math.min(0.11, x * 0.26);
        const topT = Math.min(0.09, Y * 0.32);
        const innerH = Y - topT;
        g.push(hollowTube(x, x - wallT, innerH, 0, -topT / 2, 0, 20));
        Cyl(x, x, topT, 0, y - topT / 2, 0, 20);
        if (w >= 2) {
          g.push(hollowTube(0.38, 0.28, innerH, 0, -topT / 2, 0, 12));
        }
      } else {
        Cyl(x, x, Y, 0, 0, 0, 20);
      }
      addStudGrid();
      break;
    }
    case 'cone': {
      const rt = Math.max(0.14, x * 0.35);
      if (useHollowBricks && x >= 0.48 && Y > 0.35) {
        const wallT = Math.min(0.1, x * 0.22);
        const pts = [
          new THREE.Vector2(Math.max(0.08, x - wallT), -y),
          new THREE.Vector2(x, -y),
          new THREE.Vector2(rt, y),
          new THREE.Vector2(0.01, y),
          new THREE.Vector2(0.01, y - 0.12),
          new THREE.Vector2(Math.max(0.06, rt - wallT * 0.7), y - 0.12),
          new THREE.Vector2(Math.max(0.08, x - wallT), -y),
        ];
        const lathe = new THREE.LatheGeometry(pts, 20);
        lathe.computeVertexNormals();
        g.push(lathe);
      } else {
        Cyl(rt, x, Y, 0, 0, 0, 20);
      }
      if (studStyle !== 2) addStud(0, 0);
      break;
    }
    case 'pyr': {
      const q = new THREE.ConeGeometry(Math.min(x, z) * Math.SQRT2, Y, 4);
      q.rotateY(Math.PI / 4);
      g.push(q);
      break;
    }
    case 'dome': {
      const r = Math.min(x, z);
      const q = new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      q.scale(x / r, Y / r, z / r);
      q.translate(0, -y, 0);
      g.push(q);
      if (useHollowBricks && x >= 0.8) {
        g.push(hollowTube(x, x - 0.12, 0.08, 0, -y + 0.04, 0, 20));
      } else {
        Cyl(x, x, 0.08, 0, -y + 0.04, 0, 20);
      }
      break;
    }
    case 'halfDome': {
      const q = new THREE.SphereGeometry(x, 18, 10, 0, Math.PI, 0, Math.PI / 2);
      q.scale(1, Y / x, z / x);
      q.rotateY(Math.PI);
      q.translate(0, -y, z * 0.5);
      g.push(q);
      break;
    }
    case 'arch':
      g.push(
        prism(
          [[-x, -y], [x, -y], [x, y], [-x, y]],
          D,
          (p) => {
            const halfSpan = Math.min(x * 0.62, Math.max(0.75, x - 0.55));
            p.moveTo(-halfSpan, -y + 0.002);
            p.lineTo(halfSpan, -y + 0.002);
            p.absellipse(0, -y + 0.002, halfSpan, Y * 0.72, 0, Math.PI, false, 0);
          }
        )
      );
      addStudGrid();
      break;
    case 'wedge': {
      const q = prism([[-x, -z], [x, -z], [-x, z]], Y);
      q.rotateX(Math.PI / 2);
      g.push(q);
      break;
    }
    case 'stairs':
      for (let j = 0; j < d; j++) {
        const sh = (Y * (j + 1)) / d;
        B(W, sh, 1, 0, -y + sh / 2, (d - 1) / 2 - j);
      }
      break;
    case 'cornerStairs':
      for (let j = 0; j < 3; j++) {
        const sh = (Y * (j + 1)) / 3;
        const len = W - j * (W / 3);
        B(len, sh, len, -x + len / 2, -y + sh / 2, -z + len / 2);
      }
      break;
    case 'fence':
      B(W, 0.2, D * 0.65, 0, y - 0.14);
      B(W, 0.2, D * 0.65, 0, -y + 0.18);
      for (let a = 0; a < w; a++) B(0.24, Y, 0.24, a - (w - 1) / 2);
      addStudGrid();
      break;
    case 'corner':
      B(W, Y, 0.97, 0, 0, -z + 0.485);
      B(0.97, Y, D - 0.97, -x + 0.485, 0, -z + 0.97 + (D - 0.97) / 2);
      if (studStyle !== 2) {
        addStud(-x + 0.485, -z + 0.485);
        addStud(x - 0.485, -z + 0.485);
        addStud(-x + 0.485, z - 0.485);
      }
      break;
    case 'win':
    case 'door':
      for (const sgn of [-1, 1]) B(0.32, Y, D, sgn * (x - 0.16));
      B(W - 0.64, 0.28, D, 0, y - 0.14);
      if (k === 'win') {
        B(W - 0.64, 0.26, D, 0, -y + 0.13);
        B(0.14, Y - 0.52, 0.22);
        B(W - 0.64, 0.14, 0.22);
      } else {
        B(W - 0.64, Y - 0.28, 0.22, 0, -0.14, -0.16);
        Cyl(0.11, 0.11, 0.26, x - 0.72, -0.1, 0.05);
      }
      addStudGrid();
      break;
    case 'grille':
      for (let a = 0; a < 5; a++) B(W, Y, 0.1, 0, 0, (a - 2) * (D / 5));
      break;
    case 'flower':
      Cyl(0.09, 0.1, Y * 0.85, 0, -Y * 0.07);
      for (let a = 0; a < 6; a++) {
        Cyl(0.22, 0.2, 0.14, Math.cos(a * 1.0472) * 0.28, y - 0.1, Math.sin(a * 1.0472) * 0.28);
      }
      Cyl(0.16, 0.16, 0.24, 0, y - 0.06);
      break;
    case 'antenna':
      Cyl(0.28, 0.42, 0.34, 0, -y + 0.17);
      Cyl(0.06, 0.09, Y - 0.3, 0, 0.08);
      Cyl(0.16, 0.16, 0.2, 0, y - 0.1);
      break;
    case 'wheel': {
      const tireR = Math.min(y - 0.22, x - 0.05);
      const q = new THREE.TorusGeometry(tireR, 0.24, 10, 20);
      g.push(q);
      const hub = new THREE.CylinderGeometry(tireR * 0.36, tireR * 0.36, 0.36, 12);
      hub.rotateX(Math.PI / 2);
      g.push(hub);
      B(tireR * 1.6, 0.16, 0.24);
      B(0.16, tireR * 1.6, 0.24);
      break;
    }
    case 'flag':
      Cyl(0.08, 0.09, Y, -x + 0.22);
      B(W - 0.38, Math.min(1.4, Y * 0.32), 0.1, 0.15, y - Math.min(0.8, Y * 0.18));
      break;
    case 'technic': {
      const sh = new THREE.Shape([
        new THREE.Vector2(-x, -y),
        new THREE.Vector2(x, -y),
        new THREE.Vector2(x, y),
        new THREE.Vector2(-x, y),
      ]);
      for (let a = 0; a < Math.max(1, w - 1); a++) {
        const hp = new THREE.Path();
        hp.absarc(a - (Math.max(2, w) - 2) / 2, 0, 0.29, 0, Math.PI * 2, true);
        sh.holes.push(hp);
      }
      const q = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false });
      q.translate(0, 0, -z);
      q.computeVertexNormals();
      g.push(q);
      addStudGrid();
      break;
    }
    case 'curve': {
      const pts: Array<[number, number]> = [[-z, -y], [z, -y], [z, -y + 0.14]];
      for (let i = 1; i <= 10; i++) {
        const t = (i / 10) * (Math.PI / 2);
        pts.push([z - (2 * z - 0.85) * Math.sin(t), -y + 0.14 + (Y - 0.14) * Math.pow(1 - Math.cos(t), 0.65)]);
      }
      pts.push([-z, y]);
      ramp(pts, W);
      addStudRowsBack(1);
      break;
    }
    case 'invCurve': {
      const pts: Array<[number, number]> = [[-z, y], [z, y], [z, y - 0.14]];
      for (let i = 1; i <= 10; i++) {
        const t = (i / 10) * (Math.PI / 2);
        pts.push([z - (2 * z - 0.85) * Math.sin(t), y - 0.14 - (Y - 0.14) * Math.pow(1 - Math.cos(t), 0.65)]);
      }
      pts.push([-z, -y]);
      ramp(pts, W);
      addStudGrid();
      break;
    }
    case 'pipeElbow': {
      const q = new THREE.TorusGeometry(x * 0.72, Math.min(x, z) * 0.28, 10, 16, Math.PI / 2);
      q.translate(-x * 0.72, -y * 0.5, 0);
      g.push(q);
      break;
    }
    case 'hex':
      Cyl(x, x, Y, 0, 0, 0, 6);
      addStudGrid();
      break;
    case 'oct':
      Cyl(x, x, Y, 0, 0, 0, 8);
      addStudGrid();
      break;
    case 'star':
    case 'heart':
    case 'gear': {
      const n = k === 'star' ? 10 : k === 'gear' ? 28 : 30;
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        if (k === 'heart') {
          pts.push([
            Math.pow(Math.sin(t), 3) * x,
            ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17) * z,
          ]);
        } else {
          const rad = k === 'star' ? (i % 2 ? 0.44 : 1) : i % 4 < 2 ? 1 : 0.74;
          pts.push([Math.sin(t) * rad * x, Math.cos(t) * rad * z]);
        }
      }
      const q = prism(pts, Y);
      q.rotateX(-Math.PI / 2);
      g.push(q);
      break;
    }
    case 'chimney':
      for (const sgn of [-1, 1]) {
        B(0.26, Y, D, sgn * (x - 0.13));
        B(W - 0.52, Y, 0.26, 0, 0, sgn * (z - 0.13));
      }
      break;
    case 'tree':
      Cyl(0.22, 0.28, Y * 0.28, 0, -y + Y * 0.14);
      for (let i = 0; i < 3; i++) {
        Cyl(0.02, 1.0 - i * 0.2, Y * 0.34, 0, -y + Y * (0.38 + i * 0.2));
      }
      break;
    case 'palm':
      Cyl(0.18, 0.3, Y * 0.78, 0, -y + Y * 0.39);
      for (let a = 0; a < 5; a++) {
        const q = new THREE.BoxGeometry(0.32, 0.1, 1.35);
        q.translate(0, 0, 0.65);
        q.rotateX(0.35);
        q.rotateY((a / 5) * Math.PI * 2);
        q.translate(0, y - 0.3, 0);
        g.push(q);
      }
      break;
    case 'bush':
    case 'rock':
      for (const [px, py, pz, r] of [
        [0, 0, 0, 0.68],
        [0.45, -0.1, 0.3, 0.48],
        [-0.45, -0.1, -0.2, 0.52],
      ]) {
        const q = k === 'rock' ? new THREE.DodecahedronGeometry(r, 0) : new THREE.SphereGeometry(r, 10, 7);
        q.translate(px, py, pz);
        g.push(q);
      }
      break;
    case 'cactus':
      Cyl(0.26, 0.28, Y, 0, 0, 0, 10);
      Cyl(0.18, 0.18, Y * 0.4, 0.34, 0.15, 0, 8);
      B(0.36, 0.22, 0.22, 0.18, -0.22);
      Cyl(0.16, 0.16, Y * 0.3, -0.34, 0.38, 0, 8);
      B(0.34, 0.2, 0.2, -0.18, 0.08);
      break;
    case 'table':
    case 'chair': {
      const topY = k === 'table' ? y - 0.12 : -y + Y * 0.46;
      B(W, 0.22, D, 0, topY);
      const legH = topY + y;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          B(0.22, legH, 0.22, sx * (x - 0.2), -y + legH / 2, sz * (z - 0.2));
        }
      }
      if (k === 'chair') B(W, Y * 0.54, 0.22, 0, y - Y * 0.27, -z + 0.11);
      break;
    }
    case 'bed':
      B(W, Y * 0.35, D, 0, -y + Y * 0.25);
      B(W, Y, 0.24, 0, 0, -z + 0.12);
      B(W - 0.35, Y * 0.22, 0.72, 0, -y + Y * 0.53, -z + 0.64);
      B(W, Y * 0.18, D * 0.62, 0, -y + Y * 0.5, D * 0.16);
      break;
    case 'bench':
      B(W, 0.2, D, 0, -0.05);
      for (const sgn of [-1, 1]) B(0.2, Y * 0.48, D * 0.8, sgn * (x - 0.22), -y + Y * 0.24);
      B(W, Y * 0.44, 0.16, 0, Y * 0.22, -z + 0.1);
      break;
    case 'sofa':
      B(W, Y * 0.44, D, 0, -y + Y * 0.22);
      B(W, Y * 0.56, D * 0.26, 0, y - Y * 0.28, -z + D * 0.13);
      for (const sgn of [-1, 1]) B(W * 0.14, Y * 0.35, D, sgn * (x - W * 0.07), -y + Y * 0.58);
      break;
    case 'shelf':
      for (const sgn of [-1, 1]) B(0.16, Y, D, sgn * (x - 0.08));
      for (let j = 0; j < 4; j++) B(W, 0.14, D, 0, -y + 0.07 + (j * (Y - 0.14)) / 3);
      break;
    case 'books':
      for (let i = 0; i < 4; i++) {
        const bh = Y * (0.72 + ((i * 3) % 3) * 0.12);
        B(W * 0.21, bh, D * 0.82, -x + W * (0.14 + i * 0.23), -y + bh / 2);
      }
      break;
    case 'tv':
      B(W * 0.35, 0.18, D * 0.8, 0, -y + 0.09);
      B(0.2, Y * 0.24, 0.2, 0, -y + Y * 0.2);
      B(W, Y * 0.72, D * 0.3, 0, y - Y * 0.36);
      break;
    case 'lamp':
      Cyl(0.28, 0.42, 0.34, 0, -y + 0.17);
      Cyl(0.08, 0.11, Y - 0.75, 0, -0.1);
      {
        const q = new THREE.SphereGeometry(0.42, 14, 10);
        q.translate(0, y - 0.42, 0);
        g.push(q);
      }
      break;
    case 'cross':
      B(W, Y, D / 3);
      B(W / 3, Y, D / 3, 0, 0, D / 3);
      B(W / 3, Y, D / 3, 0, 0, -D / 3);
      break;
    case 'tee':
      B(W, Y, D / 2, 0, 0, -D / 4);
      B(W / 3, Y, D / 2, 0, 0, D / 4);
      break;
    case 'ushape':
      B(W, Y, D / 3, 0, 0, -D / 3);
      for (const sgn of [-1, 1]) B(W / 3, Y, (D * 2) / 3, (sgn * W) / 3, 0, D / 6);
      break;
    case 'frame':
      for (const sgn of [-1, 1]) {
        B(W, 0.22, D, 0, sgn * (y - 0.11));
        B(0.22, Y - 0.44, D, sgn * (x - 0.11));
      }
      break;
    case 'beam':
      for (const sgn of [-1, 1]) B(W, Y / 5, D, 0, sgn * (y - Y / 10));
      B(W, Y * 0.6, D / 4);
      break;
    case 'ladder':
      for (const sgn of [-1, 1]) B(0.15, Y, 0.15, sgn * (x - 0.12));
      for (let j = 0; j < Math.floor(h / 2); j++) B(W - 0.24, 0.1, 0.1, 0, -y + 0.35 + j * 0.78);
      break;
    case 'balcony':
      B(W, 0.24, D, 0, -y + 0.12);
      B(W, 0.2, 0.2, 0, y - 0.1, z - 0.1);
      for (let a = 0; a < w; a++) B(0.16, Y - 0.24, 0.16, -x + 0.25 + a * ((W - 0.5) / Math.max(1, w - 1)), 0, z - 0.1);
      break;
    case 'bridge':
      B(W, Y * 0.3, D, 0, y - Y * 0.15);
      for (const sgn of [-1, 1]) B(W * 0.18, Y * 0.7, D, sgn * (x - W * 0.09), -y + Y * 0.35);
      break;
    case 'sphere': {
      const q = new THREE.SphereGeometry(1, 20, 14);
      q.scale(x, y, z);
      g.push(q);
      break;
    }
    case 'halfSphere': {
      const q = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
      q.scale(x, Y, z);
      q.translate(0, -y, 0);
      g.push(q);
      Cyl(x, x, 0.06, 0, -y + 0.03, 0, 20);
      break;
    }
    case 'capsule': {
      const r = Math.min(x, z);
      const q = new THREE.CapsuleGeometry(r, Math.max(0.1, Y - r * 2), 6, 14);
      g.push(q);
      break;
    }
    case 'torusKnot': {
      const r = Math.min(x, y, z) * 0.55;
      const q = new THREE.TorusKnotGeometry(r, r * 0.28, 36, 8);
      g.push(q);
      break;
    }
    case 'gem': {
      const q = new THREE.OctahedronGeometry(1, 0);
      q.scale(x, y, z);
      g.push(q);
      break;
    }
    case 'ring': {
      const tubeR = Math.max(0.16, y * 0.9);
      const q = new THREE.TorusGeometry(x - tubeR, tubeR, 10, 24);
      q.rotateX(Math.PI / 2);
      g.push(q);
      break;
    }
    case 'post':
      Cyl(0.16, 0.16, Y);
      Cyl(0.3, 0.3, 0.18, 0, y - 0.09);
      Cyl(0.36, 0.36, 0.18, 0, -y + 0.09);
      break;
    case 'goblet':
      Cyl(x, x * 0.28, Y * 0.44, 0, Y * 0.28);
      Cyl(x * 0.16, x * 0.16, Y * 0.44, 0, -Y * 0.12);
      Cyl(x * 0.58, x * 0.72, Y * 0.12, 0, -y + Y * 0.06);
      break;
    case 'vase': {
      const pts = [
        new THREE.Vector2(0.01, -y),
        new THREE.Vector2(x * 0.55, -y),
        new THREE.Vector2(x * 0.95, -y * 0.2),
        new THREE.Vector2(x * 0.48, y * 0.45),
        new THREE.Vector2(x * 0.65, y),
        new THREE.Vector2(x * 0.42, y),
        new THREE.Vector2(x * 0.35, y * 0.5),
      ];
      const q = new THREE.LatheGeometry(pts, 16);
      q.computeVertexNormals();
      g.push(q);
      break;
    }
    case 'steps2':
      for (let j = 0; j < 3; j++) {
        B(W - (j * W) / 4, Y / 3, D - (j * D) / 4, 0, -y + Y / 6 + (j * Y) / 3);
      }
      break;
    case 'lshape':
      B(W / 2, Y, D, -W / 4);
      B(W / 2, Y, D / 2, W / 4, 0, D / 4);
      break;
    case 'zshape':
      B((W * 2) / 3, Y, D / 2, -W / 6, 0, -D / 4);
      B((W * 2) / 3, Y, D / 2, W / 6, 0, D / 4);
      break;
    case 'tube':
      g.push(hollowTube(x, x * 0.65, Y, 0, 0, 0, 20));
      break;
    case 'shroom':
      Cyl(x * 0.3, x * 0.42, Y * 0.6, 0, -Y * 0.2);
      Cyl(x * 0.14, x, Y * 0.4, 0, Y * 0.3, 0, 16);
      break;
    case 'crown':
      Cyl(x, x, Y * 0.42, 0, -Y * 0.29);
      for (let j = 0; j < 6; j++) {
        Cyl(
          0.03,
          0.2,
          Y * 0.58,
          Math.cos(j * 1.0472) * (x - 0.2),
          Y * 0.21,
          Math.sin(j * 1.0472) * (x - 0.2),
          8
        );
      }
      break;
    case 'pillar':
      B(W, 0.28, D, 0, -y + 0.14);
      B(W, 0.28, D, 0, y - 0.14);
      Cyl(x * 0.66, x * 0.72, Y - 0.56, 0, 0, 0, 14);
      break;
    case 'fountain':
      g.push(hollowTube(x, x * 0.82, Y * 0.32, 0, -y + Y * 0.16, 0, 18));
      Cyl(x * 0.84, x * 0.84, 0.14, 0, -y + 0.07, 0, 18);
      Cyl(x * 0.18, x * 0.28, Y * 0.65, 0, -y + Y * 0.4, 0, 12);
      Cyl(x * 0.48, x * 0.15, Y * 0.18, 0, y - Y * 0.25, 0, 14);
      Cyl(x * 0.1, x * 0.1, Y * 0.18, 0, y - Y * 0.09, 0, 10);
      break;
    case 'barrel': {
      const pts = [
        new THREE.Vector2(0.01, -y),
        new THREE.Vector2(x * 0.72, -y),
        new THREE.Vector2(x * 0.96, -y * 0.25),
        new THREE.Vector2(x * 0.96, y * 0.25),
        new THREE.Vector2(x * 0.72, y),
        new THREE.Vector2(0.01, y),
      ];
      const q = new THREE.LatheGeometry(pts, 16);
      q.computeVertexNormals();
      g.push(q);
      break;
    }
    case 'crate':
      B(W * 0.92, Y * 0.92, D * 0.92);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) B(0.24, Y, 0.24, sx * (x - 0.12), 0, sz * (z - 0.12));
        B(W, 0.22, D, 0, sx * (y - 0.11));
      }
      break;
    case 'sign':
      Cyl(0.1, 0.1, Y * 0.75, 0, -y + Y * 0.375);
      B(W, Y * 0.42, D * 0.45, 0, y - Y * 0.21);
      break;
    case 'windmill':
      Cyl(x * 0.28, x * 0.28, 0.36, 0, 0, 0, 12);
      for (let i = 0; i < 4; i++) {
        const q = new THREE.BoxGeometry(0.42, y * 1.15, 0.08);
        q.translate(0, y * 0.56, 0.18);
        q.rotateZ((i * Math.PI) / 2);
        g.push(q);
      }
      break;
    case 'statue':
      B(W, Y * 0.25, D, 0, -y + Y * 0.125);
      Cyl(x * 0.42, x * 0.5, Y * 0.45, 0, -y + Y * 0.47, 0, 12);
      {
        const head = new THREE.SphereGeometry(x * 0.35, 12, 10);
        head.translate(0, y - Y * 0.22, 0);
        g.push(head);
      }
      break;
    default:
      addShell();
      addStudGrid();
      break;
  }

  const merged = mergeParts(g);
  geometryCache.set(key, merged);
  return merged;
}

export function getShapeEdges(shapeIndex: number, studStyle: StudStyle = 0): THREE.EdgesGeometry {
  const safeIdx = Math.max(0, Math.min(SHAPES.length - 1, shapeIndex));
  const hollowFlag = useHollowBricks ? 1 : 0;
  const key = `${safeIdx}_${studStyle}_${hollowFlag}`;
  const existing = edgesCache.get(key);
  if (existing) return existing;
  const edges = new THREE.EdgesGeometry(getShapeGeometry(safeIdx, studStyle), 28);
  edgesCache.set(key, edges);
  return edges;
}

export function disposeAllGeometries(): void {
  geometryCache.forEach((g) => g.dispose());
  edgesCache.forEach((e) => e.dispose());
  geometryCache.clear();
  edgesCache.clear();
}
