import { findShapeIndex, MAX_HEIGHT_PLATES, TEXTURES } from './catalog';
import { createNoise } from './noise';
import type {
  BiomeId,
  BlockData,
  FloraPlacement,
  ProceduralPropKind,
  ProceduralWorldType,
  TreeSpecies,
  WorldGenConfig,
} from './types';
import { cellKey, gridDims } from './voxelMath';

export const DEFAULT_WORLD_GEN: WorldGenConfig = {
  seed: 4207,
  worldType: 'normal',
  biomePref: 'auto',
  terrainScale: 1.0,
  seaLevel: 12,
  caves: true,
  ravines: true,
  trees: true,
  structures: true,
  decor: true,
  floatingIslands: false,
  islandDensity: 0.45,
  islandSize: 1.0,
  islandClump: 0.35,
  floraStyle: '3d',
  floraDensity: 1.0,
};

export const WORLD_TYPES: ReadonlyArray<{
  id: ProceduralWorldType;
  label: string;
  desc: string;
}> = [
  { id: 'normal', label: 'Normal', desc: 'Colinas, rios, florestas e praias' },
  { id: 'islands', label: 'Ilhas', desc: 'Ilhas verdes cercadas por mar azul' },
  { id: 'archipelago', label: 'Arquipélago', desc: 'Muitas ilhotas e lagoas rasas' },
  { id: 'skyland', label: 'Ilhas no Céu', desc: 'Ilhas flutuantes com pontes de nuvem' },
  { id: 'amplified', label: 'Amplificado', desc: 'Montanhas altas e vales dramáticos' },
  { id: 'canyon', label: 'Cânions', desc: 'Platôs vermelhos e ravinas profundas' },
  { id: 'extreme', label: 'Extremo', desc: 'Picos nevados e abismos enormes' },
  { id: 'caves', label: 'Cavernoso', desc: 'Grutas e túneis subterrâneos ricos' },
  { id: 'ocean', label: 'Oceano', desc: 'Mar profundo com atóis tropicais' },
  { id: 'underworld', label: 'Submundo', desc: 'Rocha vulcânica, magma e cristais' },
  { id: 'flat', label: 'Plano Natural', desc: 'Planície suave ideal para vilas' },
];

export const BIOME_DEFS: ReadonlyArray<{
  id: Exclude<BiomeId, 'auto'>;
  label: string;
  topColor: string;
  subColor: string;
  stoneColor: string;
  topTex: string;
  subTex: string;
  trees: TreeSpecies[];
  treeChance: number;
  flowerChance: number;
}> = [
  { id: 'plains', label: 'Planície', topColor: '#5fa44e', subColor: '#8d5524', stoneColor: '#7c8591', topTex: 'Grama', subTex: 'Terra', trees: ['oak', 'birch'], treeChance: 0.025, flowerChance: 0.08 },
  { id: 'forest', label: 'Floresta', topColor: '#488d42', subColor: '#7c4c24', stoneColor: '#76808a', topTex: 'Grama', subTex: 'Terra', trees: ['oak', 'birch', 'pine'], treeChance: 0.095, flowerChance: 0.06 },
  { id: 'flower_forest', label: 'Floresta Florida', topColor: '#5eb051', subColor: '#8a572a', stoneColor: '#7e8792', topTex: 'Grama', subTex: 'Terra', trees: ['oak', 'cherry', 'birch'], treeChance: 0.075, flowerChance: 0.2 },
  { id: 'cherry_grove', label: 'Cerejeiras', topColor: '#72b55f', subColor: '#8e5c34', stoneColor: '#838b96', topTex: 'Grama', subTex: 'Terra', trees: ['cherry'], treeChance: 0.085, flowerChance: 0.16 },
  { id: 'autumn', label: 'Outono', topColor: '#9b8d3f', subColor: '#7c4a24', stoneColor: '#7d8086', topTex: 'Grama', subTex: 'Terra', trees: ['autumn', 'oak', 'birch'], treeChance: 0.085, flowerChance: 0.07 },
  { id: 'bamboo', label: 'Bambuzal', topColor: '#549c45', subColor: '#6f4b28', stoneColor: '#767f85', topTex: 'Musgo', subTex: 'Terra', trees: ['bamboo', 'jungle'], treeChance: 0.13, flowerChance: 0.05 },
  { id: 'jungle', label: 'Selva', topColor: '#36873b', subColor: '#684323', stoneColor: '#6f797e', topTex: 'Grama', subTex: 'Terra', trees: ['jungle', 'giant', 'palm'], treeChance: 0.11, flowerChance: 0.09 },
  { id: 'taiga', label: 'Taiga', topColor: '#487551', subColor: '#69472a', stoneColor: '#6c7580', topTex: 'Musgo', subTex: 'Terra', trees: ['pine', 'redwood'], treeChance: 0.095, flowerChance: 0.03 },
  { id: 'snowy_plains', label: 'Tundra Nevada', topColor: '#e9f0f7', subColor: '#8c99a8', stoneColor: '#788491', topTex: 'Neve', subTex: 'Pedra', trees: ['pine', 'petrified'], treeChance: 0.04, flowerChance: 0.0 },
  { id: 'swamp', label: 'Pântano', topColor: '#566d3f', subColor: '#5d4a30', stoneColor: '#69706a', topTex: 'Musgo', subTex: 'Terra', trees: ['oak', 'dead', 'mushroom'], treeChance: 0.07, flowerChance: 0.05 },
  { id: 'mushroom_island', label: 'Cogumelos', topColor: '#7b688a', subColor: '#725d4c', stoneColor: '#706e7a', topTex: 'Musgo', subTex: 'Terra', trees: ['mushroom'], treeChance: 0.09, flowerChance: 0.04 },
  { id: 'savanna', label: 'Savana', topColor: '#a89a45', subColor: '#916336', stoneColor: '#847f75', topTex: 'Grama', subTex: 'Terra', trees: ['acacia', 'baobab'], treeChance: 0.045, flowerChance: 0.04 },
  { id: 'desert', label: 'Deserto', topColor: '#e6c982', subColor: '#d4b26a', stoneColor: '#a89570', topTex: 'Areia', subTex: 'Areia', trees: ['palm', 'dead'], treeChance: 0.015, flowerChance: 0.0 },
  { id: 'badlands', label: 'Terracota', topColor: '#c46f4a', subColor: '#9e4c32', stoneColor: '#784134', topTex: 'Terracota', subTex: 'Adobe', trees: ['dead', 'acacia'], treeChance: 0.012, flowerChance: 0.0 },
  { id: 'beach', label: 'Praia', topColor: '#ebd498', subColor: '#d5bd82', stoneColor: '#8f969e', topTex: 'Areia', subTex: 'Areia', trees: ['palm'], treeChance: 0.045, flowerChance: 0.0 },
  { id: 'ocean', label: 'Oceano', topColor: '#c8b683', subColor: '#9e9579', stoneColor: '#5c6c7d', topTex: 'Areia', subTex: 'Cascalho', trees: [], treeChance: 0, flowerChance: 0 },
  { id: 'mountains', label: 'Montanhas', topColor: '#8e96a0', subColor: '#6f7782', stoneColor: '#5c646e', topTex: 'Pedra', subTex: 'Basalto', trees: ['pine', 'redwood'], treeChance: 0.03, flowerChance: 0.02 },
  { id: 'crystal', label: 'Cristal', topColor: '#48b8d0', subColor: '#3f688a', stoneColor: '#364463', topTex: 'Geleira', subTex: 'Obsidiana', trees: ['crystal'], treeChance: 0.065, flowerChance: 0.08 },
  { id: 'volcanic', label: 'Vulcânico', topColor: '#3c3438', subColor: '#2c2529', stoneColor: '#241e22', topTex: 'Basalto', subTex: 'Obsidiana', trees: ['petrified', 'dead'], treeChance: 0.03, flowerChance: 0.0 },
];

