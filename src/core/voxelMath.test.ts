import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AMBIENT_MODES,
  DEFAULT_HOTBAR,
  findShapeIndex,
  PREFABS,
  SHADER_PRESETS,
  SHAPES,
  SKY_PRESETS,
  TEXTURE_GROUPS,
  TEXTURES,
} from './catalog';
import {
  blockCenterWorld,
  buildCircle,
  buildPyramid,
  buildSpan,
  cellKey,
  computeLightingParams,
  computePlacement,
  extents,
  gridDims,
  isFree,
  mirrorBricks,
  nextZoom,
  occupiedKeys,
  zoomToFov,
} from './voxelMath';
import { createNoise, createRng } from './noise';
import {
  BIOME_DEFS,
  buildLegoTree,
  DEFAULT_WORLD_GEN,
  generateProceduralWorld,
  WORLD_TYPES,
} from './procedural';
import {
  buildProceduralStructure,
  STRUCTURE_KINDS,
  STRUCTURE_PALETTES,
} from './structures';
import type { BlockData, ProceduralWorldType, TreeSpecies } from './types';

test('catalog has unique shapes, unique textures, and valid prefabs', () => {
  assert.ok(SHAPES.length >= 130, `Expected >= 130 shapes, got ${SHAPES.length}`);
  assert.ok(TEXTURES.length >= 145, `Expected >= 145 textures, got ${TEXTURES.length}`);
  assert.equal(TEXTURE_GROUPS.length, 9, 'Expected 9 organized texture groups');
  assert.ok(SHADER_PRESETS.length >= 5, 'Expected shader presets');
  assert.ok(SKY_PRESETS.length >= 8, 'Expected sky presets');
  assert.ok(AMBIENT_MODES.length >= 4, 'Expected ambient sound modes');

  const shapeNames = new Set(SHAPES.map((s) => s.n));
  assert.equal(shapeNames.size, SHAPES.length, 'Shape names must be unique');

  const texNames = new Set(TEXTURES.map((t) => t.name));
  assert.equal(texNames.size, TEXTURES.length, 'Texture names must be unique');

  for (const idx of DEFAULT_HOTBAR()) {
    assert.ok(idx >= 0 && idx < SHAPES.length, `Hotbar shape index ${idx} valid`);
  }

  for (const [name, builder] of Object.entries(PREFABS)) {
    const blocks = builder();
    assert.ok(blocks.length > 0, `Prefab ${name} should contain blocks`);
    for (const b of blocks) {
      assert.ok(b.s >= 0 && b.s < SHAPES.length, `Prefab ${name} shape index valid`);
      assert.ok(b.t >= 0 && b.t < TEXTURES.length, `Prefab ${name} texture index valid`);
    }
  }
});

test('zoom C cycles strictly 1 -> 5 -> 10 -> 30 -> 1 with optical FOV decrease', () => {
  assert.equal(nextZoom(1), 5);
  assert.equal(nextZoom(5), 10);
  assert.equal(nextZoom(10), 30);
  assert.equal(nextZoom(30), 1);

  const fov1 = zoomToFov(62, 1);
  const fov5 = zoomToFov(62, 5);
  const fov10 = zoomToFov(62, 10);
  const fov30 = zoomToFov(62, 30);
  assert.equal(fov1, 62);
  assert.ok(fov5 < fov1 && fov10 < fov5 && fov30 < fov10, 'FOV must shrink monotonically with zoom');
  assert.ok(fov30 >= 1.8 && fov30 < 4, `30x FOV should be narrow and clamped safely, got ${fov30}`);
});

