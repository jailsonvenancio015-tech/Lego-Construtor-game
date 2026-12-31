import * as THREE from 'three';
import { createRng } from '../core/noise';
import type { ProceduralPropKind, TreeSpecies } from '../core/types';

export interface FloraCatalogItem {
  id: TreeSpecies | ProceduralPropKind;
  category: 'tree' | 'prop';
  group: 'Árvores' | 'Plantas' | 'Rochas' | 'Objetos';
  label: string;
  color: string;
  desc: string;
}

export const FLORA_CATALOG: ReadonlyArray<FloraCatalogItem> = [
  // 16 Botanical L-system Tree Species (plantgen + Quaternius style)
  { id: 'oak', category: 'tree', group: 'Árvores', label: 'Carvalho', color: '#4d9a3e', desc: 'Tronco curvo ramificado e copa densa' },
  { id: 'birch', category: 'tree', group: 'Árvores', label: 'Bétula', color: '#99c452', desc: 'Casca branca com anéis escuros' },
  { id: 'pine', category: 'tree', group: 'Árvores', label: 'Pinheiro', color: '#2b6f44', desc: 'Camadas cônicas perenes com pinhas' },
  { id: 'redwood', category: 'tree', group: 'Árvores', label: 'Sequoia', color: '#2f5f3c', desc: 'Tronco colossal com raízes largas' },
  { id: 'cherry', category: 'tree', group: 'Árvores', label: 'Cerejeira', color: '#f48fb1', desc: 'Galhos arqueados e floração rosa' },
  { id: 'autumn', category: 'tree', group: 'Árvores', label: 'Outono', color: '#e66a1e', desc: 'Folhagem âmbar, laranja e carmesim' },
  { id: 'jungle', category: 'tree', group: 'Árvores', label: 'Selva', color: '#2f8a39', desc: 'Tronco alto com cipós pendentes' },
  { id: 'acacia', category: 'tree', group: 'Árvores', label: 'Acácia', color: '#8da63c', desc: 'Copa achatada de savana' },
  { id: 'baobab', category: 'tree', group: 'Árvores', label: 'Baobá', color: '#7a8a4b', desc: 'Tronco bojudo torneado e copa alta' },
  { id: 'palm', category: 'tree', group: 'Árvores', label: 'Palmeira', color: '#3da34d', desc: 'Tronco arqueado, cocos e folhas longas' },
  { id: 'bamboo', category: 'tree', group: 'Árvores', label: 'Bambu', color: '#6ea83b', desc: 'Touceira com colmos segmentados' },
  { id: 'mushroom', category: 'tree', group: 'Árvores', label: 'Cogumelo Gigante', color: '#d62828', desc: 'Haste curva e chapéu salpicado' },
  { id: 'crystal', category: 'tree', group: 'Árvores', label: 'Árvore Cristal', color: '#38bdf8', desc: 'Base rochosa com prismas brilhantes' },
  { id: 'dead', category: 'tree', group: 'Árvores', label: 'Árvore Seca', color: '#7c6a58', desc: 'Galhos retorcidos sem folhas' },
  { id: 'petrified', category: 'tree', group: 'Árvores', label: 'Petrificada', color: '#5c535a', desc: 'Rocha vulcânica com veios âmbar' },
  { id: 'giant', category: 'tree', group: 'Árvores', label: 'Anciã Gigante', color: '#3a7c38', desc: 'Copa monumental e raízes de suporte' },

  // 13 Plants, Bushes, Flowers & Aquatic Flora (Kenney + plantgen)
  { id: 'shrub', category: 'prop', group: 'Plantas', label: 'Arbusto', color: '#4d9640', desc: 'Arbusto multifacetado com volume' },
  { id: 'berry_bush', category: 'prop', group: 'Plantas', label: 'Arbusto Frutas', color: '#c83e4d', desc: 'Arbusto verde cheio de frutinhas' },
  { id: 'fern', category: 'prop', group: 'Plantas', label: 'Samambaia', color: '#3f8f3b', desc: 'Roseta de folhas arqueadas' },
  { id: 'grass_tuft', category: 'prop', group: 'Plantas', label: 'Capim', color: '#6cb34b', desc: 'Tufo de lâminas que balançam' },
  { id: 'tall_grass', category: 'prop', group: 'Plantas', label: 'Capim Alto', color: '#b5a846', desc: 'Hastes altas com pontas douradas' },
  { id: 'reeds', category: 'prop', group: 'Plantas', label: 'Taboas', color: '#6c8e45', desc: 'Juncos aquáticos de margem' },
  { id: 'lily_pad', category: 'prop', group: 'Plantas', label: 'Vitória-Régia', color: '#48a04d', desc: 'Folha flutuante com flor de lótus' },
  { id: 'flower_patch', category: 'prop', group: 'Plantas', label: 'Flores Silvestres', color: '#f472b6', desc: 'Canteiro colorido com 5 flores' },
  { id: 'sunflower', category: 'prop', group: 'Plantas', label: 'Girassol', color: '#ffc629', desc: 'Haste alta com pétalas douradas' },
  { id: 'cactus_saguaro', category: 'prop', group: 'Plantas', label: 'Cacto Saguaro', color: '#3b8c4e', desc: 'Cacto com braços e flor no topo' },
  { id: 'agave', category: 'prop', group: 'Plantas', label: 'Agave', color: '#589c8a', desc: 'Roseta pontiaguda de deserto' },
  { id: 'toadstool_cluster', category: 'prop', group: 'Plantas', label: 'Cogumelos', color: '#e03131', desc: 'Trio de cogumelos de floresta' },
  { id: 'crystal_cluster', category: 'prop', group: 'Plantas', label: 'Cristais', color: '#7dd3fc', desc: 'Geodo com pontas translúcidas' },

  // 5 Rocks & Wood Props
  { id: 'boulder_mossy', category: 'prop', group: 'Rochas', label: 'Pedra Musgosa', color: '#7a858f', desc: 'Rochas facetadas com capa de musgo' },
  { id: 'rock_spire', category: 'prop', group: 'Rochas', label: 'Rocha Pontuda', color: '#6c7580', desc: 'Afloramento rochoso escarpado' },
  { id: 'stump', category: 'prop', group: 'Rochas', label: 'Toco', color: '#8a5a36', desc: 'Toco com anéis e fungos laterais' },
  { id: 'fallen_log', category: 'prop', group: 'Rochas', label: 'Tronco Caído', color: '#734d30', desc: 'Tronco musgoso de floresta' },
  { id: 'stepping_stones', category: 'prop', group: 'Rochas', label: 'Pedras de Rio', color: '#8d98a1', desc: 'Caminho de pedras lisas' },

  // 8 Village & Outdoor World Props (Quaternius + Kenney + Mint)
  { id: 'campfire', category: 'prop', group: 'Objetos', label: 'Fogueira', color: '#f97316', desc: 'Pedras, lenha cruzada e chamas vivas' },
  { id: 'lantern_post', category: 'prop', group: 'Objetos', label: 'Poste Lanterna', color: '#fde047', desc: 'Poste de madeira e lanterna acesa' },
  { id: 'barrel', category: 'prop', group: 'Objetos', label: 'Barril', color: '#9c6334', desc: 'Barril torneado com aros de ferro' },
  { id: 'crate', category: 'prop', group: 'Objetos', label: 'Caixote', color: '#b8824a', desc: 'Caixa de madeira com travessas' },
  { id: 'bench', category: 'prop', group: 'Objetos', label: 'Banco', color: '#8f5f38', desc: 'Banco de jardim em madeira e ferro' },
  { id: 'signpost', category: 'prop', group: 'Objetos', label: 'Placa', color: '#a87644', desc: 'Poste sinalizador com duas setas' },
  { id: 'fence_section', category: 'prop', group: 'Objetos', label: 'Cerca', color: '#946840', desc: 'Trecho rústico de cerca de madeira' },
  { id: 'wishing_well', category: 'prop', group: 'Objetos', label: 'Poço', color: '#7c8792', desc: 'Poço circular de pedra com telhado' },
];