export const BIOME_MAP = Object.fromEntries(BIOME_DEFS.map((b) => [b.id, b])) as Record<
  Exclude<BiomeId, 'auto'>,
  (typeof BIOME_DEFS)[number]
>;

export const WORLD_TEMPLATES: ReadonlyArray<{
  label: string;
  patch: Partial<WorldGenConfig>;
}> = [
  { label: 'Clássico', patch: { worldType: 'normal', biomePref: 'auto', terrainScale: 1.0, seaLevel: 12, caves: true, ravines: true, trees: true, structures: true, floatingIslands: false } },
  { label: 'Arquipélago', patch: { worldType: 'archipelago', biomePref: 'beach', terrainScale: 1.0, seaLevel: 15, caves: true, ravines: false, trees: true, structures: true, floatingIslands: false } },
  { label: 'Ilhas no Céu', patch: { worldType: 'skyland', biomePref: 'cherry_grove', terrainScale: 1.25, seaLevel: 6, caves: true, ravines: false, trees: true, structures: true, floatingIslands: true, islandDensity: 0.65 } },
  { label: 'Cânions', patch: { worldType: 'canyon', biomePref: 'badlands', terrainScale: 1.35, seaLevel: 9, caves: true, ravines: true, trees: true, structures: true, floatingIslands: false } },
  { label: 'Montanhas', patch: { worldType: 'amplified', biomePref: 'mountains', terrainScale: 1.65, seaLevel: 11, caves: true, ravines: true, trees: true, structures: true, floatingIslands: false } },
  { label: 'Cristal', patch: { worldType: 'islands', biomePref: 'crystal', terrainScale: 1.2, seaLevel: 12, caves: true, ravines: true, trees: true, structures: true, floatingIslands: true } },
];

const texCache = new Map<string, number>();
function tex(name: string): number {
  const existing = texCache.get(name);
  if (existing !== undefined) return existing;
  const idx = TEXTURES.findIndex((t) => t.name === name);
  const res = idx === -1 ? 0 : idx;
  texCache.set(name, res);
  return res;
}

const S = {
  b1: () => findShapeIndex('Bloco 1x1'),
  b2: () => findShapeIndex('Bloco 2x2'),
  b4: () => findShapeIndex('Bloco 4x4'),
  p1: () => findShapeIndex('Placa 1x1'),
  p2: () => findShapeIndex('Placa 2x2'),
  p4: () => findShapeIndex('Placa 4x4'),
  c1: () => findShapeIndex('Cilindro 1x1'),
  c2: () => findShapeIndex('Cilindro 2x2'),
  cone2: () => findShapeIndex('Cone 2x2'),
  cone3: () => findShapeIndex('Cone 3x3'),
  high1: () => findShapeIndex('Bloco alto 1x1 (6)'),
  tall1: () => findShapeIndex('Bloco alto 1x1 (9)'),
  flower: () => findShapeIndex('Flor'),
  bush: () => findShapeIndex('Arbusto'),
  rock: () => findShapeIndex('Pedra bruta'),
  cactus: () => findShapeIndex('Cacto'),
  gem: () => findShapeIndex('Cristal 1x1'),
  gemLg: () => findShapeIndex('Cristal grande'),
  shroom: () => findShapeIndex('Cogumelo'),
  palm: () => findShapeIndex('Palmeira'),
  tree: () => findShapeIndex('Pinheiro'),
};

export interface ProceduralWorldResult {
  blocks: BlockData[];
  heightMap: Int16Array; // in plates, length = sizeX * sizeZ
  biomeMap: string[]; // BiomeId per cell
  seaLevel: number;
  spawn: { x: number; y: number; z: number };
  biomeLabel: string;
  treeCount: number;
  waterCount: number;
  floraPlacements: FloraPlacement[];
}

function makeBlock(
  s: number,
  c: string,
  t: number,
  x: number,
  y: number,
  z: number,
  yaw = 0,
  e: 0 | 1 | 2 | 3 = 0
): BlockData {
  return { s, c, t, yaw, tilt: 0, x, y, z, e };
}