test('extents and gridDims reflect yaw and tilt rotations accurately', () => {
  const s = findShapeIndex('Bloco 2x4');
  assert.deepEqual(gridDims({ s, yaw: 0, tilt: 0 }), [2, 3, 4]);
  assert.deepEqual(gridDims({ s, yaw: 1, tilt: 0 }), [4, 3, 2]);
  // Tilting 90deg around X swaps local Y (1.2 units = 3 plates) with local Z (4 units = 10 plates)
  const tilted = gridDims({ s, yaw: 0, tilt: 1 });
  assert.equal(tilted[0], 2);
  assert.equal(tilted[1], 10);
  assert.ok(Math.abs(extents({ s, yaw: 0, tilt: 1 })[2] - 1.2) < 0.01);
});

test('computePlacement places blocks flush on top and side faces without teleporting', () => {
  const b2x2 = findShapeIndex('Bloco 2x2');
  const tall = findShapeIndex('Bloco alto 1x1 (9)');
  const baseBlock: BlockData = { s: tall, c: '#ffffff', t: 0, yaw: 0, tilt: 0, x: 10, y: 0, z: 10, e: 0 };
  const cells = new Map<string, BlockData>();
  occupiedKeys(baseBlock).forEach((k) => cells.set(k, baseBlock));

  // Hit side face (+X) halfway up the tall block (y = 5): placed block must stay at y=5, NOT drop to y=0!
  const sideHit = computePlacement(
    { s: b2x2, c: '#d62828', t: 0, yaw: 0, tilt: 0, e: 0 },
    [10, 5, 10],
    [1, 0, 0],
    baseBlock,
    cells,
    32,
    { x: 0, y: 0, z: 0 },
    false
  );
  assert.equal(sideHit.placed.x, 11);
  assert.equal(sideHit.placed.y, 5);
  assert.equal(sideHit.valid, true);

  // Hit top face (+Y): placed block must sit directly at y = 9
  const topHit = computePlacement(
    { s: b2x2, c: '#d62828', t: 0, yaw: 0, tilt: 0, e: 0 },
    [10, 8, 10],
    [0, 1, 0],
    baseBlock,
    cells,
    32,
    { x: 0, y: 0, z: 0 },
    false
  );
  assert.equal(topHit.placed.y, 9);
  assert.equal(topHit.valid, true);
  assert.ok(cells.has(cellKey(10, 0, 10)));

  // Easy-stack mode places directly over baseBlock X/Z at its top Y
  const stackHit = computePlacement(
    { s: tall, c: '#d62828', t: 0, yaw: 0, tilt: 0, e: 0 },
    [10, 4, 10],
    [1, 0, 0],
    baseBlock,
    cells,
    32,
    { x: 0, y: 0, z: 0 },
    false,
    32,
    'stack'
  );
  assert.equal(stackHit.placed.x, 10);
  assert.equal(stackHit.placed.z, 10);
  assert.equal(stackHit.placed.y, 9);
});

test('rectangular map bounds work correctly for non-square worlds', () => {
  const b2x2 = findShapeIndex('Bloco 2x2');
  const cells = new Map<string, BlockData>();
  const inside: BlockData = { s: b2x2, c: '#fff', t: 0, yaw: 0, tilt: 0, x: 22, y: 0, z: 14, e: 0 };
  const outsideZ: BlockData = { s: b2x2, c: '#fff', t: 0, yaw: 0, tilt: 0, x: 22, y: 0, z: 15, e: 0 };
  assert.equal(isFree(inside, cells, 24, 16), true);
  assert.equal(isFree(outsideZ, cells, 24, 16), false);

  const [wx, , wz] = blockCenterWorld({ s: b2x2, yaw: 0, tilt: 0, x: 0, y: 0, z: 0 }, 24, 16);
  assert.equal(wx, -11);
  assert.equal(wz, -7);
});

test('buildSpan, mirrorBricks, buildCircle, and buildPyramid produce clean coordinates', () => {
  const s = findShapeIndex('Bloco 2x2');
  const a: BlockData = { s, c: '#d62828', t: 0, yaw: 0, tilt: 0, x: 2, y: 0, z: 2, e: 0 };
  const b: BlockData = { s, c: '#d62828', t: 0, yaw: 0, tilt: 0, x: 6, y: 0, z: 6, e: 0 };

  assert.equal(buildSpan(a, b, false).length, 9);
  assert.equal(buildSpan(a, b, true).length, 3);
  assert.equal(mirrorBricks([a], 32, true).length, 2);
  assert.equal(mirrorBricks([a], 32, true)[1].x, 28);
  assert.ok(buildCircle(a, b).length >= 8);
  assert.ok(buildPyramid(a, b).length >= 9);
});

