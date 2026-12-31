import { findShapeIndex, TEXTURES } from './catalog';
import { createRng } from './noise';
import type { BlockData, StructureKind, StructureOptions } from './types';

export const STRUCTURE_KINDS: ReadonlyArray<{ id: StructureKind; label: string; desc: string }> = [
  { id: 'castle', label: 'Castelo', desc: 'Muralhas, torres, ameias e torre central' },
  { id: 'fort', label: 'Fortaleza', desc: 'Bastião fortificado compacto com pátio' },
  { id: 'house', label: 'Casa', desc: 'Casa aconchegante com telhado e chaminé' },
  { id: 'tower', label: 'Torre', desc: 'Torre de vigia alta com topo em cone' },
  { id: 'temple', label: 'Templo', desc: 'Templo escalonado com colunas clássicas' },
  { id: 'village', label: 'Vila', desc: 'Conjunto de casas e praça central' },
];

export const STRUCTURE_PALETTES: ReadonlyArray<{
  name: string;
  wall: string;
  trim: string;
  roof: string;
  wood: string;
  texWall: string;
  texRoof: string;
}> = [
  { name: 'Pedra Clássica', wall: '#b8c0cc', trim: '#64748b', roof: '#c92a2a', wood: '#7c4c24', texWall: 'Pedra talhada', texRoof: 'Telha' },
  { name: 'Areia Real', wall: '#ebd29b', trim: '#c7a461', roof: '#0077b6', wood: '#8d5524', texWall: 'Areia', texRoof: 'Azulejo' },
  { name: 'Obsidiana', wall: '#323642', trim: '#1d1f28', roof: '#7b2cbf', wood: '#4a3525', texWall: 'Basalto', texRoof: 'Ardósia' },
  { name: 'Mármore Branco', wall: '#eef2f6', trim: '#cbd5e1', roof: '#ffc629', wood: '#9c7852', texWall: 'Mármore', texRoof: 'Ouro' },
  { name: 'Tijolo Vermelho', wall: '#b85042', trim: '#e7e8d1', roof: '#34495e', wood: '#6e472c', texWall: 'Tijolo', texRoof: 'Ardósia' },
  { name: 'Floresta Élfica', wall: '#d9cbb3', trim: '#6b8c42', roof: '#2b9348', wood: '#5c3c24', texWall: 'Reboco', texRoof: 'Folhas' },
  { name: 'Gelo Ártico', wall: '#cce8f4', trim: '#82c8e5', roof: '#1d4ed8', wood: '#6b7280', texWall: 'Geleira', texRoof: 'Gelo' },
  { name: 'Terracota', wall: '#c46f4a', trim: '#f1e3c6', roof: '#8d3b27', wood: '#6e4326', texWall: 'Terracota', texRoof: 'Telha' },
  { name: 'Ouro Imperial', wall: '#f4e4bc', trim: '#d4af37', roof: '#991b1b', wood: '#704214', texWall: 'Quartzo', texRoof: 'Telha' },
  { name: 'Noite Neon', wall: '#1f2438', trim: '#06b6d4', roof: '#ec4899', wood: '#334155', texWall: 'Carbono', texRoof: 'Neon' },
  { name: 'Vila Alpina', wall: '#f2f1ed', trim: '#5c3a21', roof: '#6b4226', wood: '#8d5524', texWall: 'Gesso', texRoof: 'Madeira escura' },
  { name: 'Esmeralda', wall: '#b9d8c2', trim: '#2d6a4f', roof: '#1b4332', wood: '#6c4f3d', texWall: 'Mármore verde', texRoof: 'Folhas' },
  { name: 'Vulcão', wall: '#3c3438', trim: '#592920', roof: '#e85d04', wood: '#2c221e', texWall: 'Basalto', texRoof: 'Lava' },
  { name: 'Cerejeira', wall: '#f7eceb', trim: '#d48ea0', roof: '#f472b6', wood: '#6b423f', texWall: 'Gesso', texRoof: 'Telha' },
  { name: 'Solano', wall: '#f3d8a3', trim: '#c98a3b', roof: '#d97706', wood: '#784824', texWall: 'Adobe', texRoof: 'Palha' },
  { name: 'Naval', wall: '#dbe4ee', trim: '#1d3557', roof: '#0077b6', wood: '#6b4f3a', texWall: 'Tijolo branco', texRoof: 'Azulejo' },
  { name: 'Cobre Antigo', wall: '#8f99a3', trim: '#4b5563', roof: '#2a9d8f', wood: '#5c4033', texWall: 'Concreto', texRoof: 'Cobre' },
  { name: 'Ametista', wall: '#d8cef0', trim: '#6d28d9', roof: '#4c1d95', wood: '#4a3052', texWall: 'Quartzo', texRoof: 'Cristal' },
  { name: 'Bambu Zen', wall: '#e8dfc2', trim: '#659930', roof: '#374151', wood: '#78b03c', texWall: 'Bambu', texRoof: 'Ardósia' },
  { name: 'Rosa Real', wall: '#e8cfd4', trim: '#b5838d', roof: '#6d6875', wood: '#5c4448', texWall: 'Mármore rosa', texRoof: 'Ardósia' },
  { name: 'Medieval', wall: '#949aa3', trim: '#495057', roof: '#7f1d1d', wood: '#5e3c23', texWall: 'Tijolo antigo', texRoof: 'Telha' },
  { name: 'Turquesa', wall: '#d2f0ed', trim: '#0d9488', roof: '#134e4a', wood: '#735036', texWall: 'Gesso', texRoof: 'Azulejo' },
  { name: 'Bronze', wall: '#a89f91', trim: '#92623a', roof: '#3f3f46', wood: '#5a3b22', texWall: 'Granito', texRoof: 'Bronze' },
  { name: 'Safira', wall: '#d9e6f7', trim: '#1e3a8a', roof: '#2563eb', wood: '#475569', texWall: 'Mármore', texRoof: 'Safira' },
];