/**
 * Builds one of 16 distinct LEGO-style tree species composed of hollow LEGO bricks,
 * cylinders, cones, crystals, and leaves.
 */
export function buildLegoTree(
  species: TreeSpecies,
  x: number,
  y: number,
  z: number,
  rng: () => number
): BlockData[] {
  const out: BlockData[] = [];
  const tLog = tex('Tronco');
  const tLeaf = tex('Folhas');
  const tWood = tex('Madeira clara');
  const tBamboo = tex('Bambu');
  const tCrystal = tex('Cristal');
  const tSnow = tex('Neve');
  const tRock = tex('Basalto');
  const tObs = tex('Obsidiana');

  const c1 = S.c1();
  const c2 = S.c2();
  const b1 = S.b1();
  const b2 = S.b2();
  const p2 = S.p2();
  const cone2 = S.cone2();
  const cone3 = S.cone3();

  switch (species) {
    case 'oak': {
      const th = 2 + (rng() > 0.5 ? 1 : 0);
      for (let i = 0; i < th; i++) out.push(makeBlock(c1, '#7c4c24', tLog, x, y + i * 3, z));
      const top = y + th * 3;
      out.push(makeBlock(b2, '#2d8a3e', tLeaf, x, top, z));
      out.push(makeBlock(b2, '#3a9f4b', tLeaf, x - 1, top, z - 1));
      out.push(makeBlock(b1, '#4ab158', tLeaf, x + 1, top + 3, z));
      out.push(makeBlock(b2, '#359445', tLeaf, x, top + 3, z - 1));
      out.push(makeBlock(cone2, '#2b8039', tLeaf, x, top + 6, z));
      break;
    }
    case 'birch': {
      const th = 3;
      for (let i = 0; i < th; i++) out.push(makeBlock(c1, '#ebe6da', tWood, x, y + i * 3, z));
      const top = y + th * 3;
      out.push(makeBlock(b2, '#78b83d', tLeaf, x, top, z));
      out.push(makeBlock(b1, '#8ecc4d', tLeaf, x - 1, top, z + 1));
      out.push(makeBlock(b2, '#6daa34', tLeaf, x - 1, top + 3, z - 1));
      out.push(makeBlock(p2, '#82c242', tLeaf, x, top + 6, z));
      break;
    }
    case 'pine': {
      const th = 2 + (rng() > 0.4 ? 1 : 0);
      out.push(makeBlock(c1, '#5e3c23', tLog, x, y, z));
      out.push(makeBlock(c1, '#5e3c23', tLog, x, y + 3, z));
      const base = y + (th > 2 ? 3 : 2) * 3;
      out.push(makeBlock(cone3, '#1e4d35', tLeaf, x - 1, base - 3, z - 1));
      out.push(makeBlock(cone2, '#266143', tLeaf, x, base + 3, z));
      out.push(makeBlock(cone2, rng() > 0.65 ? '#e6eff7' : '#2f7250', rng() > 0.65 ? tSnow : tLeaf, x, base + 6, z));
      break;
    }
    case 'redwood': {
      const h = 4 + Math.floor(rng() * 2);
      for (let i = 0; i < h; i++) out.push(makeBlock(c2, '#6e3823', tLog, x, y + i * 3, z));
      const top = y + h * 3;
      out.push(makeBlock(cone3, '#1b4730', tLeaf, x, top - 3, z));
      out.push(makeBlock(cone3, '#22593c', tLeaf, x, top + 3, z));
      out.push(makeBlock(cone2, '#2c6d4a', tLeaf, x, top + 9, z));
      break;
    }
    case 'jungle': {
      const h = 4 + Math.floor(rng() * 2);
      for (let i = 0; i < h; i++) out.push(makeBlock(c1, '#6f4e28', tLog, x, y + i * 3, z));
      const top = y + h * 3;
      out.push(makeBlock(b2, '#1f7a2d', tLeaf, x, top, z));
      out.push(makeBlock(b2, '#2e9e3e', tLeaf, x - 1, top + 2, z + 1));
      out.push(makeBlock(b2, '#248c34', tLeaf, x + 1, top + 2, z - 1));
      out.push(makeBlock(p2, '#35ad46', tLeaf, x, top + 5, z));
      // Hanging vine block
      out.push(makeBlock(b1, '#258732', tLeaf, x + 1, top - 3, z));
      break;
    }
    case 'giant': {
      for (let i = 0; i < 4; i++) out.push(makeBlock(c2, '#5a3920', tLog, x, y + i * 3, z));
      const top = y + 12;
      out.push(makeBlock(S.b4(), '#21752e', tLeaf, x - 1, top, z - 1));
      out.push(makeBlock(b2, '#2b913b', tLeaf, x, top + 3, z));
      out.push(makeBlock(p2, '#3fb34f', tLeaf, x, top + 6, z));
      break;
    }
    case 'acacia': {
      out.push(makeBlock(c1, '#7a5c46', tLog, x, y, z));
      out.push(makeBlock(c1, '#7a5c46', tLog, x + 1, y + 3, z));
      out.push(makeBlock(c1, '#7a5c46', tLog, x + 1, y + 6, z));
      out.push(makeBlock(S.p4(), '#789e31', tLeaf, x - 1, y + 9, z - 1));
      out.push(makeBlock(p2, '#92b83e', tLeaf, x, y + 10, z));
      break;
    }
    case 'baobab': {
      for (let i = 0; i < 3; i++) out.push(makeBlock(c2, '#8b6245', tLog, x, y + i * 3, z));
      out.push(makeBlock(S.p4(), '#58782b', tLeaf, x - 1, y + 9, z - 1));
      out.push(makeBlock(b2, '#698f34', tLeaf, x, y + 10, z));
      break;
    }
    case 'cherry': {
      out.push(makeBlock(c1, '#5e3c3c', tLog, x, y, z));
      out.push(makeBlock(c1, '#5e3c3c', tLog, x, y + 3, z));
      out.push(makeBlock(b2, '#f9a8c9', tLeaf, x, y + 6, z));
      out.push(makeBlock(b2, '#f472b6', tLeaf, x - 1, y + 6, z - 1));
      out.push(makeBlock(b2, '#fbcfe8', tLeaf, x + 1, y + 9, z));
      out.push(makeBlock(cone2, '#f9a8c9', tLeaf, x, y + 12, z));
      break;
    }
    case 'autumn': {
      out.push(makeBlock(c1, '#683f22', tLog, x, y, z));
      out.push(makeBlock(c1, '#683f22', tLog, x, y + 3, z));
      const leafColors = ['#e66a1e', '#d63e22', '#f2a424', '#c94f1c'];
      const cA = leafColors[Math.floor(rng() * leafColors.length)];
      const cB = leafColors[Math.floor(rng() * leafColors.length)];
      out.push(makeBlock(b2, cA, tLeaf, x, y + 6, z));
      out.push(makeBlock(b2, cB, tLeaf, x - 1, y + 6, z - 1));
      out.push(makeBlock(cone2, cA, tLeaf, x, y + 9, z));
      break;
    }
    case 'palm': {
      out.push(makeBlock(S.palm(), '#3a9642', tLeaf, x, y, z, Math.floor(rng() * 4)));
      break;
    }
    case 'bamboo': {
      const h = 3 + Math.floor(rng() * 3);
      for (let i = 0; i < h; i++) {
        out.push(makeBlock(c1, i % 2 === 0 ? '#78b03c' : '#659930', tBamboo, x, y + i * 3, z));
      }
      out.push(makeBlock(S.p1(), '#4b8a2e', tLeaf, x, y + h * 3, z));
      break;
    }
    case 'mushroom': {
      const capColor = rng() > 0.35 ? '#d62828' : '#7b2cbf';
      out.push(makeBlock(c1, '#e8dcc8', tex('Fosco'), x, y, z));
      out.push(makeBlock(c1, '#e8dcc8', tex('Fosco'), x, y + 3, z));
      out.push(makeBlock(cone3, capColor, tex('Bolinhas'), x - 1, y + 6, z - 1));
      break;
    }
    case 'crystal': {
      out.push(makeBlock(S.high1(), '#334e7a', tObs, x, y, z));
      out.push(makeBlock(S.gemLg(), rng() > 0.4 ? '#38bdf8' : '#a855f7', tCrystal, x, y + 6, z));
      out.push(makeBlock(S.gem(), '#7dd3fc', tCrystal, x + 1, y, z));
      break;
    }
    case 'dead': {
      out.push(makeBlock(c1, '#5a4e46', tLog, x, y, z));
      out.push(makeBlock(c1, '#4d423c', tLog, x, y + 3, z));
      out.push(makeBlock(S.p1(), '#5a4e46', tLog, x + 1, y + 3, z));
      out.push(makeBlock(b1, '#4d423c', tLog, x + 1, y + 4, z));
      break;
    }
    case 'petrified': {
      out.push(makeBlock(c1, '#575358', tRock, x, y, z));
      out.push(makeBlock(c1, '#464247', tRock, x, y + 3, z));
      out.push(makeBlock(b1, '#787178', tRock, x, y + 6, z));
      out.push(makeBlock(S.gem(), '#f97316', tex('Lava'), x + 1, y + 3, z));
      break;
    }
  }
  return out;
}