test('computeLightingParams stays calibrated and respects sky presets and custom colors', () => {
  for (let h = 0; h < 24; h += 0.5) {
    const l = computeLightingParams(h, 1.0);
    assert.ok(l.sunIntensity >= 0.3 && l.sunIntensity <= 1.65, `Hour ${h} sunIntensity out of range: ${l.sunIntensity}`);
    assert.ok(l.hemiIntensity >= 0.16 && l.hemiIntensity <= 0.7, `Hour ${h} hemiIntensity out of range: ${l.hemiIntensity}`);
    assert.ok(l.exposure >= 0.75 && l.exposure <= 1.15, `Hour ${h} exposure out of range: ${l.exposure}`);
    assert.ok(l.lightDir[1] >= 0.3, `Hour ${h} light elevation too flat for clean shadows`);
  }

  const aurora = computeLightingParams(22, 1.0, { skyPreset: 'aurora' });
  assert.equal(aurora.skyTop, '#050c1f');
  assert.equal(aurora.skyHorizon, '#14304a');

  const custom = computeLightingParams(12, 1.0, {
    skyPreset: 'custom',
    skyTopColor: '#112233',
    skyHorizonColor: '#aabbcc',
    skyGroundColor: '#445566',
  });
  assert.equal(custom.skyTop, '#112233');
  assert.equal(custom.skyHorizon, '#aabbcc');
  assert.equal(custom.skyGround, '#445566');
});

test('noise and rng are deterministic per seed and vary across seeds', () => {
  const n1 = createNoise(4207);
  const n2 = createNoise(4207);
  const n3 = createNoise(9999);
  assert.equal(n1.fbm2(1.23, 4.56, 3), n2.fbm2(1.23, 4.56, 3));
  assert.notEqual(n1.fbm2(1.23, 4.56, 3), n3.fbm2(1.23, 4.56, 3));
  assert.equal(n1.noise3(0.5, 1.5, 2.5), n2.noise3(0.5, 1.5, 2.5));

  const r1 = createRng(123);
  const r2 = createRng(123);
  assert.deepEqual([r1(), r1(), r1()], [r2(), r2(), r2()]);
});

test('all 16 LEGO tree species generate valid blocks', () => {
  const allSpecies: TreeSpecies[] = [
    'oak', 'birch', 'pine', 'jungle', 'acacia', 'baobab', 'cherry', 'autumn',
    'palm', 'bamboo', 'mushroom', 'redwood', 'crystal', 'dead', 'petrified', 'giant',
  ];
  assert.equal(allSpecies.length, 16);
  for (const sp of allSpecies) {
    const blocks = buildLegoTree(sp, 16, 12, 16, createRng(77));
    assert.ok(blocks.length >= (sp === 'palm' ? 1 : 3), `Tree ${sp} should produce valid bricks`);
    for (const b of blocks) {
      assert.ok(b.s >= 0 && b.s < SHAPES.length, `Tree ${sp} valid shape`);
      assert.ok(b.t >= 0 && b.t < TEXTURES.length, `Tree ${sp} valid texture`);
    }
  }
});