const tIdx = (name: string) => {
  const i = TEXTURES.findIndex((t) => t.name === name);
  return i === -1 ? 0 : i;
};

/**
 * Generates a procedural LEGO structure centered around local (0,0,0).
 * Adapted from wbs58 in world_block_v63.
 */
export function buildProceduralStructure(opts: StructureOptions): BlockData[] {
  const rng = createRng(opts.seed || 777);
  const pal = STRUCTURE_PALETTES[Math.abs(opts.paletteIdx) % STRUCTURE_PALETTES.length];
  const sz = Math.max(1, Math.min(5, Math.round(opts.size)));
  const raw: BlockData[] = [];

  const tw = tIdx(pal.texWall);
  const tr = tIdx(pal.texRoof);
  const tWood = tIdx('Madeira');
  const tGlass = tIdx('Vidro');
  const tLantern = tIdx('Lanterna');
  const tWater = tIdx('Água clara');

  const b2 = findShapeIndex('Bloco 2x2');
  const b1 = findShapeIndex('Bloco 1x1');
  const c2 = findShapeIndex('Cilindro 2x2');
  const cone2 = findShapeIndex('Cone 2x2');
  const cone3 = findShapeIndex('Cone 3x3');
  const pillar = findShapeIndex('Coluna clássica');
  const flag = findShapeIndex('Bandeira');
  const win = findShapeIndex('Janela 4x1');
  const door = findShapeIndex('Porta 4x1');
  const p2 = findShapeIndex('Placa 2x2');

  const push = (s: number, c: string, t: number, x: number, y: number, z: number, yaw = 0) => {
    if (opts.ruin && y >= 6 && rng() < 0.24) return;
    raw.push({ s, c, t, x, y, z, yaw, tilt: 0, e: 0 });
  };

  const buildHouseAt = (ox: number, oz: number, hw: number, hd: number, hh: number) => {
    for (let x = 0; x < hw; x += 2) {
      for (let z = 0; z < hd; z += 2) {
        push(p2, pal.trim, tw, ox + x, 0, oz + z);
      }
    }
    for (let lv = 0; lv < hh; lv++) {
      const y = 1 + lv * 3;
      for (let x = 0; x < hw; x += 2) {
        for (let z = 0; z < hd; z += 2) {
          const edgeX = x === 0 || x >= hw - 2;
          const edgeZ = z === 0 || z >= hd - 2;
          if (!edgeX && !edgeZ) continue;
          const isDoorSpot = z >= hd - 2 && x === Math.floor(hw / 4) * 2 && lv < 2;
          const isWinSpot = (x === 0 || x >= hw - 2) && lv === 1 && z === Math.floor(hd / 4) * 2;
          if (isDoorSpot) continue;
          if (isWinSpot) {
            push(b2, '#38bdf8', tGlass, ox + x, y, oz + z);
            continue;
          }
          const isCorner = edgeX && edgeZ;
          push(b2, isCorner ? pal.trim : pal.wall, tw, ox + x, y, oz + z);
        }
      }
    }
    // Roof pyramid
    const roofY = 1 + hh * 3;
    const layers = Math.min(3, Math.ceil(Math.min(hw, hd) / 4));
    for (let l = 0; l < layers; l++) {
      for (let x = l * 2; x < hw - l * 2; x += 2) {
        for (let z = l * 2; z < hd - l * 2; z += 2) {
          push(b2, pal.roof, tr, ox + x, roofY + l * 3, oz + z);
        }
      }
    }
    push(b2, pal.trim, tw, ox + Math.max(0, hw - 4), roofY + 3, oz + 2);
    push(door, pal.wood, tWood, ox + Math.floor(hw / 4) * 2, 1, oz + hd - 1, 0);
  };

  if (opts.kind === 'house') {
    const hw = 6 + sz * 2;
    const hd = 6 + (sz >= 3 ? 2 : 0);
    buildHouseAt(0, 0, hw, hd, 2 + Math.min(2, Math.floor(sz / 2)));
  } else if (opts.kind === 'tower') {
    const rad = sz >= 4 ? 4 : 2;
    const hLevels = 5 + sz * 2;
    for (let lv = 0; lv < hLevels; lv++) {
      const y = lv * 3;
      for (let x = 0; x <= rad * 2; x += 2) {
        for (let z = 0; z <= rad * 2; z += 2) {
          const edge = x === 0 || z === 0 || x === rad * 2 || z === rad * 2;
          if (!edge && lv > 0) continue;
          const isWin = lv % 3 === 2 && x === rad && (z === 0 || z === rad * 2);
          push(b2, isWin ? '#ffe082' : (lv % 2 === 0 ? pal.wall : pal.trim), isWin ? tLantern : tw, x, y, z);
        }
      }
    }
    const topY = hLevels * 3;
    push(rad >= 4 ? cone3 : cone2, pal.roof, tr, rad - (rad >= 4 ? 1 : 0), topY, rad - (rad >= 4 ? 1 : 0));
    push(flag, '#ffc629', tIdx('Liso'), 0, topY, 0);
  } else if (opts.kind === 'temple') {
    const tiers = 2 + Math.min(3, sz);
    const span = tiers * 4 + 4;
    for (let t = 0; t < tiers; t++) {
      const inset = t * 2;
      const y = t * 3;
      for (let x = inset; x < span - inset; x += 2) {
        for (let z = inset; z < span - inset; z += 2) {
          const edge = x === inset || x >= span - inset - 2 || z === inset || z >= span - inset - 2;
          if (!edge && t < tiers - 1) continue;
          push(b2, t % 2 === 0 ? pal.wall : pal.trim, tw, x, y, z);
        }
      }
    }
    const topY = tiers * 3;
    const mid = Math.floor(span / 4) * 2;
    for (const dx of [-2, 2]) {
      for (const dz of [-2, 2]) {
        push(pillar, pal.wall, tw, mid + dx, topY, mid + dz);
      }
    }
    push(cone3, pal.roof, tr, mid - 1, topY + 18, mid - 1);
  } else if (opts.kind === 'village') {
    const count = 2 + Math.min(3, sz);
    for (let i = 0; i < count; i++) {
      const ox = (i % 2) * 12;
      const oz = Math.floor(i / 2) * 12;
      buildHouseAt(ox, oz, 8, 8, 2 + (i % 2));
    }
    // Small central lantern post
    push(c2, pal.trim, tw, 9, 0, 9);
    push(b1, '#ffe082', tLantern, 9, 3, 9);
  } else {
    // castle or fort
    const span = opts.kind === 'castle' ? 12 + sz * 4 : 10 + sz * 2;
    const wallH = opts.kind === 'castle' ? 4 + Math.min(3, sz) : 3 + Math.min(2, sz);

    // Optional moat ring
    if (opts.moat) {
      for (let x = -2; x <= span; x += 2) {
        push(p2, '#0ea5e9', tWater, x, 0, -2);
        push(p2, '#0ea5e9', tWater, x, 0, span);
      }
      for (let z = 0; z < span; z += 2) {
        push(p2, '#0ea5e9', tWater, -2, 0, z);
        push(p2, '#0ea5e9', tWater, span, 0, z);
      }
    }

    // Perimeter walls
    for (let lv = 0; lv < wallH; lv++) {
      const y = lv * 3;
      for (let x = 0; x < span; x += 2) {
        for (let z = 0; z < span; z += 2) {
          const onWall = x === 0 || z === 0 || x >= span - 2 || z >= span - 2;
          if (!onWall) continue;
          const gate = z >= span - 2 && Math.abs(x - span / 2) <= 2 && lv < 2;
          if (gate) continue;
          push(b2, pal.wall, tw, x, y, z);
        }
      }
    }
    // Crenellations
    for (let x = 0; x < span; x += 4) {
      push(b1, pal.trim, tw, x, wallH * 3, 0);
      push(b1, pal.trim, tw, x, wallH * 3, span - 2);
    }
    for (let z = 0; z < span; z += 4) {
      push(b1, pal.trim, tw, 0, wallH * 3, z);
      push(b1, pal.trim, tw, span - 2, wallH * 3, z);
    }

    // 4 Corner towers
    const corners: Array<[number, number]> = [
      [0, 0],
      [span - 2, 0],
      [0, span - 2],
      [span - 2, span - 2],
    ];
    for (const [cx, cz] of corners) {
      for (let lv = 0; lv < wallH + 2; lv++) {
        push(c2, pal.trim, tw, cx, lv * 3, cz);
      }
      push(cone2, pal.roof, tr, cx, (wallH + 2) * 3, cz);
    }

    // Two flags anchored flush on the front stone wall battlements
    if (span >= 12) {
      push(flag, '#ffc629', tIdx('Liso'), 2, wallH * 3, span - 2);
      push(flag, '#ffc629', tIdx('Liso'), span - 4, wallH * 3, span - 2);
    }

    // Central keep (castle)
    if (opts.kind === 'castle') {
      const kOff = Math.floor(span / 4) * 2 - 2;
      for (let lv = 0; lv < wallH + 3; lv++) {
        for (let dx = 0; dx < 4; dx += 2) {
          for (let dz = 0; dz < 4; dz += 2) {
            push(b2, lv % 2 === 0 ? pal.wall : pal.trim, tw, kOff + dx, lv * 3, kOff + dz);
          }
        }
      }
      push(win, '#38bdf8', tGlass, kOff, 6, kOff + 4);
      push(cone3, pal.roof, tr, kOff, (wallH + 3) * 3, kOff);
    }
  }

  // Optional mirror + rotation transform
  const out = opts.mirror
    ? raw.concat(
        raw.map((b) => ({
          ...b,
          x: -b.x - 2,
          yaw: (4 - b.yaw) % 4,
        }))
      )
    : raw;

  if (opts.rot === 0) return out;
  return out.map((b) => {
    let rx = b.x;
    let rz = b.z;
    for (let r = 0; r < opts.rot; r++) {
      const tx = -rz;
      const tz = rx;
      rx = tx;
      rz = tz;
    }
    return { ...b, x: rx, z: rz, yaw: (b.yaw + opts.rot) % 4 };
  });
}