function pickBiome(
  x: number,
  z: number,
  sizeX: number,
  sizeZ: number,
  heightPlates: number,
  seaLevel: number,
  cfg: WorldGenConfig,
  noise: ReturnType<typeof createNoise>
): Exclude<BiomeId, 'auto'> {
  if (cfg.biomePref !== 'auto') {
    if (heightPlates < seaLevel - 2 && cfg.worldType !== 'skyland' && cfg.worldType !== 'underworld') {
      return 'ocean';
    }
    if (heightPlates <= seaLevel + 1 && cfg.worldType !== 'underworld' && cfg.biomePref !== 'snowy_plains' && cfg.biomePref !== 'volcanic') {
      return 'beach';
    }
    return cfg.biomePref;
  }

  if (cfg.worldType === 'underworld') return noise.fbm2(x * 0.06, z * 0.06, 2) > 0.1 ? 'crystal' : 'volcanic';
  if (cfg.worldType === 'canyon') return 'badlands';
  if (cfg.worldType === 'ocean' && heightPlates < seaLevel) return 'ocean';

  if (heightPlates < seaLevel - 2) return 'ocean';
  if (heightPlates <= seaLevel + 1) return 'beach';
  if (heightPlates >= seaLevel + 24) return 'snowy_plains';
  if (heightPlates >= seaLevel + 17) return 'mountains';

  const temp = noise.fbm2(x * 0.045 + 31.4, z * 0.045 - 17.8, 3);
  const moist = noise.fbm2(x * 0.05 - 91.2, z * 0.05 + 42.1, 3);
  const rare = noise.hash2(Math.floor(x / 10), Math.floor(z / 10));

  // Subtle distance bias keeps varied biomes even on smaller 32x32 maps
  const edgeBias = Math.hypot((x - sizeX / 2) / sizeX, (z - sizeZ / 2) / sizeZ);
  if (rare > 0.94 && edgeBias > 0.12) return 'mushroom_island';
  if (rare > 0.88 && edgeBias > 0.15) return 'cherry_grove';
  if (rare < 0.06 && edgeBias > 0.2) return 'crystal';

  if (temp > 0.28) {
    if (moist < -0.15) return 'desert';
    if (moist < 0.12) return 'savanna';
    if (moist > 0.3) return 'bamboo';
    return 'jungle';
  }
  if (temp < -0.22) {
    if (moist > 0.1) return 'snowy_plains';
    return 'taiga';
  }
  if (moist < -0.22) return 'badlands';
  if (moist < -0.02) return 'plains';
  if (moist < 0.16) return 'autumn';
  if (moist < 0.28) return 'forest';
  return 'flower_forest';
}