test('generateProceduralWorld handles multiple world types cleanly within bounds', () => {
  assert.equal(WORLD_TYPES.length, 11);
  assert.equal(BIOME_DEFS.length, 19);
  const types: ProceduralWorldType[] = ['normal', 'islands', 'skyland', 'canyon', 'underworld'];
  for (const worldType of types) {
    const res = generateProceduralWorld(32, 32, {
      ...DEFAULT_WORLD_GEN,
      worldType,
      seed: 1337,
    });
    assert.ok(res.blocks.length > 50, `World ${worldType} should produce terrain blocks`);
    assert.ok(res.spawn.x >= 0 && res.spawn.x < 32, `World ${worldType} spawn X valid`);
    assert.ok(res.spawn.z >= 0 && res.spawn.z < 32, `World ${worldType} spawn Z valid`);
    assert.ok(res.spawn.y >= 0 && res.spawn.y < 128, `World ${worldType} spawn Y valid`);
    for (const b of res.blocks) {
      const [nx, ny, nz] = gridDims(b);
      assert.ok(b.x >= 0 && b.x + nx <= 32, `World ${worldType} X in bounds`);
      assert.ok(b.z >= 0 && b.z + nz <= 32, `World ${worldType} Z in bounds`);
      assert.ok(b.y >= 0 && b.y + ny <= 128, `World ${worldType} Y in bounds`);
      assert.ok(b.s >= 0 && b.s < SHAPES.length, `World ${worldType} valid shape`);
      assert.ok(b.t >= 0 && b.t < TEXTURES.length, `World ${worldType} valid texture`);
    }
  }
});

test('buildProceduralStructure generates all 6 kinds with moat, ruin, mirror, and rotation', () => {
  assert.equal(STRUCTURE_KINDS.length, 6);
  assert.equal(STRUCTURE_PALETTES.length, 24);
  for (let i = 0; i < STRUCTURE_KINDS.length; i++) {
    const kind = STRUCTURE_KINDS[i].id;
    const blocks = buildProceduralStructure({
      kind,
      paletteIdx: i * 3,
      size: 2,
      moat: kind === 'castle',
      ruin: kind === 'temple',
      mirror: kind === 'house',
      rot: (i % 4) as 0 | 1 | 2 | 3,
      seed: 2025 + i,
    });
    assert.ok(blocks.length >= 10, `Structure ${kind} should generate >= 10 bricks`);
    for (const b of blocks) {
      assert.ok(b.s >= 0 && b.s < SHAPES.length, `Structure ${kind} valid shape`);
      assert.ok(b.t >= 0 && b.t < TEXTURES.length, `Structure ${kind} valid texture`);
    }
  }
});

test('generateProceduralWorld emits deterministic 3D floraPlacements for 3d, hybrid, and lego modes', () => {
  const w3dA = generateProceduralWorld(32, 32, { ...DEFAULT_WORLD_GEN, seed: 555, floraStyle: '3d', floraDensity: 1.2 });
  const w3dB = generateProceduralWorld(32, 32, { ...DEFAULT_WORLD_GEN, seed: 555, floraStyle: '3d', floraDensity: 1.2 });
  assert.ok(w3dA.floraPlacements.length >= 10, `Expected rich 3D flora placements, got ${w3dA.floraPlacements.length}`);
  assert.deepEqual(w3dA.floraPlacements, w3dB.floraPlacements, '3D flora placements must be deterministic per seed');

  for (const p of w3dA.floraPlacements) {
    assert.ok(p.x >= 0 && p.x <= 32, `Flora X valid: ${p.x}`);
    assert.ok(p.z >= 0 && p.z <= 32, `Flora Z valid: ${p.z}`);
    assert.ok(p.scale > 0.4 && p.scale < 2.2, `Flora scale valid: ${p.scale}`);
  }

  const wHybrid = generateProceduralWorld(32, 32, { ...DEFAULT_WORLD_GEN, seed: 555, floraStyle: 'hybrid' });
  assert.ok(wHybrid.floraPlacements.length > 0, 'Hybrid mode keeps 3D plants and props');

  const wLego = generateProceduralWorld(32, 32, { ...DEFAULT_WORLD_GEN, seed: 555, floraStyle: 'lego' });
  assert.equal(wLego.floraPlacements.length, 0, 'LEGO-only mode emits zero 3D flora placements');
});