export interface SwayTarget {
  obj: THREE.Object3D;
  baseRotX: number;
  baseRotZ: number;
  baseScaleY: number;
  amp: number;
  speed: number;
  phase: number;
  isFlame?: boolean;
}

export interface ProceduralAssetBuild {
  group: THREE.Group;
  swayTargets: SwayTarget[];
}

export class ProceduralAssetLibrary {
  private matCache = new Map<string, THREE.MeshStandardMaterial>();
  private disposed = false;

  private mat(
    color: string,
    opts?: {
      roughness?: number;
      metalness?: number;
      flatShading?: boolean;
      emissive?: string;
      emissiveIntensity?: number;
      transparent?: boolean;
      opacity?: number;
      side?: THREE.Side;
    }
  ): THREE.MeshStandardMaterial {
    const key = [
      color,
      (opts?.roughness ?? 0.85).toFixed(2),
      (opts?.metalness ?? 0.04).toFixed(2),
      opts?.flatShading ? 'f' : 's',
      opts?.emissive ?? '',
      (opts?.emissiveIntensity ?? 0).toFixed(2),
      opts?.transparent ? `t${(opts.opacity ?? 1).toFixed(2)}` : 'o',
      opts?.side ?? 0,
    ].join('|');
    const existing = this.matCache.get(key);
    if (existing) return existing;
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness: opts?.roughness ?? 0.85,
      metalness: opts?.metalness ?? 0.04,
      flatShading: opts?.flatShading ?? false,
      emissive: opts?.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: opts?.emissiveIntensity ?? 0,
      transparent: opts?.transparent ?? false,
      opacity: opts?.opacity ?? 1,
      side: opts?.side ?? THREE.FrontSide,
    });
    this.matCache.set(key, m);
    return m;
  }

  private addShadows(obj: THREE.Object3D, cast = true, receive = true): void {
    obj.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = cast;
        child.receiveShadow = receive;
      }
    });
  }

  /**
   * Generates a tapered curved tube along a 3D spline (inspired by plantgen's
   * tapered stem/branch geometry) with optional root flare at the base.
   */
  private buildTaperedBranch(
    points: THREE.Vector3[],
    rStart: number,
    rEnd: number,
    radialSegs: number,
    tubularSegs: number,
    flare = 1.0
  ): THREE.BufferGeometry {
    const curve = new THREE.CatmullRomCurve3(points);
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    const v = new THREE.Vector3();

    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      curve.getPointAt(t, p);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      const rootBoost = t < 0.22 ? 1 + (flare - 1) * Math.pow(1 - t / 0.22, 2) : 1;
      const radius = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85)) * rootBoost;

      for (let j = 0; j <= radialSegs; j++) {
        const phi = (j / radialSegs) * Math.PI * 2;
        const sin = Math.sin(phi);
        const cos = -Math.cos(phi);
        n.set(
          cos * N.x + sin * B.x,
          cos * N.y + sin * B.y,
          cos * N.z + sin * B.z
        ).normalize();
        v.copy(p).addScaledVector(n, radius);
        positions.push(v.x, v.y, v.z);
        normals.push(n.x, n.y, n.z);
        uvs.push(j / radialSegs, t);
      }
    }

    const stride = radialSegs + 1;
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeBoundingSphere();
    return geo;
  }

  /**
   * Sculpted faceted foliage cluster (Quaternius low-poly aesthetic) with gentle noise displacement.
   */
  private buildFoliageCluster(
    radius: number,
    rng: () => number,
    sx = 1,
    sy = 0.82,
    sz = 1,
    detail = 1
  ): THREE.BufferGeometry {
    const geo = new THREE.IcosahedronGeometry(radius, detail);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const jitter = 0.86 + (Math.sin(x * 7.1 + y * 5.3 + z * 6.7) * 0.5 + 0.5) * 0.24 + (rng() - 0.5) * 0.06;
      pos.setXYZ(i, x * sx * jitter, y * sy * jitter, z * sz * jitter);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Arched curved leaf frond (for palm trees, ferns, tropical plants).
   */
  private buildFrond(length: number, width: number, droop: number): THREE.BufferGeometry {
    const segs = 6;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = t * length;
      const y = Math.sin(t * Math.PI * 0.85) * length * 0.24 - Math.pow(t, 2.1) * droop * length;
      const w = Math.sin(Math.pow(t, 0.72) * Math.PI) * width * 0.5 + (t === 0 ? width * 0.1 : 0);
      positions.push(-w, y - w * 0.16, z);
      positions.push(0, y + 0.05 * (1 - t), z);
      positions.push(w, y - w * 0.16, z);
      uvs.push(0, t, 0.5, t, 1, t);
    }
    for (let i = 0; i < segs; i++) {
      const b = i * 3;
      indices.push(b, b + 3, b + 1, b + 1, b + 3, b + 4);
      indices.push(b + 1, b + 4, b + 2, b + 2, b + 4, b + 5);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  private addRootFlares(group: THREE.Group, count: number, radius: number, height: number, mat: THREE.Material, rng: () => number): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.4;
      const len = radius * (1.5 + rng() * 0.7);
      const rootGeo = this.buildTaperedBranch(
        [
          new THREE.Vector3(Math.cos(a) * radius * 0.45, height, Math.sin(a) * radius * 0.45),
          new THREE.Vector3(Math.cos(a) * len * 0.7, height * 0.35, Math.sin(a) * len * 0.7),
          new THREE.Vector3(Math.cos(a) * len, -0.05, Math.sin(a) * len),
        ],
        radius * 0.42,
        radius * 0.12,
        6,
        4
      );
      const mesh = new THREE.Mesh(rootGeo, mat);
      group.add(mesh);
    }
  }

  /**
   * Builds one of 16 complete botanical L-system procedural 3D trees.
   * Ground pivot is always bottom-center (y = 0).
   */
  public buildTree(species: TreeSpecies, seed: number): ProceduralAssetBuild {
    const rng = createRng(seed || 101);
    const group = new THREE.Group();
    const swayTargets: SwayTarget[] = [];

    const addSway = (obj: THREE.Object3D, amp = 0.035, speed = 1.15) => {
      swayTargets.push({
        obj,
        baseRotX: obj.rotation.x,
        baseRotZ: obj.rotation.z,
        baseScaleY: obj.scale.y,
        amp,
        speed: speed * (0.85 + rng() * 0.3),
        phase: rng() * Math.PI * 2,
      });
    };

    const vary = (palette: string[]) => palette[Math.floor(rng() * palette.length)];

    switch (species) {
      case 'oak':
      case 'giant': {
        const isGiant = species === 'giant';
        const h = isGiant ? 5.6 + rng() * 1.4 : 3.4 + rng() * 0.9;
        const rBase = isGiant ? 0.46 : 0.28;
        const barkMat = this.mat(isGiant ? '#4f3524' : '#6b4528', { roughness: 0.94, flatShading: true });
        const leanX = (rng() - 0.5) * (isGiant ? 0.6 : 0.38);
        const leanZ = (rng() - 0.5) * (isGiant ? 0.6 : 0.38);
        const trunkTop = new THREE.Vector3(leanX, h * 0.62, leanZ);
        const trunkGeo = this.buildTaperedBranch(
          [
            new THREE.Vector3(0, -0.05, 0),
            new THREE.Vector3(leanX * 0.3, h * 0.28, leanZ * 0.3),
            trunkTop,
          ],
          rBase,
          rBase * 0.48,
          8,
          6,
          1.45
        );
        group.add(new THREE.Mesh(trunkGeo, barkMat));
        this.addRootFlares(group, isGiant ? 5 : 3, rBase, isGiant ? 1.1 : 0.55, barkMat, rng);

        const canopy = new THREE.Group();
        canopy.position.copy(trunkTop);
        const leafPalette = isGiant
          ? ['#2d6a34', '#387d3c', '#459142']
          : ['#45943c', '#58a846', '#6cb84c'];
        const bCount = isGiant ? 6 : 4;
        for (let i = 0; i < bCount; i++) {
          const ang = (i / bCount) * Math.PI * 2 + rng() * 0.6;
          const bLen = (isGiant ? 2.1 : 1.25) * (0.85 + rng() * 0.35);
          const end = new THREE.Vector3(
            Math.cos(ang) * bLen,
            (isGiant ? 1.7 : 1.1) + rng() * 0.7,
            Math.sin(ang) * bLen
          );
          const bGeo = this.buildTaperedBranch(
            [
              new THREE.Vector3(0, -0.1, 0),
              new THREE.Vector3(end.x * 0.55, end.y * 0.52, end.z * 0.55),
              end,
            ],
            rBase * 0.36,
            rBase * 0.11,
            6,
            4
          );
          canopy.add(new THREE.Mesh(bGeo, barkMat));
          const cRad = (isGiant ? 1.55 : 1.05) * (0.85 + rng() * 0.35);
          const puff = new THREE.Mesh(
            this.buildFoliageCluster(cRad, rng, 1.12, 0.82, 1.12, 1),
            this.mat(vary(leafPalette), { roughness: 0.82, flatShading: true })
          );
          puff.position.copy(end);
          canopy.add(puff);
        }
        // Central sunlit crown
        const topCrown = new THREE.Mesh(
          this.buildFoliageCluster(isGiant ? 2.0 : 1.35, rng, 1.1, 0.88, 1.1, 1),
          this.mat(leafPalette[2], { roughness: 0.8, flatShading: true })
        );
        topCrown.position.set(0, isGiant ? 2.2 : 1.55, 0);
        canopy.add(topCrown);

        // Hanging vines on giant tree
        if (isGiant) {
          const vineMat = this.mat('#3d823b', { roughness: 0.88 });
          for (let v = 0; v < 4; v++) {
            const va = rng() * Math.PI * 2;
            const vr = 1.6 + rng() * 0.6;
            const vLen = 1.6 + rng() * 1.4;
            const vGeo = this.buildTaperedBranch(
              [
                new THREE.Vector3(Math.cos(va) * vr, 1.0, Math.sin(va) * vr),
                new THREE.Vector3(Math.cos(va) * (vr + 0.15), 1.0 - vLen * 0.5, Math.sin(va) * (vr + 0.15)),
                new THREE.Vector3(Math.cos(va) * vr, 1.0 - vLen, Math.sin(va) * vr),
              ],
              0.05,
              0.02,
              4,
              4
            );
            canopy.add(new THREE.Mesh(vGeo, vineMat));
          }
        }
        group.add(canopy);
        addSway(canopy, 0.028, 1.1);
        break;
      }

      case 'birch': {
        const h = 3.9 + rng() * 0.9;
        const barkMat = this.mat('#e8e4da', { roughness: 0.86, flatShading: true });
        const stripeMat = this.mat('#3a3532', { roughness: 0.95 });
        const lean = (rng() - 0.5) * 0.25;
        const trunkPts = [
          new THREE.Vector3(0, -0.05, 0),
          new THREE.Vector3(lean * 0.4, h * 0.35, -lean * 0.2),
          new THREE.Vector3(lean, h * 0.78, lean * 0.3),
        ];
        group.add(new THREE.Mesh(this.buildTaperedBranch(trunkPts, 0.2, 0.09, 7, 6, 1.2), barkMat));
        // Dark horizontal bark rings
        for (let i = 0; i < 6; i++) {
          const y = 0.4 + i * (h * 0.11);
          const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.165 - i * 0.012, 0.17 - i * 0.012, 0.08, 7), stripeMat);
          ring.position.set(lean * (y / h), y, 0);
          group.add(ring);
        }
        const canopy = new THREE.Group();
        canopy.position.set(lean, h * 0.7, lean * 0.2);
        const leafColors = ['#8ec24f', '#a6cf5b', '#79b044'];
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + rng() * 0.5;
          const r = 0.55 + rng() * 0.35;
          const puff = new THREE.Mesh(
            this.buildFoliageCluster(0.75 + rng() * 0.25, rng, 1.0, 1.15, 1.0, 1),
            this.mat(vary(leafColors), { roughness: 0.8, flatShading: true })
          );
          puff.position.set(Math.cos(a) * r, (i % 2) * 0.55 + rng() * 0.3, Math.sin(a) * r);
          canopy.add(puff);
        }
        group.add(canopy);
        addSway(canopy, 0.042, 1.35);
        break;
      }

      case 'pine':
      case 'redwood': {
        const isRed = species === 'redwood';
        const h = isRed ? 7.4 + rng() * 1.6 : 4.8 + rng() * 1.1;
        const rBase = isRed ? 0.52 : 0.26;
        const barkMat = this.mat(isRed ? '#6c3824' : '#573a24', { roughness: 0.94, flatShading: true });
        group.add(
          new THREE.Mesh(
            this.buildTaperedBranch(
              [new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0, h * 0.5, 0), new THREE.Vector3(0, h * 0.92, 0)],
              rBase,
              0.06,
              8,
              5,
              isRed ? 1.55 : 1.25
            ),
            barkMat
          )
        );
        if (isRed) this.addRootFlares(group, 5, rBase, 1.2, barkMat, rng);

        const tiers = isRed ? 6 : 5;
        const foliage = new THREE.Group();
        const pinePalette = isRed ? ['#234f34', '#2c613e', '#357348'] : ['#245f3b', '#2e7346', '#388551'];
        for (let i = 0; i < tiers; i++) {
          const t = i / (tiers - 1);
          const y = h * (isRed ? 0.38 : 0.26) + t * h * (isRed ? 0.58 : 0.66);
          const rad = (isRed ? 1.85 : 1.55) * (1 - t * 0.68);
          const tierH = (isRed ? 1.35 : 1.25) * (1 - t * 0.25);
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(rad, tierH, 7),
            this.mat(pinePalette[Math.min(2, i % 3)], { roughness: 0.84, flatShading: true })
          );
          cone.position.y = y;
          cone.rotation.y = i * 0.65 + rng() * 0.3;
          foliage.add(cone);
        }
        group.add(foliage);
        addSway(foliage, 0.02, 1.05);
        break;
      }

      case 'cherry': {
        const h = 3.5 + rng() * 0.7;
        const barkMat = this.mat('#4a2f34', { roughness: 0.92, flatShading: true });
        const top = new THREE.Vector3(0.45, h * 0.6, 0.15);
        group.add(
          new THREE.Mesh(
            this.buildTaperedBranch(
              [new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(-0.22, h * 0.32, 0.05), top],
              0.25,
              0.12,
              8,
              6,
              1.35
            ),
            barkMat
          )
        );
        const canopy = new THREE.Group();
        canopy.position.copy(top);
        const pinkPalette = ['#f8b4cb', '#f48fb1', '#fbcfe8', '#f06292'];
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + rng() * 0.4;
          const bEnd = new THREE.Vector3(Math.cos(a) * 1.25, 0.7 + rng() * 0.65, Math.sin(a) * 1.25);
          canopy.add(
            new THREE.Mesh(
              this.buildTaperedBranch(
                [new THREE.Vector3(0, -0.08, 0), new THREE.Vector3(bEnd.x * 0.5, 0.45, bEnd.z * 0.5), bEnd],
                0.11,
                0.04,
                6,
                4
              ),
              barkMat
            )
          );
          const bloom = new THREE.Mesh(
            this.buildFoliageCluster(0.88 + rng() * 0.3, rng, 1.22, 0.68, 1.15, 1),
            this.mat(vary(pinkPalette), { roughness: 0.74, flatShading: true })
          );
          bloom.position.copy(bEnd);
          canopy.add(bloom);
        }
        const crown = new THREE.Mesh(
          this.buildFoliageCluster(1.2, rng, 1.18, 0.72, 1.18, 1),
          this.mat('#f8b4cb', { roughness: 0.74, flatShading: true })
        );
        crown.position.set(0, 1.25, 0);
        canopy.add(crown);
        group.add(canopy);
        addSway(canopy, 0.036, 1.25);
        break;
      }

      case 'autumn': {
        const h = 3.6 + rng() * 0.8;
        const barkMat = this.mat('#5c3a24', { roughness: 0.94, flatShading: true });
        const top = new THREE.Vector3((rng() - 0.5) * 0.3, h * 0.58, (rng() - 0.5) * 0.3);
        group.add(new THREE.Mesh(this.buildTaperedBranch([new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0, h * 0.3, 0), top], 0.27, 0.13, 8, 5, 1.35), barkMat));
        const canopy = new THREE.Group();
        canopy.position.copy(top);
        const autumnPalette = ['#e66a1e', '#d63e22', '#f2a424', '#c94f1c'];
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + rng() * 0.5;
          const end = new THREE.Vector3(Math.cos(a) * 1.1, 0.85 + rng() * 0.5, Math.sin(a) * 1.1);
          canopy.add(new THREE.Mesh(this.buildTaperedBranch([new THREE.Vector3(0, -0.08, 0), end], 0.1, 0.04, 5, 3), barkMat));
          const leaf = new THREE.Mesh(this.buildFoliageCluster(0.95 + rng() * 0.25, rng, 1.1, 0.86, 1.1, 1), this.mat(vary(autumnPalette), { roughness: 0.82, flatShading: true }));
          leaf.position.copy(end);
          canopy.add(leaf);
        }
        const topPuff = new THREE.Mesh(this.buildFoliageCluster(1.22, rng, 1.05, 0.9, 1.05, 1), this.mat('#f2a424', { roughness: 0.8, flatShading: true }));
        topPuff.position.set(0, 1.5, 0);
        canopy.add(topPuff);
        group.add(canopy);
        addSway(canopy, 0.032, 1.15);
        break;
      }

      case 'jungle': {
        const h = 5.4 + rng() * 1.2;
        const barkMat = this.mat('#5d4128', { roughness: 0.95, flatShading: true });
        const top = new THREE.Vector3((rng() - 0.5) * 0.6, h * 0.78, (rng() - 0.5) * 0.6);
        group.add(new THREE.Mesh(this.buildTaperedBranch([new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(-0.3, h * 0.4, 0.25), top], 0.34, 0.16, 7, 7, 1.45), barkMat));
        this.addRootFlares(group, 4, 0.34, 0.9, barkMat, rng);
        const canopy = new THREE.Group();
        const jPalette = ['#237a31', '#2f943c', '#3eab45'];
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const p = new THREE.Mesh(this.buildFoliageCluster(1.1 + rng() * 0.35, rng, 1.35, 0.58, 1.25, 1), this.mat(vary(jPalette), { roughness: 0.82, flatShading: true }));
          p.position.set(top.x + Math.cos(a) * 1.2, top.y + 0.45 + (i % 2) * 0.35, top.z + Math.sin(a) * 1.2);
          canopy.add(p);
        }
        // Hanging jungle vines
        const vineMat = this.mat('#358c38', { roughness: 0.88 });
        for (let i = 0; i < 5; i++) {
          const va = rng() * Math.PI * 2;
          const vr = 1.25 + rng() * 0.55;
          const vl = 1.8 + rng() * 1.5;
          const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.018, vl, 4), vineMat);
          vine.position.set(top.x + Math.cos(va) * vr, top.y - vl * 0.5, top.z + Math.sin(va) * vr);
          canopy.add(vine);
        }
        group.add(canopy);
        addSway(canopy, 0.025, 1.1);
        break;
      }

      case 'acacia': {
        const h = 3.5 + rng() * 0.7;
        const barkMat = this.mat('#6d5642', { roughness: 0.94, flatShading: true });
        const mid = new THREE.Vector3(0.42, h * 0.55, 0.1);
        group.add(new THREE.Mesh(this.buildTaperedBranch([new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0.18, h * 0.25, 0.05), mid], 0.24, 0.13, 7, 5, 1.3), barkMat));
        const canopy = new THREE.Group();
        canopy.position.copy(mid);
        const aPalette = ['#8ca63c', '#769132', '#a1b54a'];
        const arms: Array<[number, number, number]> = [
          [1.6 - mid.x, h * 0.92 - mid.y, 0.4 - mid.z],
          [-1.3 - mid.x, h * 0.85 - mid.y, -0.7 - mid.z],
          [0.1 - mid.x, h * 1.0 - mid.y, -1.2 - mid.z],
        ];
        for (const [ax, ay, az] of arms) {
          const end = new THREE.Vector3(ax, ay, az);
          canopy.add(new THREE.Mesh(this.buildTaperedBranch([new THREE.Vector3(0, -0.06, 0), end], 0.11, 0.05, 5, 4), barkMat));
          const disc = new THREE.Mesh(this.buildFoliageCluster(1.25 + rng() * 0.3, rng, 1.45, 0.32, 1.35, 1), this.mat(vary(aPalette), { roughness: 0.84, flatShading: true }));
          disc.position.copy(end);
          canopy.add(disc);
        }
        group.add(canopy);
        addSway(canopy, 0.026, 1.2);
        break;
      }

      case 'baobab': {
        const barkMat = this.mat('#7d6754', { roughness: 0.95, flatShading: true });
        const pts = [
          new THREE.Vector2(0.01, -0.05),
          new THREE.Vector2(0.85, 0.0),
          new THREE.Vector2(0.92, 0.8),
          new THREE.Vector2(0.78, 2.0),
          new THREE.Vector2(0.62, 3.0),
          new THREE.Vector2(0.45, 3.6),
          new THREE.Vector2(0.01, 3.65),
        ];
        group.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 9), barkMat));
        const canopy = new THREE.Group();
        canopy.position.set(0, 3.3, 0);
        const bColors = ['#7c8f43', '#6b7d39', '#8da14e'];
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + rng() * 0.5;
          const end = new THREE.Vector3(Math.cos(a) * 1.45, 1.05 + rng() * 0.4, Math.sin(a) * 1.45);
          canopy.add(new THREE.Mesh(this.buildTaperedBranch([new THREE.Vector3(0, 0, 0), end], 0.22, 0.08, 6, 3), barkMat));
          const tuft = new THREE.Mesh(this.buildFoliageCluster(0.95, rng, 1.4, 0.48, 1.35, 1), this.mat(vary(bColors), { roughness: 0.84, flatShading: true }));
          tuft.position.copy(end);
          canopy.add(tuft);
        }
        group.add(canopy);
        addSway(canopy, 0.018, 0.95);
        break;
      }

      case 'palm': {
        const h = 4.2 + rng() * 1.0;
        const curveX = (rng() > 0.5 ? 1 : -1) * (0.65 + rng() * 0.5);
        const top = new THREE.Vector3(curveX, h, (rng() - 0.5) * 0.5);
        const barkMat = this.mat('#99734e', { roughness: 0.92, flatShading: true });
        group.add(
          new THREE.Mesh(
            this.buildTaperedBranch(
              [new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(curveX * 0.25, h * 0.48, 0), top],
              0.24,
              0.11,
              7,
              8,
              1.35
            ),
            barkMat
          )
        );
        // Coconuts cluster
        const cocoMat = this.mat('#593b21', { roughness: 0.88, flatShading: true });
        for (let c = 0; c < 3; c++) {
          const ca = (c / 3) * Math.PI * 2;
          const coco = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), cocoMat);
          coco.position.set(top.x + Math.cos(ca) * 0.18, top.y - 0.14, top.z + Math.sin(ca) * 0.18);
          group.add(coco);
        }
        // Arched sculpted fronds
        const crown = new THREE.Group();
        crown.position.copy(top);
        const frondGeo = this.buildFrond(2.25, 0.62, 0.44);
        const fMatA = this.mat('#3ca34d', { roughness: 0.72, side: THREE.DoubleSide, flatShading: true });
        const fMatB = this.mat('#2f8540', { roughness: 0.76, side: THREE.DoubleSide, flatShading: true });
        for (let i = 0; i < 7; i++) {
          const f = new THREE.Mesh(frondGeo, i % 2 === 0 ? fMatA : fMatB);
          f.rotation.y = (i / 7) * Math.PI * 2 + rng() * 0.22;
          f.rotation.x = -0.18 + (i % 2) * 0.22;
          crown.add(f);
        }
        group.add(crown);
        addSway(crown, 0.05, 1.4);
        break;
      }

      case 'bamboo': {
        const stalkMat = this.mat('#6fa83a', { roughness: 0.62 });
        const nodeMat = this.mat('#4d7a26', { roughness: 0.78 });
        const leafMat = this.mat('#569934', { roughness: 0.76, flatShading: true, side: THREE.DoubleSide });
        const leafGeo = this.buildFrond(0.95, 0.24, 0.28);
        for (let i = 0; i < 5; i++) {
          const ox = (rng() - 0.5) * 1.1;
          const oz = (rng() - 0.5) * 1.1;
          const segs = 4 + Math.floor(rng() * 3);
          const stalk = new THREE.Group();
          stalk.position.set(ox, 0, oz);
          for (let s = 0; s < segs; s++) {
            const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.78, 7), stalkMat);
            seg.position.y = s * 0.8 + 0.39;
            stalk.add(seg);
            const node = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 7), nodeMat);
            node.position.y = (s + 1) * 0.8;
            stalk.add(node);
            if (s >= segs - 2) {
              for (let l = 0; l < 2; l++) {
                const lf = new THREE.Mesh(leafGeo, leafMat);
                lf.position.y = (s + 1) * 0.8;
                lf.rotation.y = rng() * Math.PI * 2;
                stalk.add(lf);
              }
            }
          }
          group.add(stalk);
          addSway(stalk, 0.045, 1.5);
        }
        break;
      }

      case 'mushroom': {
        const capColor = rng() > 0.3 ? '#d62828' : '#7b2cbf';
        const stemMat = this.mat('#efe3cf', { roughness: 0.88, flatShading: true });
        const capMat = this.mat(capColor, { roughness: 0.72, flatShading: true });
        const dotMat = this.mat('#f8f9fa', { roughness: 0.75 });
        const stemPts = [
          new THREE.Vector2(0.01, -0.05),
          new THREE.Vector2(0.45, 0.0),
          new THREE.Vector2(0.32, 1.4),
          new THREE.Vector2(0.28, 2.5),
          new THREE.Vector2(0.01, 2.55),
        ];
        group.add(new THREE.Mesh(new THREE.LatheGeometry(stemPts, 9), stemMat));
        const capPts = [
          new THREE.Vector2(0.01, 1.05),
          new THREE.Vector2(0.95, 0.92),
          new THREE.Vector2(1.55, 0.32),
          new THREE.Vector2(1.62, 0.0),
          new THREE.Vector2(0.3, -0.08),
        ];
        const cap = new THREE.Mesh(new THREE.LatheGeometry(capPts, 10), capMat);
        cap.position.y = 2.35;
        group.add(cap);
        for (let d = 0; d < 7; d++) {
          const da = (d / 7) * Math.PI * 2;
          const dr = 0.65 + (d % 2) * 0.45;
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), dotMat);
          dot.position.set(Math.cos(da) * dr, 3.05 - (d % 2) * 0.25, Math.sin(da) * dr);
          dot.scale.set(1, 0.45, 1);
          group.add(dot);
        }
        break;
      }

      case 'crystal': {
        const rockMat = this.mat('#3d4859', { roughness: 0.88, flatShading: true });
        const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), rockMat);
        base.position.y = 0.35;
        base.scale.set(1.2, 0.65, 1.2);
        group.add(base);
        const colors = ['#38bdf8', '#7dd3fc', '#a855f7'];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + rng() * 0.3;
          const ch = i === 0 ? 3.8 : 1.7 + rng() * 1.6;
          const cr = i === 0 ? 0.38 : 0.2 + rng() * 0.14;
          const col = colors[i % colors.length];
          const cMat = this.mat(col, {
            roughness: 0.16,
            metalness: 0.18,
            flatShading: true,
            emissive: col,
            emissiveIntensity: 0.32,
          });
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, cr, ch, 6), cMat);
          const dist = i === 0 ? 0 : 0.42 + rng() * 0.25;
          spire.position.set(Math.cos(a) * dist, ch * 0.45 + 0.2, Math.sin(a) * dist);
          spire.rotation.set((rng() - 0.5) * 0.36, rng() * Math.PI, (rng() - 0.5) * 0.36);
          group.add(spire);
        }
        break;
      }

      case 'dead':
      case 'petrified': {
        const isPet = species === 'petrified';
        const barkMat = this.mat(isPet ? '#473e42' : '#73604f', { roughness: 0.96, flatShading: true });
        const top = new THREE.Vector3(0.3, 2.8, -0.15);
        group.add(new THREE.Mesh(this.buildTaperedBranch([new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(-0.18, 1.4, 0.12), top], 0.3, 0.12, 7, 6, 1.4), barkMat));
        this.addRootFlares(group, 4, 0.3, 0.65, barkMat, rng);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + rng() * 0.5;
          const end = new THREE.Vector3(top.x + Math.cos(a) * (1.0 + rng() * 0.5), 3.4 + rng() * 0.9, top.z + Math.sin(a) * (1.0 + rng() * 0.5));
          group.add(new THREE.Mesh(this.buildTaperedBranch([new THREE.Vector3(top.x * 0.6, 2.1 + (i % 2) * 0.45, top.z * 0.6), end], 0.1, 0.025, 5, 4), barkMat));
        }
        if (isPet) {
          const emberMat = this.mat('#f97316', { roughness: 0.3, emissive: '#f97316', emissiveIntensity: 0.85 });
          const vein = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.42), emberMat);
          vein.position.set(0, 1.15, 0);
          group.add(vein);
        }
        break;
      }
    }

    this.addShadows(group, true, true);
    return { group, swayTargets };
  }

  /**
   * Builds one of 26 composite plants, bushes, flowers, rocks & world props
   * (inspired by Quaternius, Kenney & Mint free-3d-models).
   */
  public buildProp(kind: ProceduralPropKind, seed: number): ProceduralAssetBuild {
    const rng = createRng(seed || 202);
    const group = new THREE.Group();
    const swayTargets: SwayTarget[] = [];

    const addSway = (obj: THREE.Object3D, amp = 0.055, speed = 1.6, isFlame = false) => {
      swayTargets.push({
        obj,
        baseRotX: obj.rotation.x,
        baseRotZ: obj.rotation.z,
        baseScaleY: obj.scale.y,
        amp,
        speed: speed * (0.85 + rng() * 0.3),
        phase: rng() * Math.PI * 2,
        isFlame,
      });
    };

    switch (kind) {
      case 'shrub':
      case 'berry_bush': {
        const gPal = ['#3d8536', '#4d9a40', '#5eb04a'];
        const clusters = 4;
        for (let i = 0; i < clusters; i++) {
          const a = (i / clusters) * Math.PI * 2 + rng() * 0.5;
          const r = i === 0 ? 0 : 0.36;
          const size = i === 0 ? 0.52 : 0.38 + rng() * 0.1;
          const m = new THREE.Mesh(
            this.buildFoliageCluster(size, rng, 1.1, 0.85, 1.1, 1),
            this.mat(gPal[i % gPal.length], { roughness: 0.84, flatShading: true })
          );
          m.position.set(Math.cos(a) * r, size * 0.6, Math.sin(a) * r);
          group.add(m);
        }
        if (kind === 'berry_bush') {
          const berryMat = this.mat(rng() > 0.35 ? '#e03131' : '#3b82f6', { roughness: 0.35, metalness: 0.05 });
          for (let b = 0; b < 8; b++) {
            const ba = rng() * Math.PI * 2;
            const br = 0.36 + rng() * 0.25;
            const berry = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), berryMat);
            berry.position.set(Math.cos(ba) * br, 0.28 + rng() * 0.38, Math.sin(ba) * br);
            group.add(berry);
          }
        }
        addSway(group, 0.025, 1.3);
        break;
      }

      case 'fern': {
        const frondGeo = this.buildFrond(0.95, 0.28, 0.35);
        const fMat = this.mat('#3d8f38', { roughness: 0.78, flatShading: true, side: THREE.DoubleSide });
        for (let i = 0; i < 8; i++) {
          const f = new THREE.Mesh(frondGeo, fMat);
          f.rotation.y = (i / 8) * Math.PI * 2 + rng() * 0.2;
          f.rotation.x = -0.35 - (i % 2) * 0.2;
          f.position.y = 0.06;
          group.add(f);
        }
        addSway(group, 0.045, 1.8);
        break;
      }

      case 'grass_tuft':
      case 'tall_grass': {
        const isTall = kind === 'tall_grass';
        const blades = isTall ? 7 : 6;
        const hBase = isTall ? 0.95 : 0.48;
        const colors = isTall ? ['#8ca83e', '#b5a846', '#749635'] : ['#5ca842', '#6cb84c', '#4b8f38'];
        for (let i = 0; i < blades; i++) {
          const h = hBase * (0.7 + rng() * 0.5);
          const blade = new THREE.Mesh(
            new THREE.ConeGeometry(0.065, h, 4),
            this.mat(colors[i % colors.length], { roughness: 0.82, flatShading: true })
          );
          const a = (i / blades) * Math.PI * 2 + rng() * 0.5;
          blade.position.set(Math.cos(a) * 0.16, h * 0.46, Math.sin(a) * 0.16);
          blade.rotation.set((rng() - 0.5) * 0.38, a, (rng() - 0.5) * 0.38);
          group.add(blade);
        }
        addSway(group, isTall ? 0.09 : 0.07, 2.0);
        break;
      }

      case 'reeds': {
        const stalkMat = this.mat('#6c8e45', { roughness: 0.82 });
        const headMat = this.mat('#6b4226', { roughness: 0.95 });
        for (let i = 0; i < 5; i++) {
          const h = 1.15 + rng() * 0.65;
          const ox = (rng() - 0.5) * 0.55;
          const oz = (rng() - 0.5) * 0.55;
          const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.036, h, 5), stalkMat);
          stalk.position.set(ox, h * 0.5, oz);
          stalk.rotation.set((rng() - 0.5) * 0.12, 0, (rng() - 0.5) * 0.12);
          group.add(stalk);
          if (i < 3) {
            const head = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 6), headMat);
            head.position.set(ox, h - 0.16, oz);
            group.add(head);
          }
        }
        addSway(group, 0.065, 1.55);
        break;
      }

      case 'lily_pad': {
        const padMat = this.mat('#449646', { roughness: 0.62, flatShading: true });
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 12, 1, false, 0.25, Math.PI * 1.85), padMat);
        pad.position.y = 0.04;
        group.add(pad);
        if (rng() > 0.35) {
          const pMat = this.mat(rng() > 0.5 ? '#f9a8d4' : '#ffffff', { roughness: 0.55, flatShading: true });
          for (let i = 0; i < 6; i++) {
            const petal = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 4), pMat);
            const a = (i / 6) * Math.PI * 2;
            petal.position.set(Math.cos(a) * 0.1, 0.14, Math.sin(a) * 0.1);
            petal.rotation.z = Math.cos(a) * 0.65;
            petal.rotation.x = Math.sin(a) * 0.65;
            group.add(petal);
          }
          const core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), this.mat('#ffc629', { roughness: 0.6 }));
          core.position.y = 0.14;
          group.add(core);
        }
        break;
      }

      case 'flower_patch': {
        const stemMat = this.mat('#468f3c', { roughness: 0.85 });
        const fColors = ['#ef476f', '#ffc629', '#a855f7', '#38bdf8', '#f97316', '#ffffff'];
        for (let i = 0; i < 5; i++) {
          const ox = (rng() - 0.5) * 0.72;
          const oz = (rng() - 0.5) * 0.72;
          const h = 0.32 + rng() * 0.28;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, h, 4), stemMat);
          stem.position.set(ox, h * 0.5, oz);
          group.add(stem);
          const col = fColors[Math.floor(rng() * fColors.length)];
          const pMat = this.mat(col, { roughness: 0.65, flatShading: true });
          for (let p = 0; p < 5; p++) {
            const pa = (p / 5) * Math.PI * 2;
            const petal = new THREE.Mesh(new THREE.SphereGeometry(0.065, 5, 4), pMat);
            petal.position.set(ox + Math.cos(pa) * 0.08, h + 0.02, oz + Math.sin(pa) * 0.08);
            petal.scale.set(1, 0.4, 1);
            group.add(petal);
          }
          const center = new THREE.Mesh(new THREE.SphereGeometry(0.055, 5, 4), this.mat('#ffc629', { roughness: 0.6 }));
          center.position.set(ox, h + 0.04, oz);
          group.add(center);
        }
        addSway(group, 0.06, 1.9);
        break;
      }

      case 'sunflower': {
        const stemMat = this.mat('#448f38', { roughness: 0.84 });
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 1.45, 6), stemMat);
        stem.position.y = 0.72;
        group.add(stem);
        const head = new THREE.Group();
        head.position.set(0, 1.45, 0.06);
        head.rotation.x = 0.25;
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 10), this.mat('#4a2c18', { roughness: 0.95 }));
        disc.rotation.x = Math.PI / 2;
        head.add(disc);
        const pMat = this.mat('#ffc629', { roughness: 0.6, flatShading: true });
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const petal = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 4), pMat);
          petal.position.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, -0.01);
          petal.rotation.z = a - Math.PI / 2;
          head.add(petal);
        }
        group.add(head);
        addSway(group, 0.05, 1.45);
        break;
      }

      case 'cactus_saguaro': {
        const cMat = this.mat('#358a48', { roughness: 0.78, flatShading: true });
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.6, 5, 8), cMat);
        body.position.y = 1.0;
        group.add(body);
        const armL = new THREE.Mesh(this.buildTaperedBranch([new THREE.Vector3(-0.18, 0.85, 0), new THREE.Vector3(-0.56, 0.92, 0), new THREE.Vector3(-0.56, 1.55, 0)], 0.14, 0.13, 7, 5), cMat);
        group.add(armL);
        const armR = new THREE.Mesh(this.buildTaperedBranch([new THREE.Vector3(0.18, 1.15, 0), new THREE.Vector3(0.54, 1.2, 0), new THREE.Vector3(0.54, 1.72, 0)], 0.13, 0.12, 7, 5), cMat);
        group.add(armR);
        const flower = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), this.mat('#ef476f', { roughness: 0.65, flatShading: true }));
        flower.position.y = 2.02;
        group.add(flower);
        break;
      }

      case 'agave': {
        const aMat = this.mat('#4f9482', { roughness: 0.74, flatShading: true });
        for (let ring = 0; ring < 2; ring++) {
          const n = ring === 0 ? 7 : 5;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + ring * 0.4;
            const len = ring === 0 ? 0.78 : 0.56;
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, len, 4), aMat);
            spike.position.set(Math.cos(a) * 0.22, len * 0.36, Math.sin(a) * 0.22);
            spike.rotation.z = -Math.cos(a) * (ring === 0 ? 0.92 : 0.48);
            spike.rotation.x = Math.sin(a) * (ring === 0 ? 0.92 : 0.48);
            group.add(spike);
          }
        }
        break;
      }

      case 'toadstool_cluster': {
        const stemMat = this.mat('#f0e4d0', { roughness: 0.88 });
        const capMat = this.mat('#e03131', { roughness: 0.68, flatShading: true });
        const specs = [
          [0, 0, 0.48, 0.28],
          [0.28, 0.18, 0.32, 0.2],
          [-0.24, 0.22, 0.26, 0.16],
        ];
        for (const [ox, oz, h, r] of specs) {
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.44, h, 6), stemMat);
          stem.position.set(ox, h * 0.5, oz);
          group.add(stem);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(r, r * 0.95, 7), capMat);
          cap.position.set(ox, h + r * 0.16, oz);
          group.add(cap);
        }
        break;
      }

      case 'crystal_cluster': {
        const rockMat = this.mat('#475161', { roughness: 0.9, flatShading: true });
        const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), rockMat);
        base.scale.set(1.2, 0.5, 1.1);
        base.position.y = 0.12;
        group.add(base);
        const colors = ['#38bdf8', '#a855f7', '#7dd3fc'];
        for (let i = 0; i < 4; i++) {
          const c = colors[i % colors.length];
          const ch = 0.55 + rng() * 0.65;
          const spire = new THREE.Mesh(
            new THREE.CylinderGeometry(0.02, 0.14, ch, 6),
            this.mat(c, { roughness: 0.16, metalness: 0.2, flatShading: true, emissive: c, emissiveIntensity: 0.35 })
          );
          const a = (i / 4) * Math.PI * 2;
          spire.position.set(Math.cos(a) * 0.16, ch * 0.45 + 0.1, Math.sin(a) * 0.16);
          spire.rotation.set((rng() - 0.5) * 0.45, a, (rng() - 0.5) * 0.45);
          group.add(spire);
        }
        break;
      }

      case 'boulder_mossy': {
        const rockMat = this.mat('#7b858f', { roughness: 0.92, flatShading: true });
        const mossMat = this.mat('#589942', { roughness: 0.88, flatShading: true });
        const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), rockMat);
        main.scale.set(1.25, 0.78, 1.05);
        main.position.y = 0.35;
        main.rotation.set(rng(), rng(), rng());
        group.add(main);
        const side = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), rockMat);
        side.position.set(0.55, 0.2, 0.22);
        group.add(side);
        const moss = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), mossMat);
        moss.scale.set(1.1, 0.32, 0.95);
        moss.position.set(-0.08, 0.68, 0.05);
        group.add(moss);
        break;
      }

      case 'rock_spire': {
        const rMat = this.mat('#68717d', { roughness: 0.94, flatShading: true });
        const s1 = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.0, 6), rMat);
        s1.position.y = 0.95;
        group.add(s1);
        const s2 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.2, 5), rMat);
        s2.position.set(0.45, 0.55, 0.2);
        s2.rotation.z = -0.25;
        group.add(s2);
        break;
      }

      case 'stump': {
        const barkMat = this.mat('#6c482c', { roughness: 0.94, flatShading: true });
        const topMat = this.mat('#d6b180', { roughness: 0.86 });
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.52, 0.62, 8), barkMat);
        trunk.position.y = 0.31;
        group.add(trunk);
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 8), topMat);
        ring.position.y = 0.62;
        group.add(ring);
        const shelf = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 6), this.mat('#e9d4b0', { roughness: 0.85 }));
        shelf.position.set(0.38, 0.32, 0.12);
        group.add(shelf);
        break;
      }

      case 'fallen_log': {
        const barkMat = this.mat('#664329', { roughness: 0.95, flatShading: true });
        const mossMat = this.mat('#4f8f3e', { roughness: 0.88, flatShading: true });
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 1.85, 8), barkMat);
        log.rotation.z = Math.PI / 2;
        log.position.y = 0.26;
        group.add(log);
        const moss = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), mossMat);
        moss.scale.set(1.6, 0.38, 0.8);
        moss.position.set(-0.2, 0.5, 0);
        group.add(moss);
        break;
      }

      case 'stepping_stones': {
        const sMat = this.mat('#8c96a0', { roughness: 0.88, flatShading: true });
        const coords: Array<[number, number, number]> = [
          [-0.45, -0.25, 0.32],
          [0.05, 0.12, 0.28],
          [0.52, -0.1, 0.24],
        ];
        for (const [x, z, r] of coords) {
          const st = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, 0.1, 7), sMat);
          st.position.set(x, 0.05, z);
          group.add(st);
        }
        break;
      }

      case 'campfire': {
        const rockMat = this.mat('#6b7280', { roughness: 0.92, flatShading: true });
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), rockMat);
          st.position.set(Math.cos(a) * 0.52, 0.1, Math.sin(a) * 0.52);
          group.add(st);
        }
        const logMat = this.mat('#473020', { roughness: 0.96 });
        for (let i = 0; i < 3; i++) {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.85, 6), logMat);
          log.position.y = 0.14;
          log.rotation.z = Math.PI / 2 - 0.18;
          log.rotation.y = (i / 3) * Math.PI;
          group.add(log);
        }
        const flameGroup = new THREE.Group();
        flameGroup.position.y = 0.18;
        const fOuter = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, 0.72, 6),
          this.mat('#f97316', { roughness: 0.2, emissive: '#f97316', emissiveIntensity: 1.4, flatShading: true })
        );
        fOuter.position.y = 0.3;
        const fInner = new THREE.Mesh(
          new THREE.ConeGeometry(0.15, 0.45, 5),
          this.mat('#fde047', { roughness: 0.1, emissive: '#fde047', emissiveIntensity: 1.6, flatShading: true })
        );
        fInner.position.y = 0.22;
        flameGroup.add(fOuter, fInner);
        group.add(flameGroup);
        addSway(flameGroup, 0.08, 5.2, true);
        break;
      }

      case 'lantern_post': {
        const woodMat = this.mat('#614027', { roughness: 0.9 });
        const ironMat = this.mat('#2e3440', { roughness: 0.42, metalness: 0.78 });
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.3, 0.16), woodMat);
        post.position.y = 1.15;
        group.add(post);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.09), ironMat);
        arm.position.set(0.28, 2.18, 0);
        group.add(arm);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 4), ironMat);
        cap.position.set(0.56, 2.02, 0);
        group.add(cap);
        const glass = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.32, 0.24),
          this.mat('#fde68a', { roughness: 0.18, emissive: '#fbbf24', emissiveIntensity: 1.35 })
        );
        glass.position.set(0.56, 1.78, 0);
        group.add(glass);
        break;
      }

      case 'barrel': {
        const pts = [
          new THREE.Vector2(0.01, 0),
          new THREE.Vector2(0.32, 0),
          new THREE.Vector2(0.4, 0.45),
          new THREE.Vector2(0.32, 0.9),
          new THREE.Vector2(0.01, 0.9),
        ];
        group.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 10), this.mat('#996236', { roughness: 0.86, flatShading: true })));
        const hoopMat = this.mat('#343a44', { roughness: 0.45, metalness: 0.75 });
        for (const hy of [0.18, 0.72]) {
          const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 10), hoopMat);
          hoop.position.y = hy;
          group.add(hoop);
        }
        break;
      }

      case 'crate': {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.84, 0.84), this.mat('#b8824a', { roughness: 0.88 }));
        body.position.y = 0.42;
        group.add(body);
        const frameMat = this.mat('#80542c', { roughness: 0.9 });
        for (const oy of [0.06, 0.78]) {
          const rim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.9), frameMat);
          rim.position.y = oy;
          group.add(rim);
        }
        break;
      }

      case 'bench': {
        const woodMat = this.mat('#8f5f38', { roughness: 0.84 });
        const ironMat = this.mat('#2d333d', { roughness: 0.45, metalness: 0.72 });
        const seat = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.09, 0.46), woodMat);
        seat.position.y = 0.46;
        group.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.42, 0.08), woodMat);
        back.position.set(0, 0.76, -0.2);
        back.rotation.x = -0.15;
        group.add(back);
        for (const lx of [-0.62, 0.62]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.42), ironMat);
          leg.position.set(lx, 0.23, 0);
          group.add(leg);
        }
        break;
      }

      case 'signpost': {
        const postMat = this.mat('#6b482c', { roughness: 0.92 });
        const plankMat = this.mat('#c2945c', { roughness: 0.84 });
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 0.14), postMat);
        post.position.y = 0.82;
        group.add(post);
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.07), plankMat);
        p1.position.set(0.24, 1.38, 0.08);
        group.add(p1);
        const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.07), plankMat);
        p2.position.set(-0.22, 1.08, -0.08);
        p2.rotation.y = 0.35;
        group.add(p2);
        break;
      }

      case 'fence_section': {
        const woodMat = this.mat('#8c623d', { roughness: 0.92 });
        for (const px of [-0.9, 0, 0.9]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.16), woodMat);
          post.position.set(px, 0.47, 0);
          group.add(post);
        }
        for (const ry of [0.35, 0.72]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.1, 0.07), woodMat);
          rail.position.y = ry;
          group.add(rail);
        }
        break;
      }

      case 'wishing_well': {
        const stoneMat = this.mat('#7d8792', { roughness: 0.92, flatShading: true });
        const woodMat = this.mat('#734c2d', { roughness: 0.88 });
        const roofMat = this.mat('#b53d32', { roughness: 0.8, flatShading: true });
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.78, 10, 1, true), stoneMat);
        ring.material = this.mat('#7d8792', { roughness: 0.92, flatShading: true, side: THREE.DoubleSide });
        ring.position.y = 0.39;
        group.add(ring);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 6, 10), stoneMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.78;
        group.add(rim);
        const water = new THREE.Mesh(new THREE.CircleGeometry(0.86, 10), this.mat('#2b8cbe', { roughness: 0.12, metalness: 0.15 }));
        water.rotation.x = -Math.PI / 2;
        water.position.y = 0.42;
        group.add(water);
        for (const px of [-0.88, 0.88]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 0.16), woodMat);
          post.position.set(px, 1.48, 0);
          group.add(post);
        }
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.95, 4), roofMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 2.65;
        group.add(roof);
        break;
      }
    }

    this.addShadows(group, true, true);
    return { group, swayTargets };
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const m of this.matCache.values()) m.dispose();
    this.matCache.clear();
  }
}