/**
 * Generates a full procedural Minecraft-like LEGO world with terrain, biomes,
 * water basins, caves, ravines, strata, floating islands, 16 tree species,
 * flowers, boulders, cacti, and surface exposure culling for fast rendering.
 */
export function generateProceduralWorld(
  sizeX: number,
  sizeZ: number,
  cfg: WorldGenConfig
): ProceduralWorldResult {
  const noise = createNoise(cfg.seed);
  const seaLevel = Math.max(4, Math.min(28, Math.round(cfg.seaLevel)));
  const heightMap = new Int16Array(sizeX * sizeZ);
  const biomeMap: string[] = new Array(sizeX * sizeZ);
  const blocks: BlockData[] = [];
  const floraPlacements: FloraPlacement[] = [];
  const occupied = new Set<string>();
  const floraStyle = cfg.floraStyle ?? '3d';
  const floraDensity = Math.max(0.25, Math.min(2.0, cfg.floraDensity ?? 1.0));
  const want3dTrees = floraStyle === '3d';
  const want3dProps = floraStyle !== 'lego';
  let propSeq = 0;

  const tryPut = (b: BlockData): boolean => {
    const [nx, ny, nz] = gridDims(b);
    if (
      b.x < 0 ||
      b.y < 0 ||
      b.z < 0 ||
      b.x + nx > sizeX ||
      b.z + nz > sizeZ ||
      b.y + ny > MAX_HEIGHT_PLATES
    ) {
      return false;
    }
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        for (let k = 0; k < nz; k++) {
          if (occupied.has(cellKey(b.x + i, b.y + j, b.z + k))) return false;
        }
      }
    }
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        for (let k = 0; k < nz; k++) {
          occupied.add(cellKey(b.x + i, b.y + j, b.z + k));
        }
      }
    }
    blocks.push(b);
    return true;
  };

  // Terrain resolution uses 2x2 LEGO bricks for crisp Minecraft-block proportion AND blazing FPS
  const step = 2;
  const gx = Math.floor(sizeX / step);
  const gz = Math.floor(sizeZ / step);
  const rawHeights = new Int16Array(gx * gz);

  const scale = Math.max(0.4, Math.min(2.2, cfg.terrainScale));
  const freq = 0.055 * (1.15 - Math.min(0.45, (scale - 1) * 0.25));

  // Precompute column heights (in brick steps of 3 plates)
  for (let iz = 0; iz < gz; iz++) {
    for (let ix = 0; ix < gx; ix++) {
      const wx = ix * step;
      const wz = iz * step;
      const dx = (wx + 1 - sizeX / 2) / (sizeX * 0.5);
      const dz = (wz + 1 - sizeZ / 2) / (sizeZ * 0.5);
      const dist = Math.hypot(dx, dz);

      const n1 = noise.fbm2(wx * freq, wz * freq, 4);
      const n2 = noise.fbm2(wx * freq * 2.1 + 19.3, wz * freq * 2.1 - 7.1, 2);

      let h = seaLevel;
      switch (cfg.worldType) {
        case 'flat':
          h = seaLevel + 3 + Math.round(n2 * 1.2);
          break;
        case 'normal':
          h = seaLevel + 3 + Math.round((n1 * 9 + n2 * 3) * scale);
          break;
        case 'amplified':
          h = seaLevel + 4 + Math.round((Math.pow(Math.max(0, n1 + 0.55), 1.65) * 18 + n2 * 4) * scale);
          break;
        case 'extreme':
          h = seaLevel + 2 + Math.round((Math.abs(n1) * 26 + n2 * 6) * scale);
          break;
        case 'islands': {
          const mask = Math.max(0, 1.0 - dist * 1.15);
          h = seaLevel - 4 + Math.round((mask * 13 + (n1 * 6 + n2 * 2) * scale * mask));
          break;
        }
        case 'archipelago': {
          const arch = Math.sin(wx * 0.12 + n1 * 2.8) * Math.cos(wz * 0.12 - n1 * 2.4);
          h = seaLevel - 3 + Math.round(((arch + 0.4) * 7 + n2 * 4) * scale);
          break;
        }
        case 'ocean': {
          const atoll = n1 > 0.36 ? (n1 - 0.36) * 22 : -4 + n2 * 2;
          h = seaLevel - 1 + Math.round(atoll * scale);
          break;
        }
        case 'canyon': {
          const terrace = Math.round(((n1 * 12 + 4) * scale) / 3) * 3;
          h = seaLevel + terrace + Math.round(n2 * 1.5);
          break;
        }
        case 'caves':
          h = seaLevel + 9 + Math.round((n1 * 10 + n2 * 4) * scale);
          break;
        case 'skyland':
          h = 0; // floating islands placed below
          break;
        case 'underworld':
          h = seaLevel + 5 + Math.round((Math.abs(n1) * 12 + n2 * 4) * scale);
          break;
      }

      // Ravine carving
      if (cfg.ravines && cfg.worldType !== 'skyland' && cfg.worldType !== 'flat') {
        const rv = Math.abs(noise.fbm2(wx * 0.032 + 123, wz * 0.032 - 64, 2));
        if (rv < 0.055 && h > seaLevel - 2) {
          h = Math.max(3, h - Math.round((1 - rv / 0.055) * 12));
        }
      }

      // Snap to brick multiples of 3 plates
      const snapped = cfg.worldType === 'skyland' ? 0 : Math.max(3, Math.min(60, Math.round(h / 3) * 3));
      rawHeights[iz * gx + ix] = snapped;

      const biome = pickBiome(wx, wz, sizeX, sizeZ, snapped, seaLevel, cfg, noise);
      for (let dz0 = 0; dz0 < step; dz0++) {
        for (let dx0 = 0; dx0 < step; dx0++) {
          const cx = wx + dx0;
          const cz = wz + dz0;
          if (cx < sizeX && cz < sizeZ) {
            heightMap[cz * sizeX + cx] = snapped;
            biomeMap[cz * sizeX + cx] = biome;
          }
        }
      }
    }
  }

  const b2 = S.b2();
  const tStone = tex('Pedra');
  const tGranite = tex('Granito');
  const tCoal = tex('Ônix');
  const tGold = tex('Ouro');
  const tCrystal = tex('Cristal');
  const tLava = tex('Lava');

  let waterCount = 0;
  let treeCount = 0;

  // Emit terrain columns with neighbor exposure culling (keeps FPS high & caves visible!)
  if (cfg.worldType !== 'skyland') {
    for (let iz = 0; iz < gz; iz++) {
      for (let ix = 0; ix < gx; ix++) {
        const wx = ix * step;
        const wz = iz * step;
        const h = rawHeights[iz * gx + ix];
        const bId = biomeMap[wz * sizeX + wx] as Exclude<BiomeId, 'auto'>;
        const bDef = BIOME_MAP[bId] ?? BIOME_MAP.plains;

        const nhL = ix > 0 ? rawHeights[iz * gx + ix - 1] : 0;
        const nhR = ix < gx - 1 ? rawHeights[iz * gx + ix + 1] : 0;
        const nhU = iz > 0 ? rawHeights[(iz - 1) * gx + ix] : 0;
        const nhD = iz < gz - 1 ? rawHeights[(iz + 1) * gx + ix] : 0;
        const minNeighbor = Math.min(nhL, nhR, nhU, nhD);

        const yStart = Math.max(0, Math.min(h - 3, minNeighbor));

        for (let y = yStart; y <= h - 3; y += 3) {
          // Optional cave carving
          if (cfg.caves && y < h - 6 && y >= 3) {
            const cVal = noise.fbm3(wx * 0.085, y * 0.09, wz * 0.085, 2);
            if (Math.abs(cVal) < 0.14) continue;
          }

          let color = bDef.stoneColor;
          let tx = tStone;
          if (y === h - 3) {
            color = bDef.topColor;
            tx = tex(bDef.topTex);
          } else if (y >= h - 9) {
            color = bDef.subColor;
            tx = tex(bDef.subTex);
          } else {
            const ore = noise.hash3(ix, y, iz);
            if (cfg.worldType === 'underworld' && y <= 3 && ore > 0.72) {
              color = '#f97316';
              tx = tLava;
            } else if (ore > 0.96) {
              color = '#38bdf8';
              tx = tCrystal;
            } else if (ore > 0.91) {
              color = '#ffc629';
              tx = tGold;
            } else if (ore > 0.84) {
              color = '#2b303a';
              tx = tCoal;
            } else if (ore > 0.5) {
              tx = tGranite;
            }
          }

          tryPut(makeBlock(b2, color, tx, wx, y, wz));
        }

        if (h <= seaLevel - 1) waterCount += 4;
      }
    }
  }

  // Floating islands (skyland world type OR floatingIslands toggle)
  if (cfg.worldType === 'skyland' || cfg.floatingIslands) {
    const baseCount = cfg.worldType === 'skyland' ? 7 : Math.max(2, Math.round(cfg.islandDensity * 6));
    const spread = Math.max(0.45, Math.min(1, 1 - cfg.islandClump * 0.45));
    const bId: Exclude<BiomeId, 'auto'> = cfg.biomePref === 'auto' ? 'cherry_grove' : cfg.biomePref;
    const bDef = BIOME_MAP[bId] ?? BIOME_MAP.plains;

    for (let i = 0; i < baseCount; i++) {
      const ang = (i / baseCount) * Math.PI * 2 + noise.rand() * 0.6;
      const rad = i === 0 && cfg.worldType === 'skyland' ? 0 : (sizeX * 0.14 + noise.rand() * sizeX * 0.24) * spread;
      const cx = Math.floor((sizeX / 2 + Math.cos(ang) * rad) / 2) * 2;
      const cz = Math.floor((sizeZ / 2 + Math.sin(ang) * rad) / 2) * 2;
      const rStuds = Math.max(2, Math.round((3 + noise.rand() * 3) * cfg.islandSize));
      const baseY = cfg.worldType === 'skyland' ? 18 + Math.floor(noise.rand() * 5) * 3 : 30 + Math.floor(noise.rand() * 5) * 3;

      for (let dz0 = -rStuds; dz0 <= rStuds; dz0 += 2) {
        for (let dx0 = -rStuds; dx0 <= rStuds; dx0 += 2) {
          const d = Math.hypot(dx0, dz0);
          if (d > rStuds + 0.5) continue;
          const depth = Math.max(1, Math.round((1 - d / (rStuds + 1)) * 3));
          const bx = cx + dx0;
          const bz = cz + dz0;
          if (bx < 0 || bz < 0 || bx + 2 > sizeX || bz + 2 > sizeZ) continue;
          for (let k = 0; k < depth; k++) {
            const by = baseY - k * 3;
            const col = k === 0 ? bDef.topColor : k === 1 ? bDef.subColor : bDef.stoneColor;
            const tx = k === 0 ? tex(bDef.topTex) : k === 1 ? tex(bDef.subTex) : tStone;
            if (tryPut(makeBlock(b2, col, tx, bx, by, bz)) && k === 0) {
              heightMap[bz * sizeX + bx] = by + 3;
            }
          }
        }
      }

      if (cfg.trees) {
        const sp = bDef.trees[Math.floor(noise.rand() * bDef.trees.length)] ?? 'oak';
        if (want3dTrees) {
          floraPlacements.push({
            id: `p_${propSeq++}`,
            kind: sp,
            category: 'tree',
            x: cx + 1,
            y: baseY + 3,
            z: cz + 1,
            scale: 0.85 + noise.rand() * 0.45,
            rotY: noise.rand() * Math.PI * 2,
            seed: Math.floor(noise.rand() * 999999),
          });
          treeCount++;
        } else {
          const pieces = buildLegoTree(sp, cx, baseY + 3, cz, noise.rand);
          let placedAny = false;
          for (const p of pieces) {
            if (tryPut(p)) placedAny = true;
          }
          if (placedAny) treeCount++;
        }
        if (want3dProps && cfg.decor) {
          floraPlacements.push({
            id: `p_${propSeq++}`,
            kind: bId === 'cherry_grove' ? 'flower_patch' : 'shrub',
            category: 'prop',
            x: Math.min(sizeX - 1, cx + 2.6),
            y: baseY + 3,
            z: Math.min(sizeZ - 1, cz + 0.8),
            scale: 0.85 + noise.rand() * 0.35,
            rotY: noise.rand() * Math.PI * 2,
            seed: Math.floor(noise.rand() * 999999),
          });
        }
      }
    }
  }

  // Surface Trees, 3D Botanical Plants, Bushes, Shoreline Ecology, Boulders & Cacti
  if (cfg.worldType !== 'skyland') {
    for (let iz = 1; iz < gz - 1; iz++) {
      for (let ix = 1; ix < gx - 1; ix++) {
        const wx = ix * step;
        const wz = iz * step;
        const h = rawHeights[iz * gx + ix];
        const bId = biomeMap[wz * sizeX + wx] as Exclude<BiomeId, 'auto'>;
        const bDef = BIOME_MAP[bId] ?? BIOME_MAP.plains;
        const r = noise.hash2(ix * 13 + 5, iz * 17 + 9);
        const r2 = noise.hash2(ix * 41 + 3, iz * 43 + 7);
        const r3 = noise.hash2(ix * 71 + 11, iz * 73 + 13);

        // Submerged aquatic lily pads & shoreline reeds
        if (h <= seaLevel - 1) {
          if (want3dProps && cfg.decor && h >= seaLevel - 4 && r3 < 0.08 * floraDensity) {
            floraPlacements.push({
              id: `p_${propSeq++}`,
              kind: 'lily_pad',
              category: 'prop',
              x: wx + 1,
              y: seaLevel - 0.35,
              z: wz + 1,
              scale: 0.8 + r2 * 0.55,
              rotY: r * Math.PI * 2,
              seed: Math.floor(r3 * 999999),
            });
          }
          continue;
        }

        // Shoreline reeds right at water edge
        if (want3dProps && cfg.decor && h <= seaLevel + 1 && r3 < 0.14 * floraDensity) {
          floraPlacements.push({
            id: `p_${propSeq++}`,
            kind: 'reeds',
            category: 'prop',
            x: wx + 0.5 + r * 1.0,
            y: h,
            z: wz + 0.5 + r2 * 1.0,
            scale: 0.85 + r * 0.45,
            rotY: r2 * Math.PI * 2,
            seed: Math.floor(r * 999999),
          });
          continue;
        }

        const adjTreeChance = bDef.treeChance * (want3dTrees ? Math.min(1.5, 0.85 * floraDensity) : 1.0);
        if (cfg.trees && bDef.trees.length > 0 && r < adjTreeChance) {
          const sp = bDef.trees[Math.floor(noise.hash2(ix * 29, iz * 31) * bDef.trees.length)];
          if (want3dTrees) {
            floraPlacements.push({
              id: `p_${propSeq++}`,
              kind: sp,
              category: 'tree',
              x: wx + 1,
              y: h,
              z: wz + 1,
              scale: 0.78 + r2 * 0.55,
              rotY: r3 * Math.PI * 2,
              seed: Math.floor(noise.hash2(ix * 19, iz * 23) * 999999),
            });
            treeCount++;
          } else {
            const pieces = buildLegoTree(sp, wx, h, wz, noise.rand);
            let ok = false;
            for (const p of pieces) {
              if (tryPut(p)) ok = true;
            }
            if (ok) treeCount++;
          }
          continue;
        }

        if (cfg.decor) {
          if (want3dProps) {
            let propKind: ProceduralPropKind | null = null;
            if (bId === 'desert') {
              if (r2 < 0.08 * floraDensity) propKind = r3 > 0.45 ? 'cactus_saguaro' : 'agave';
              else if (r2 > 0.94) propKind = 'rock_spire';
            } else if (bId === 'badlands') {
              if (r2 < 0.07 * floraDensity) propKind = r3 > 0.5 ? 'agave' : 'rock_spire';
              else if (r2 > 0.93) propKind = 'boulder_mossy';
            } else if (bId === 'mountains' || bId === 'snowy_plains') {
              if (r2 < 0.08 * floraDensity) propKind = r3 > 0.45 ? 'boulder_mossy' : 'rock_spire';
              else if (bId === 'mountains' && r2 > 0.88) propKind = 'shrub';
            } else if (bId === 'crystal') {
              if (r2 < 0.14 * floraDensity) propKind = 'crystal_cluster';
              else if (r2 > 0.9) propKind = 'rock_spire';
            } else if (bId === 'volcanic') {
              if (r2 < 0.1 * floraDensity) propKind = r3 > 0.5 ? 'rock_spire' : 'crystal_cluster';
              else if (r2 > 0.93) propKind = 'stump';
            } else if (bId === 'mushroom_island') {
              if (r2 < 0.18 * floraDensity) propKind = 'toadstool_cluster';
              else if (r2 > 0.88) propKind = 'fern';
            } else if (bId === 'swamp') {
              if (r2 < 0.16 * floraDensity) propKind = r3 > 0.5 ? 'fern' : 'toadstool_cluster';
              else if (r2 > 0.88) propKind = 'fallen_log';
            } else if (bId === 'beach') {
              if (r2 < 0.08 * floraDensity) propKind = r3 > 0.5 ? 'stepping_stones' : 'grass_tuft';
            } else {
              // Lush temperate biomes: plains, forest, flower_forest, cherry_grove, autumn, bamboo, jungle, taiga, savanna
              if (r2 < 0.1 * floraDensity) {
                propKind = r3 < 0.42 ? 'grass_tuft' : r3 < 0.7 ? 'tall_grass' : 'fern';
              } else if (r2 < (0.1 + bDef.flowerChance * 0.75) * floraDensity) {
                propKind = (bId === 'plains' || bId === 'flower_forest') && r3 > 0.65 ? 'sunflower' : 'flower_patch';
              } else if (r2 > 0.88 - 0.04 * floraDensity && r2 <= 0.95) {
                propKind = r3 > 0.55 ? 'berry_bush' : 'shrub';
              } else if (r2 > 0.95) {
                propKind = r3 < 0.4 ? 'boulder_mossy' : r3 < 0.7 ? 'stump' : r3 < 0.9 ? 'fallen_log' : 'stepping_stones';
              }
            }

            if (propKind) {
              floraPlacements.push({
                id: `p_${propSeq++}`,
                kind: propKind,
                category: 'prop',
                x: wx + 0.4 + r * 1.2,
                y: h,
                z: wz + 0.4 + r3 * 1.2,
                scale: 0.78 + r2 * 0.45,
                rotY: r3 * Math.PI * 2,
                seed: Math.floor(r2 * 999999),
              });
            }
          } else {
            if (bId === 'desert' && r2 < 0.045) {
              tryPut(makeBlock(S.cactus(), '#2b9348', tex('Folhas'), wx, h, wz));
            } else if (bId === 'mountains' && r2 < 0.05) {
              tryPut(makeBlock(S.rock(), '#8e96a0', tStone, wx, h, wz));
            } else if (bId === 'crystal' && r2 < 0.08) {
              tryPut(makeBlock(S.gem(), r2 > 0.04 ? '#38bdf8' : '#c084fc', tCrystal, wx, h, wz));
            } else if (bId === 'mushroom_island' && r2 < 0.08) {
              tryPut(makeBlock(S.shroom(), '#d62828', tex('Bolinhas'), wx, h, wz));
            } else if (r2 < bDef.flowerChance) {
              const flowerColors = ['#ef476f', '#ffc629', '#f97316', '#38bdf8', '#a855f7', '#ffffff'];
              const fc = flowerColors[Math.floor(noise.hash2(ix * 53, iz * 59) * flowerColors.length)];
              tryPut(makeBlock(S.flower(), fc, tex('Fosco'), wx, h, wz));
            } else if (bDef.treeChance > 0.04 && r2 > 0.945) {
              tryPut(makeBlock(S.bush(), bDef.topColor, tex('Folhas'), wx, h, wz));
            }
          }
        }
      }
    }
  }

  // Pick a crisp dry spawn cell near center
  const centerIdx = Math.floor(sizeZ / 2) * sizeX + Math.floor(sizeX / 2);
  let spawnX = Math.floor(sizeX / 2);
  let spawnZ = Math.floor(sizeZ / 2);
  let spawnY = Math.max(seaLevel, heightMap[centerIdx] || seaLevel);
  if (cfg.worldType === 'skyland') {
    spawnY = 24;
  } else {
    for (let r = 0; r < Math.min(sizeX, sizeZ) / 2; r += 2) {
      const idx = Math.floor(sizeZ / 2) * sizeX + Math.min(sizeX - 2, spawnX + r);
      if (heightMap[idx] >= seaLevel) {
        spawnX = Math.min(sizeX - 2, spawnX + r);
        spawnY = heightMap[idx] + 3;
        break;
      }
    }
  }

  const centerBiome = (biomeMap[centerIdx] as Exclude<BiomeId, 'auto'>) ?? 'plains';
  const biomeLabel = BIOME_MAP[centerBiome]?.label ?? 'Planície';

  // Add cozy storytelling camp/village 3D props near spawn when structures enabled
  if (want3dProps && cfg.structures && cfg.worldType !== 'skyland') {
    const campProps: Array<[ProceduralPropKind, number, number, number, number]> = [
      ['campfire', 2, 0, 1.0, 0],
      ['bench', 2, 2.2, 0.95, Math.PI],
      ['lantern_post', -1.8, -1.5, 1.05, 0.4],
      ['barrel', -2.6, 1.4, 0.95, 0.2],
      ['crate', -1.4, 2.1, 0.9, 0.6],
      ['signpost', 4.2, -1.2, 1.0, -0.5],
      ['wishing_well', 5.2, 3.0, 1.0, 0.3],
    ];
    const sampleCellH = (x: number, z: number): number => {
      const cx = Math.max(0, Math.min(sizeX - 2, Math.floor(x / 2) * 2));
      const cz = Math.max(0, Math.min(sizeZ - 2, Math.floor(z / 2) * 2));
      return heightMap[cz * sizeX + cx] ?? 0;
    };
    const isDryFlatFootprint = (x: number, z: number, pad: number): number | null => {
      const py = sampleCellH(x, z);
      if (py < seaLevel) return null;
      const offsets: Array<[number, number]> = [
        [-pad, 0],
        [pad, 0],
        [0, -pad],
        [0, pad],
        [-pad, -pad],
        [pad, -pad],
        [-pad, pad],
        [pad, pad],
      ];
      for (const [ox, oz] of offsets) {
        const nh = sampleCellH(x + ox, z + oz);
        if (nh < seaLevel || nh !== py) return null;
      }
      return py;
    };
    for (const [kind, dx, dz, scale, rotY] of campProps) {
      const px = Math.max(2, Math.min(sizeX - 2, spawnX + dx));
      const pz = Math.max(2, Math.min(sizeZ - 2, spawnZ + dz));
      const pad = kind === 'bench' || kind === 'wishing_well' ? 1.1 : 0.6;
      const py = isDryFlatFootprint(px, pz, pad);
      if (py !== null) {
        floraPlacements.push({
          id: `camp_${propSeq++}`,
          kind,
          category: 'prop',
          x: px,
          y: py,
          z: pz,
          scale,
          rotY,
          seed: cfg.seed + propSeq * 37,
        });
      }
    }
  }

  return {
    blocks,
    heightMap,
    biomeMap,
    seaLevel,
    spawn: { x: spawnX, y: spawnY, z: spawnZ },
    biomeLabel,
    treeCount,
    waterCount,
    floraPlacements,
  };
}
