/**
 * Deterministic zero-dependency seeded PRNG and 2D/3D value/gradient noise.
 * Used for reproducible procedural worlds, biomes, caves, floating islands, and structures.
 */

export interface SeededNoise {
  seed: number;
  rand: () => number;
  hash2: (x: number, z: number) => number;
  hash3: (x: number, y: number, z: number) => number;
  noise2: (x: number, z: number) => number;
  noise3: (x: number, y: number, z: number) => number;
  fbm2: (x: number, z: number, octaves?: number, lacunarity?: number, gain?: number) => number;
  fbm3: (x: number, y: number, z: number, octaves?: number) => number;
}

function mix32(a: number): number {
  let h = a | 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function createRng(seed: number): () => number {
  let state = (seed | 0) || 1337;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function createNoise(seed: number): SeededNoise {
  const s = (Math.floor(seed) | 0) || 12345;
  const rand = createRng(s);

  const hash2 = (x: number, z: number): number => {
    const h = mix32(Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s, 1442695041));
    return h / 4294967296;
  };

  const hash3 = (x: number, y: number, z: number): number => {
    const h = mix32(
      Math.imul(x | 0, 374761393) ^
        Math.imul(y | 0, 668265263) ^
        Math.imul(z | 0, 2147483647) ^
        Math.imul(s, 1442695041)
    );
    return h / 4294967296;
  };

  // Returns value in [-1, 1]
  const noise2 = (x: number, z: number): number => {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = fade(x - ix);
    const fz = fade(z - iz);
    const n00 = hash2(ix, iz) * 2 - 1;
    const n10 = hash2(ix + 1, iz) * 2 - 1;
    const n01 = hash2(ix, iz + 1) * 2 - 1;
    const n11 = hash2(ix + 1, iz + 1) * 2 - 1;
    return lerp(lerp(n00, n10, fx), lerp(n01, n11, fx), fz);
  };

  // Returns value in [-1, 1]
  const noise3 = (x: number, y: number, z: number): number => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const fx = fade(x - ix);
    const fy = fade(y - iy);
    const fz = fade(z - iz);

    const n000 = hash3(ix, iy, iz) * 2 - 1;
    const n100 = hash3(ix + 1, iy, iz) * 2 - 1;
    const n010 = hash3(ix, iy + 1, iz) * 2 - 1;
    const n110 = hash3(ix + 1, iy + 1, iz) * 2 - 1;
    const n001 = hash3(ix, iy, iz + 1) * 2 - 1;
    const n101 = hash3(ix + 1, iy, iz + 1) * 2 - 1;
    const n011 = hash3(ix, iy + 1, iz + 1) * 2 - 1;
    const n111 = hash3(ix + 1, iy + 1, iz + 1) * 2 - 1;

    const nx00 = lerp(n000, n100, fx);
    const nx10 = lerp(n010, n110, fx);
    const nx01 = lerp(n001, n101, fx);
    const nx11 = lerp(n011, n111, fx);
    const nxy0 = lerp(nx00, nx10, fy);
    const nxy1 = lerp(nx01, nx11, fy);
    return lerp(nxy0, nxy1, fz);
  };

  const fbm2 = (x: number, z: number, octaves = 4, lacunarity = 2.02, gain = 0.5): number => {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += noise2(x * freq, z * freq) * amp;
      norm += amp;
      freq *= lacunarity;
      amp *= gain;
    }
    return norm > 0 ? sum / norm : 0;
  };

  const fbm3 = (x: number, y: number, z: number, octaves = 3): number => {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += noise3(x * freq, y * freq, z * freq) * amp;
      norm += amp;
      freq *= 2.05;
      amp *= 0.5;
    }
    return norm > 0 ? sum / norm : 0;
  };

  return { seed: s, rand, hash2, hash3, noise2, noise3, fbm2, fbm3 };
}
