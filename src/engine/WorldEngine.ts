import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { sound } from '../core/audio';
import {
  COLORS,
  DEFAULT_HOTBAR,
  DEFAULT_SETTINGS,
  GROUND_TYPES,
  PLATE_HEIGHT,
  PREFABS,
  SHAPES,
  SKY_PRESETS,
  TEXTURES,
  TOOL_MAP,
} from '../core/catalog';
import {
  disposeAllGeometries,
  getShapeEdges,
  getShapeGeometry,
  setHollowBricksEnabled,
} from '../core/geometry';
import { DEFAULT_WORLD_GEN, generateProceduralWorld } from '../core/procedural';
import { buildProceduralStructure } from '../core/structures';
import {
  disposeAllTextureResources,
  getBlockMaterial,
  setTextureMaxAnisotropy,
  updateAllMaterialEnvironment,
} from '../core/textures';
import {
  blockCenterWorld,
  buildCircle,
  buildPyramid,
  buildShell,
  buildSpan,
  cellKey,
  cloneBlockData,
  computeLightingParams,
  computePaste,
  computePlacement,
  extents,
  gridDims,
  isFree,
  isInsidePlayer,
  mirrorBricks,
  nextZoom,
  occupiedKeys,
  rectEdges,
  stackLevels,
  zoomToFov,
} from '../core/voxelMath';
import { generateWorldId, loadWorldData, saveWorldRecord } from '../core/worlds';
import {
  createEffectParticles,
  createFirstPersonHand,
  createLegoAvatar,
  createRealisticWaterMaterial,
  type EffectParticleSystem,
  type FirstPersonHandRig,
  type LegoAvatarRig,
} from './avatarAndWater';
import {
  FLORA_CATALOG,
  ProceduralAssetLibrary,
  type SwayTarget,
} from './proceduralAssets';
import type {
  AppScreen,
  BlockData,
  BrushState,
  FloraPlacement,
  GameSettings,
  HudSnapshot,
  PlacementResult,
  ProceduralPropKind,
  SerializedWorld,
  StructureOptions,
  StudStyle,
  ToolId,
  TreeSpecies,
  WalkViewMode,
  WorldGenConfig,
  WorldIconId,
  WorldMeta,
  WorldMode,
  ZoomLevel,
} from '../core/types';

interface HistoryEntry {
  removed: BlockData[];
  added: BlockData[];
}

interface PlacedBrick extends BlockData {
  obj: THREE.Group;
}

const STORAGE_SETTINGS_KEY = 'oficina-blocos-settings-v2';
const STORAGE_SAVE_KEY = 'oficina-blocos-save-v2';
const STORAGE_AUTO_KEY = 'oficina-blocos-auto-v2';

const COLOR_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    brightness: { value: 1.0 },
    contrast: { value: 1.0 },
    saturation: { value: 1.0 },
    temperature: { value: 0.0 },
    vignette: { value: 0.0 },
    sharpen: { value: 0.0 },
    chromaticAberration: { value: 0.0 },
    grain: { value: 0.0 },
    dof: { value: 0.0 },
    lensFlare: { value: 0.0 },
    time: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float brightness;
    uniform float contrast;
    uniform float saturation;
    uniform float temperature;
    uniform float vignette;
    uniform float sharpen;
    uniform float chromaticAberration;
    uniform float grain;
    uniform float dof;
    uniform float lensFlare;
    uniform float time;
    varying vec2 vUv;
    float hashGrain(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }
    void main() {
      vec2 caOff = (vUv - 0.5) * chromaticAberration * 0.012;
      vec3 col;
      if (chromaticAberration > 0.005) {
        col.r = texture2D(tDiffuse, vUv + caOff).r;
        col.g = texture2D(tDiffuse, vUv).g;
        col.b = texture2D(tDiffuse, vUv - caOff).b;
      } else {
        col = texture2D(tDiffuse, vUv).rgb;
      }

      if (sharpen > 0.01) {
        float px = 0.0014;
        vec3 blur = (
          texture2D(tDiffuse, vUv + vec2(px, 0.0)).rgb +
          texture2D(tDiffuse, vUv - vec2(px, 0.0)).rgb +
          texture2D(tDiffuse, vUv + vec2(0.0, px)).rgb +
          texture2D(tDiffuse, vUv - vec2(0.0, px)).rgb
        ) * 0.25;
        col = mix(col, col + (col - blur) * 1.45, sharpen);
      }

      // Tilt-shift miniature DOF band
      if (dof > 0.01) {
        float edge = smoothstep(0.18, 0.52, abs(vUv.y - 0.5));
        float rad = dof * edge * 0.006;
        vec3 dCol = (
          texture2D(tDiffuse, vUv + vec2(rad, 0.0)).rgb +
          texture2D(tDiffuse, vUv - vec2(rad, 0.0)).rgb +
          texture2D(tDiffuse, vUv + vec2(0.0, rad)).rgb +
          texture2D(tDiffuse, vUv - vec2(0.0, rad)).rgb
        ) * 0.25;
        col = mix(col, dCol, edge * clamp(dof * 1.1, 0.0, 0.92));
      }

      col = col * brightness;
      col = (col - 0.5) * contrast + 0.5;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, saturation);
      // Warm / cool temperature shift
      col.r += temperature * 0.065;
      col.g += temperature * 0.015;
      col.b -= temperature * 0.07;

      // Subtle warm cinematic lens flare glow near upper-center
      if (lensFlare > 0.02) {
        float fl = exp(-length((vUv - vec2(0.55, 0.78)) * vec2(1.4, 2.2)) * 3.8);
        col += vec3(1.0, 0.88, 0.62) * fl * lensFlare * 0.14;
      }

      // Subtle film grain
      if (grain > 0.005) {
        float g = (hashGrain(vUv * 600.0 + fract(time * 3.7)) - 0.5) * grain * 0.14;
        col += g;
      }

      // Subtle radial vignette
      if (vignette > 0.005) {
        vec2 c = vUv - 0.5;
        float dist = length(c) * 1.45;
        float v = smoothstep(0.55, 1.28, dist);
        col *= 1.0 - v * vignette * 0.68;
      }
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const merged: GameSettings = { ...DEFAULT_SETTINGS };
    (Object.keys(DEFAULT_SETTINGS) as Array<keyof GameSettings>).forEach((k) => {
      const val = parsed[k];
      if (typeof val === typeof DEFAULT_SETTINGS[k]) {
        if (typeof val === 'number' && !Number.isFinite(val)) return;
        (merged as unknown as Record<string, unknown>)[k] = val;
      }
    });
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export class WorldEngine {
  private container: HTMLElement;
  private onHud: (snapshot: HudSnapshot) => void;
  public readonly isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private worldGroup = new THREE.Group();
  private skyMesh: THREE.Mesh;
  private skyUniforms: {
    topColor: { value: THREE.Color };
    horizonColor: { value: THREE.Color };
    groundColor: { value: THREE.Color };
    sunDir: { value: THREE.Vector3 };
    night: { value: number };
    cloudCover: { value: number };
    cloudsOn: { value: number };
    cloudSpeed: { value: number };
    cloudStyle: { value: number };
    cloudTint: { value: THREE.Color };
    sunSize: { value: number };
    sunGlow: { value: number };
    sunRays: { value: number };
    starDensity: { value: number };
    moonSize: { value: number };
    auroraOn: { value: number };
    auroraIntensity: { value: number };
    atmosphereHaze: { value: number };
    time: { value: number };
  };
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private envTexture: THREE.Texture | null = null;
  private fog: THREE.FogExp2;

  private groundMesh: THREE.Mesh | null = null;
  private groundRimMesh: THREE.Mesh | null = null;
  private studsInstanced: THREE.InstancedMesh | null = null;
  private gridHelper: THREE.LineSegments | null = null;
  private waterMesh: THREE.Mesh | null = null;
  private waterMat: THREE.ShaderMaterial | null = null;
  private rainPoints: THREE.Points;
  private rainPositions: Float32Array;
  private avatar: LegoAvatarRig;
  private fpHand: FirstPersonHandRig;
  private particles: EffectParticleSystem;
  private assetLib: ProceduralAssetLibrary;
  private floraGroup = new THREE.Group();
  private floraGhostGroup = new THREE.Group();
  private activeFlora: {
    kind: TreeSpecies | ProceduralPropKind;
    category: 'tree' | 'prop';
    yaw: number;
    seed: number;
  } | null = null;
  private customProps: FloraPlacement[] = [];
  private swayTargets: SwayTarget[] = [];
  private floraTime = 0;

  // Ghost preview with REAL geometry + crisp edges
  private ghostGroup = new THREE.Group();
  private ghostFillMat: THREE.MeshStandardMaterial;
  private ghostLineMat: THREE.LineBasicMaterial;
  private hoverOutline: THREE.LineSegments;
  private hoverOutlineMat: THREE.LineBasicMaterial;

  // First-point marker for two-point tools
  private markerMesh: THREE.Mesh;

  // World state
  public settings: GameSettings = loadSettings();
  private screen: AppScreen = 'title';
  private mapSize = 32;
  private mapDepth = 32;
  private worldMode: WorldMode = 'standard';
  private worldGen: WorldGenConfig = { ...DEFAULT_WORLD_GEN };
  private seaLevel = 0; // plates height; >0 when procedural water basin is active
  private activeBiome = 'Oficina';
  private activeWorldId: string | null = null;
  private activeWorldName = 'Oficina Demo';
  private activeWorldIcon: WorldIconId = 'home';
  private activeWorldAccent = '#ffc629';
  private cells = new Map<string, PlacedBrick>();
  private bricks = new Set<PlacedBrick>();
  private undoStack: HistoryEntry[] = [];
  private redoStack: HistoryEntry[] = [];
  private hotbar: number[] = DEFAULT_HOTBAR();
  private slot = 0;
  private brush: BrushState = {
    s: DEFAULT_HOTBAR()[0],
    c: COLORS[0],
    t: 0,
    yaw: 0,
    tilt: 0,
    e: 0,
  };
  private tool: ToolId = 'build';
  private pendingFirst: BlockData | null = null;
  private clip: BlockData[] = [];
  private mirror = false;
  private walkMode = false;
  private flyMode = false;
  private zoomLevel: ZoomLevel = 1;
  private currentFov = 62;
  private pointerLocked = false;
  private toastMsg: string | null = null;
  private toastTimer = 0;

  // Camera & input state
  private orbit = { x: 0, y: 2, z: 0, yaw: 0.65, elev: 0.48, radius: 34 };
  private playerPos = new THREE.Vector3(0, 0, 12);
  private playerYaw = 0;
  private playerPitch = -0.2;
  private playerVy = 0;
  private doubleJumpReady = true;
  private inWater = false;
  private wasInWater = false;
  private headUnderwater = false;
  private airFraction = 1.0;
  private swingPhase = 0;
  private bubbleAccum = 0;
  private lastSpaceMs = 0;
  private keys = new Set<string>();
  private pointerX = 0;
  private pointerY = 0;
  private dragState: { btn: number; dist: number; lastX: number; lastY: number } | null = null;
  private dragBuildLastKey: string | null = null;
  private currentHover: PlacementResult | null = null;
  private raycaster = new THREE.Raycaster();
  private ndcVec = new THREE.Vector2();
  private lightDirVec = new THREE.Vector3(0.5, 0.8, 0.35);
  private ambientSyncAccum = 0;

  // Frame loop & perf
  private frameId = 0;
  private disposed = false;
  private lastFrameMs = performance.now();
  private lastHudMs = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private dynScale = 1;
  private shadowsDirty = true;
  private shadowFitCenter = new THREE.Vector2(1e9, 1e9);
  private hoverTick = 0;
  private autosaveTimer: number | null = null;
  private contextLost = false;
  private hudDirty = true;
  private resizeObserver: ResizeObserver | null = null;

  constructor(container: HTMLElement, onHud: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHud = onHud;
    this.isSoftwareGl = detectSoftwareGl();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.settings.exposure;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    setTextureMaxAnisotropy(this.isSoftwareGl ? 1 : this.renderer.capabilities.getMaxAnisotropy());

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('data-testid', 'voxel-canvas');
    container.appendChild(canvas);

    // Scene & Fog
    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2('#9fc9e8', this.settings.fog ? this.settings.fogDensity : 0);
    this.scene.fog = this.fog;
    this.scene.add(this.worldGroup);

    // Camera
    this.currentFov = this.settings.fov;
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, 1, 0.15, 750);

    // Studio Environment (PMREM RoomEnvironment for rich metal & glass reflections)
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = this.envTexture;
      pmrem.dispose();
    } catch {
      this.envTexture = null;
    }

    // Calibrated 3-point lighting rig (never blows out)
    this.hemiLight = new THREE.HemisphereLight('#cfe6ff', '#5c6b58', 0.55);
    this.sunLight = new THREE.DirectionalLight('#fff1d6', 1.3);
    this.sunLight.position.set(30, 55, 22);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadows;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.sunLight.shadow.radius = this.settings.shadowSoftness;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 220;
    this.scene.add(this.hemiLight, this.sunLight, this.sunLight.target);

    // Subtle cool rim fill (non-shadow casting) for depth separation on block bevels
    this.rimLight = new THREE.DirectionalLight('#a6c8f5', 0.24);
    this.rimLight.position.set(-28, 22, -26);
    this.scene.add(this.rimLight);

    // Sky Dome (customizable colors, clouds, sun rays, moon, stars & animated aurora)
    this.skyUniforms = {
      topColor: { value: new THREE.Color('#2b6cb8') },
      horizonColor: { value: new THREE.Color('#f3cfa0') },
      groundColor: { value: new THREE.Color('#b89778') },
      sunDir: { value: new THREE.Vector3(0.4, 0.5, 0.35).normalize() },
      night: { value: 0 },
      cloudCover: { value: this.settings.cloudCover },
      cloudsOn: { value: this.settings.clouds ? 1 : 0 },
      cloudSpeed: { value: this.settings.cloudSpeed },
      cloudStyle: { value: this.settings.cloudStyle },
      cloudTint: { value: new THREE.Color(this.settings.cloudTint) },
      sunSize: { value: this.settings.sunSize },
      sunGlow: { value: this.settings.sunGlow },
      sunRays: { value: this.settings.sunRays },
      starDensity: { value: this.settings.starDensity },
      moonSize: { value: this.settings.moonSize },
      auroraOn: { value: this.settings.auroraEnabled ? 1 : 0 },
      auroraIntensity: { value: this.settings.auroraIntensity },
      atmosphereHaze: { value: this.settings.atmosphereHaze },
      time: { value: 0 },
    };
    this.skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(520, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: this.skyUniforms,
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 topColor, horizonColor, groundColor, cloudTint, sunDir;
          uniform float night, cloudCover, cloudsOn, cloudSpeed, cloudStyle;
          uniform float sunSize, sunGlow, sunRays, starDensity, moonSize;
          uniform float auroraOn, auroraIntensity, atmosphereHaze, time;
          varying vec3 vDir;

          float hash(vec3 p) {
            p = fract(p * 0.3183 + 0.1) * 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }
          float noise(vec3 x) {
            vec3 i = floor(x), f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
              mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
              f.z
            );
          }
          float fbm(vec3 p) {
            return noise(p) * 0.54 + noise(p * 2.05) * 0.28 + noise(p * 4.2) * 0.18;
          }
          void main() {
            vec3 d = normalize(vDir);
            float h = pow(clamp(d.y, 0.0, 1.0), 0.52);
            vec3 col = mix(horizonColor, topColor, h);
            // Atmospheric horizon scattering haze (tight low band keeps zenith crisp blue)
            float hazeBand = exp(-abs(d.y) * mix(14.0, 5.5, atmosphereHaze)) * atmosphereHaze;
            col = mix(col, horizonColor, hazeBand * 0.42);
            // Ground bounce below horizon
            col = mix(groundColor, col, smoothstep(-0.22, 0.02, d.y));

            // Calibrated sun disc, halo & subtle radial rays
            float s = max(dot(d, sunDir), 0.0);
            float discEdge = 1.0 - (0.00055 * max(0.35, sunSize));
            float disc = smoothstep(discEdge - 0.00035, discEdge + 0.00015, s);
            float halo = pow(s, mix(22.0, 8.0, sunGlow)) * sunGlow * 0.34;
            float rays = 0.0;
            if (sunRays > 0.02 && s > 0.5) {
              vec3 upRef = abs(sunDir.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
              vec3 uAxis = normalize(cross(upRef, sunDir));
              vec3 vAxis = cross(sunDir, uAxis);
              float ang = atan(dot(d, vAxis), dot(d, uAxis));
              float spoke = 0.5 + 0.5 * sin(ang * 10.0 + time * 0.08);
              rays = pow(s, 18.0) * pow(spoke, 3.0) * sunRays * 0.22;
            }
            float sunVis = (1.0 - night * 0.92) * smoothstep(-0.04, 0.08, d.y);
            col += mix(vec3(1.0, 0.88, 0.66), horizonColor * 1.2 + vec3(0.25), 0.25) * (disc * 0.72 + halo + rays) * sunVis;

            // Crisp moon (only above horizon at dusk/night)
            float m = max(dot(d, -sunDir), 0.0);
            float mEdge = 1.0 - (0.00075 * max(0.35, moonSize));
            float moonMask = smoothstep(mEdge - 0.0003, mEdge + 0.00015, m);
            float moonGlow = pow(m, 95.0) * 0.16 * moonSize;
            float moonVis = smoothstep(0.08, 0.45, night) * smoothstep(-0.02, 0.14, d.y);
            col += vec3(0.84, 0.91, 1.0) * (moonMask * 0.72 + moonGlow) * moonVis;

            // Stars driven by starDensity (visible at night or starry/aurora sky presets)
            float starVis = clamp(night + step(0.82, starDensity) * 0.45, 0.0, 1.0);
            if (starDensity > 0.02 && starVis > 0.02 && d.y > 0.02) {
              float thresh = mix(0.985, 0.89, starDensity);
              float star = step(thresh, noise(d * 215.0)) * starVis * smoothstep(0.02, 0.26, d.y);
              float twinkle = 0.72 + 0.28 * sin(time * 2.2 + d.x * 90.0 + d.z * 75.0);
              col += vec3(0.92, 0.95, 1.0) * star * 0.75 * twinkle;
            }

            // Animated Aurora Borealis ribbons
            if (auroraOn > 0.5 && d.y > 0.06) {
              vec2 ap = d.xz / (d.y + 0.28);
              float wave = sin(ap.x * 1.8 + time * 0.18) * 0.6 + cos(ap.y * 1.3 - time * 0.12) * 0.5;
              float band = exp(-pow(abs(ap.y - wave * 0.55 - 0.15) * 2.6, 2.0));
              float shimmer = smoothstep(0.3, 0.88, noise(vec3(ap * 2.4, time * 0.08)));
              vec3 aurCol = mix(vec3(0.12, 0.95, 0.68), vec3(0.45, 0.38, 1.0), smoothstep(0.18, 0.68, d.y));
              col += aurCol * band * shimmer * smoothstep(0.06, 0.28, d.y) * smoothstep(0.98, 0.45, d.y) * auroraIntensity * 0.72;
            }

            // 4 customizable cloud styles
            if (cloudsOn > 0.5 && d.y > 0.025) {
              float drift = time * 0.014 * cloudSpeed;
              vec3 p = vec3(d.x / (d.y + 0.18), 0.0, d.z / (d.y + 0.18));
              if (cloudStyle > 2.5) {
                // Cirros: wispy stretched streaks
                p *= vec3(0.9, 1.0, 3.2);
                p += vec3(drift * 1.2, 0.0, drift * 0.2);
              } else if (cloudStyle > 1.5) {
                // Dramáticas: large layered formations
                p = p * 1.05 + vec3(drift * 0.8, 0.0, drift * 0.35);
              } else if (cloudStyle > 0.5) {
                // Fofas: plump bright cumulus
                p = p * 1.75 + vec3(drift, 0.0, drift * 0.3);
              } else {
                // Suaves
                p = p * 1.45 + vec3(drift, 0.0, drift * 0.3);
              }
              float n = fbm(p);
              float edgeSoft = cloudStyle > 1.5 && cloudStyle < 2.5 ? 0.16 : cloudStyle > 0.5 && cloudStyle < 1.5 ? 0.14 : 0.28;
              float density = smoothstep(1.0 - cloudCover, 1.0 - cloudCover + edgeSoft, n) * smoothstep(0.025, 0.24, d.y);
              float alpha = cloudStyle > 2.5 ? density * 0.36 : cloudStyle > 1.5 ? density * 0.76 : density * 0.54;
              vec3 litCloud = cloudTint * (1.0 - night * 0.6);
              vec3 shadeCloud = mix(horizonColor * 0.82, cloudTint * 0.68, 0.35);
              vec3 cCol = mix(shadeCloud, litCloud, smoothstep(0.32, 0.82, n));
              col = mix(col, cCol, clamp(alpha, 0.0, 0.86));
            }
            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      })
    );
    this.skyMesh.frustumCulled = false;
    this.scene.add(this.skyMesh);

    // Optional GPU post-processing pipeline (bloom + color grading + vignette)
    if (!this.isSoftwareGl) {
      try {
        const w = Math.max(1, this.container.clientWidth || window.innerWidth);
        const h = Math.max(1, this.container.clientHeight || window.innerHeight);
        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        this.bloomPass = new UnrealBloomPass(
          new THREE.Vector2(w, h),
          this.settings.bloomStrength,
          0.42,
          this.settings.bloomThreshold
        );
        this.bloomPass.enabled = this.settings.bloomEnabled || this.settings.rtxEnabled;
        this.composer.addPass(this.bloomPass);
        this.gradePass = new ShaderPass(COLOR_GRADE_SHADER);
        this.composer.addPass(this.gradePass);
        this.composer.addPass(new OutputPass());
      } catch {
        this.composer = null;
        this.bloomPass = null;
        this.gradePass = null;
      }
    }

    // Weather particles (rain / snow)
    const count = 1600;
    this.rainPositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.rainPositions[i * 3] = Math.random() * 84 - 42;
      this.rainPositions[i * 3 + 1] = Math.random() * 38;
      this.rainPositions[i * 3 + 2] = Math.random() * 84 - 42;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: '#a8d1ff', size: 0.14, transparent: true, opacity: 0.65 })
    );
    this.rainPoints.frustumCulled = false;
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    // Ghost preview materials (shows real geometry + crisp edges)
    this.ghostFillMat = new THREE.MeshStandardMaterial({
      color: this.brush.c,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      roughness: 0.45,
      metalness: 0.05,
    });
    this.ghostLineMat = new THREE.LineBasicMaterial({
      color: '#22c55e',
      transparent: true,
      opacity: 0.95,
    });
    this.ghostGroup.visible = false;
    this.scene.add(this.ghostGroup);

    // Hover outline for block inspection/editing tools
    this.hoverOutlineMat = new THREE.LineBasicMaterial({ color: '#ffc629' });
    this.hoverOutline = new THREE.LineSegments(new THREE.BufferGeometry(), this.hoverOutlineMat);
    this.hoverOutline.visible = false;
    this.scene.add(this.hoverOutline);

    // First-point marker for two-point tools
    this.markerMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.2, 1.06),
      new THREE.MeshBasicMaterial({ color: '#ffc629', wireframe: false, transparent: true, opacity: 0.72 })
    );
    this.markerMesh.visible = false;
    this.scene.add(this.markerMesh);

    // 3D Animated LEGO avatar, 1st-person held block/arm, and splash/bubble/jump particles
    this.avatar = createLegoAvatar();
    this.avatar.root.visible = false;
    this.scene.add(this.avatar.root);

    this.fpHand = createFirstPersonHand();
    this.fpHand.group.visible = false;
    this.camera.add(this.fpHand.group);
    this.scene.add(this.camera);

    this.particles = createEffectParticles(150);
    this.scene.add(this.particles.points);

    this.assetLib = new ProceduralAssetLibrary();
    this.scene.add(this.floraGroup);
    this.floraGhostGroup.visible = false;
    this.scene.add(this.floraGhostGroup);

    // Apply hollow LEGO brick setting BEFORE creating geometries
    setHollowBricksEnabled(this.settings.hollowBricks);

    this.resize();
    this.applySettings(false);
    this.rebuildGhost();
    this.loadDemoWorld();

    // Respect ?autostart=1 for instant play / verification
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        this.screen = 'playing';
        document.body.dataset.state = 'playing';
      } else {
        document.body.dataset.state = 'title';
      }
    } catch {
      document.body.dataset.state = 'title';
    }

    this.bindEvents();
    this.emitHud(true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.autosaveTimer = window.setInterval(() => {
      if (this.screen === 'playing' && this.bricks.size > 0) {
        try {
          localStorage.setItem(STORAGE_AUTO_KEY, this.serialize());
        } catch {
          // Storage full or disabled
        }
      }
    }, 20000);

    this.startLoop();
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('contextmenu', this.onContextMenu);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);

    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('resize', this.resize);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.container);
    }
  }

  private onContextMenu = (e: Event) => e.preventDefault();

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private onContextRestored = () => {
    this.contextLost = false;
    this.shadowsDirty = true;
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.hudDirty = true;
  };

  private onWindowBlur = () => {
    this.keys.clear();
    this.dragState = null;
  };

  private onPointerDown = (e: PointerEvent) => {
    sound.unlockAmbient();
    if (this.screen !== 'playing') return;
    this.updatePointerPos(e);
    if (this.walkMode) {
      if (this.pointerLocked) {
        if (e.button === 0) this.performAction(true);
        if (e.button === 2) this.performAction(false);
      } else {
        this.dragState = { btn: e.button, dist: 0, lastX: e.clientX, lastY: e.clientY };
        this.requestPointerLock();
      }
    } else if (e.button === 0) {
      this.performAction(false);
      if (this.settings.dragBuild && this.tool === 'build') {
        const hit = this.raycastAim();
        this.dragBuildLastKey = hit ? cellKey(hit.placed.x, hit.placed.y, hit.placed.z) : null;
        this.dragState = { btn: 0, dist: 0, lastX: e.clientX, lastY: e.clientY };
      }
    } else {
      this.dragState = { btn: e.button, dist: 0, lastX: e.clientX, lastY: e.clientY };
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    this.updatePointerPos(e);
    const dx = this.dragState ? (e.movementX || e.clientX - this.dragState.lastX) : e.movementX || 0;
    const dy = this.dragState ? (e.movementY || e.clientY - this.dragState.lastY) : e.movementY || 0;
    if (this.dragState) {
      this.dragState.dist += Math.abs(dx) + Math.abs(dy);
      this.dragState.lastX = e.clientX;
      this.dragState.lastY = e.clientY;
    }

    if (this.screen !== 'playing') return;

    if (this.walkMode) {
      if (this.pointerLocked || this.dragState) {
        const sens = (0.0024 * this.settings.mouseSensitivity) / Math.sqrt(this.zoomLevel);
        this.playerYaw += dx * sens;
        this.playerPitch = Math.max(
          -1.48,
          Math.min(1.48, this.playerPitch - dy * (this.settings.invertY ? -1 : 1) * sens)
        );
      }
    } else if (this.dragState) {
      if (this.dragState.btn === 0 && this.settings.dragBuild && this.tool === 'build') {
        const hit = this.raycastAim();
        if (hit && hit.valid) {
          const k = cellKey(hit.placed.x, hit.placed.y, hit.placed.z);
          if (k !== this.dragBuildLastKey) {
            this.dragBuildLastKey = k;
            this.applyChange([], mirrorBricks([hit.placed], this.mapSize, this.mirror));
          }
        }
      } else if (this.dragState.btn === 1) {
        const panScale = this.orbit.radius * 0.0014;
        this.orbit.x -= (Math.cos(this.orbit.yaw) * dx - Math.sin(this.orbit.yaw) * dy) * panScale;
        this.orbit.z -= (Math.sin(this.orbit.yaw) * dx + Math.cos(this.orbit.yaw) * dy) * panScale;
      } else {
        const sens = 0.0055 * this.settings.mouseSensitivity;
        this.orbit.yaw += dx * sens;
        this.orbit.elev = Math.max(0.08, Math.min(1.5, this.orbit.elev + dy * sens));
      }
    }
  };

  private onPointerUp = () => {
    if (this.screen === 'playing' && this.dragState && this.dragState.dist < 5) {
      if (!this.walkMode && this.dragState.btn === 2) {
        this.performAction(true);
      } else if (this.walkMode && !this.pointerLocked) {
        this.performAction(this.dragState.btn === 0);
      }
    }
    this.dragState = null;
    this.dragBuildLastKey = null;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.screen !== 'playing') return;
    e.preventDefault();
    if (this.walkMode) {
      this.selectHotbarSlot((this.slot + Math.sign(e.deltaY) + 9) % 9);
    } else {
      const factor = e.deltaY > 0 ? 1.12 : 0.89;
      this.orbit.radius = Math.max(4, Math.min(240, this.orbit.radius * factor));
    }
  };

  private updatePointerPos(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerX = e.clientX - rect.left;
    this.pointerY = e.clientY - rect.top;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    sound.unlockAmbient();
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }

    if (this.screen === 'title') {
      return;
    }

    const k = e.key.toLowerCase();
    this.keys.add(e.code);

    if (e.code === 'Tab' || e.code === 'Space') {
      e.preventDefault();
    }

    if (e.ctrlKey || e.metaKey) {
      if (k === 'z') {
        e.preventDefault();
        this.undo();
      } else if (k === 'y') {
        e.preventDefault();
        this.redo();
      } else if (k === 'c') {
        e.preventDefault();
        this.setTool('copyArea');
      } else if (k === 'v') {
        e.preventDefault();
        this.setTool('paste');
      }
      return;
    }

    if (e.repeat) return;

    // Dedicated zoom key: C cycles 1x -> 5x -> 10x -> 30x -> 1x
    if (k === 'c') {
      this.cycleZoom();
      return;
    }

    if (k === 'f') {
      this.rotateBrush(e.shiftKey ? -1 : 1);
      return;
    }
    if (k === 'g') {
      this.tiltBrush();
      return;
    }
    if (k === 'z') {
      this.setStudStyle(((this.brush.e + 1) % 4) as StudStyle);
      return;
    }
    if (k === 'm' && !e.altKey) {
      this.toggleMirror();
      return;
    }
    if (k === '0') {
      this.cycleTimeOfDay();
      return;
    }
    if (e.code === 'Tab') {
      this.toggleWalkMode();
      return;
    }
    if (k >= '1' && k <= '9') {
      this.selectHotbarSlot(Number(k) - 1);
      return;
    }

    if (e.altKey && k === 'v') {
      this.setTool('column');
      return;
    }
    if (e.altKey && k === 'm') {
      this.setTool('frameRect');
      return;
    }

    // Tool shortcuts (skip WASD when walking)
    if (this.walkMode && ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
      if (e.code === 'Space') {
        // handled below
      }
      return;
    }

    if (e.code === 'Space' && this.walkMode) {
      const now = performance.now();
      if (this.inWater) {
        this.playerVy = 5.2;
        this.lastSpaceMs = now;
        return;
      }
      if (now - this.lastSpaceMs < 300) {
        this.flyMode = !this.flyMode;
        this.playerVy = 0;
        this.doubleJumpReady = true;
        this.showToast(this.flyMode ? 'Modo voo ativado (Espaço sobe, Ctrl desce)' : 'Modo voo desativado');
      } else if (!this.flyMode) {
        if (Math.abs(this.playerVy) < 0.05) {
          this.playerVy = this.settings.jumpForce;
          this.doubleJumpReady = true;
          if (this.settings.jumpParticles) {
            this.particles.spawnBurst(this.playerPos.x, this.playerPos.y + 0.1, this.playerPos.z, 'dust', 7);
          }
        } else if (this.settings.doubleJump && this.doubleJumpReady) {
          this.playerVy = this.settings.jumpForce * this.settings.doubleJumpHeight;
          this.doubleJumpReady = false;
          if (this.settings.jumpParticles) {
            this.particles.spawnBurst(this.playerPos.x, this.playerPos.y + 0.1, this.playerPos.z, 'dust', 10);
          }
        }
      }
      this.lastSpaceMs = now;
      this.hudDirty = true;
      return;
    }

    // In walk mode, R cycles camera view (1ª -> 3ª -> 2ª pessoa)
    if (k === 'r' && this.walkMode) {
      this.cycleViewMode();
      return;
    }

    const toolShortcuts: Record<string, ToolId> = {
      b: 'build',
      x: 'erase',
      p: 'paint',
      i: 'eyedrop',
      v: 'move',
      ',': 'rotatePiece',
      k: 'area',
      '-': 'eraseArea',
      '=': 'paintArea',
      '#': 'texArea',
      j: 'bucket',
      h: 'replaceSame',
      '!': 'randPaint',
      '(': 'raiseArea',
      ')': 'lowerArea',
      q: 'paste',
      '.': 'dupUp',
      l: 'line',
      r: 'wall',
      '/': 'room',
      '@': 'boxClosed',
      '%': 'castle',
      o: 'circle',
      ']': 'dome',
      "'": 'sphere',
      '\\': 'pyramid',
      '[': 'stairsRun',
      $: 'spiral',
      '*': 'chessFloor',
      '&': 'scatter',
      ';': 'confetti',
    };

    const matchedTool = toolShortcuts[k];
    if (matchedTool) {
      this.setTool(matchedTool);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  public resize = (): void => {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
  };

  private requestPointerLock(): void {
    try {
      const p = this.renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Ignore in sandboxed iframes
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement) document.exitPointerLock();
    } catch {
      // Ignore
    }
  }

  // ===== PUBLIC CONTROLS =====

  public startNewMap(size: number): void {
    this.createWorld({
      name: `Mundo ${size}×${size}`,
      sizeX: size,
      sizeZ: size,
      groundType: this.settings.groundType,
      icon: 'home',
      accentColor: '#ffc629',
      withDemo: false,
    });
  }

  public createWorld(opts: {
    name: string;
    sizeX: number;
    sizeZ: number;
    groundType?: number;
    icon?: WorldIconId;
    accentColor?: string;
    withDemo?: boolean;
    worldMode?: WorldMode;
    worldGen?: WorldGenConfig;
  }): WorldMeta {
    const sizeX = Math.max(8, Math.min(160, Math.round(opts.sizeX || 32)));
    const sizeZ = Math.max(8, Math.min(160, Math.round(opts.sizeZ || sizeX)));
    if (typeof opts.groundType === 'number') {
      this.settings.groundType = opts.groundType;
    }
    this.worldMode = opts.worldMode ?? 'standard';
    this.worldGen = opts.worldGen ? { ...opts.worldGen } : { ...DEFAULT_WORLD_GEN };
    this.activeWorldId = generateWorldId();
    this.activeWorldName = opts.name.trim() || `Mundo ${sizeX}×${sizeZ}`;
    this.activeWorldIcon = opts.icon ?? (this.worldMode === 'procedural' ? 'mountain' : 'home');
    this.activeWorldAccent = opts.accentColor ?? (this.worldMode === 'procedural' ? '#22c55e' : '#ffc629');

    this.screen = 'playing';
    document.body.dataset.state = 'playing';

    if (this.worldMode === 'procedural') {
      this.worldGen = {
        ...this.worldGen,
        floraStyle: this.worldGen.floraStyle ?? this.settings.floraStyle,
        floraDensity: this.worldGen.floraDensity ?? this.settings.floraDensity,
      };
      this.seaLevel = Math.max(4, Math.min(28, Math.round(this.worldGen.seaLevel)));
      this.initMap(sizeX, sizeZ);
      const gen = generateProceduralWorld(sizeX, sizeZ, this.worldGen);
      this.seaLevel = this.worldGen.worldType === 'skyland' ? 0 : gen.seaLevel;
      this.activeBiome = gen.biomeLabel;
      for (const b of gen.blocks) {
        if (isFree(b, this.cells, this.mapSize, this.mapDepth)) {
          this.putBrickImmediate(b);
        }
      }
      this.customProps = [];
      for (const fp of gen.floraPlacements) {
        this.mountFloraItem(fp);
      }
      this.rebuildWaterSurface();
      // Place optional procedural landmark structure on flat dry area
      if (this.worldGen.structures && this.worldGen.worldType !== 'skyland') {
        const structBlocks = buildProceduralStructure({
          kind: sizeX >= 48 ? 'castle' : 'house',
          size: sizeX >= 48 ? 2 : 1,
          paletteIdx: Math.abs(this.worldGen.seed) % 24,
          moat: false,
          ruin: false,
          mirror: false,
          rot: 0,
          seed: this.worldGen.seed,
        });
        const baseX = Math.max(2, Math.floor(gen.spawn.x / 2) * 2 - 4);
        const baseZ = Math.max(2, Math.floor(gen.spawn.z / 2) * 2 - 4);
        const baseY = Math.max(this.seaLevel, gen.spawn.y - 3);
        for (const sb of structBlocks) {
          const placed = { ...sb, x: sb.x + baseX, y: sb.y + baseY, z: sb.z + baseZ };
          if (isFree(placed, this.cells, this.mapSize, this.mapDepth)) {
            this.putBrickImmediate(placed);
          }
        }
      }
      this.playerPos.set(
        gen.spawn.x - sizeX / 2 + 1,
        gen.spawn.y * PLATE_HEIGHT + 0.1,
        gen.spawn.z - sizeZ / 2 + 1
      );
      this.orbit.y = Math.max(4, gen.spawn.y * PLATE_HEIGHT);
      this.orbit.radius = Math.min(Math.max(sizeX, sizeZ), 72) * 1.1;
      this.showToast(`${this.activeWorldName} · ${gen.biomeLabel} · ${gen.treeCount} árvores`);
    } else {
      this.seaLevel = 0;
      this.activeBiome = 'Oficina';
      this.initMap(sizeX, sizeZ);
      if (opts.withDemo) {
        this.populateDemoPrefabs(Math.floor(Math.max(0, sizeX - 32) / 2), Math.floor(Math.max(0, sizeZ - 26) / 2));
      }
      this.showToast(`${this.activeWorldName} (${sizeX}×${sizeZ}) pronto`);
    }

    this.zoomLevel = 1;
    this.currentFov = this.settings.fov;
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    this.walkMode = false;
    this.flyMode = false;
    this.inWater = false;
    this.headUnderwater = false;
    this.airFraction = 1.0;
    this.pendingFirst = null;
    this.exitPointerLock();
    this.updateLighting();
    this.saveActiveWorld(false);
    sound.unlockAmbient();
    sound.play('click');
    this.emitHud(true);
    return {
      id: this.activeWorldId,
      name: this.activeWorldName,
      icon: this.activeWorldIcon,
      accentColor: this.activeWorldAccent,
      mapSizeX: sizeX,
      mapSizeZ: sizeZ,
      groundType: this.settings.groundType,
      worldMode: this.worldMode,
      worldGen: this.worldMode === 'procedural' ? { ...this.worldGen } : undefined,
      brickCount: this.bricks.size,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  }

  public openWorld(id: string): boolean {
    const loaded = loadWorldData(id);
    if (!loaded) {
      this.showToast('Mundo não encontrado');
      sound.play('error');
      return false;
    }
    const { meta, payload } = loaded;
    this.activeWorldId = meta.id;
    this.activeWorldName = meta.name;
    this.activeWorldIcon = meta.icon;
    this.activeWorldAccent = meta.accentColor;
    this.worldMode = payload.worldMode ?? meta.worldMode ?? 'standard';
    this.worldGen = payload.worldGen ?? meta.worldGen ?? { ...DEFAULT_WORLD_GEN };
    this.seaLevel = payload.seaLevel ?? (this.worldMode === 'procedural' && this.worldGen.worldType !== 'skyland' ? this.worldGen.seaLevel : 0);
    this.activeBiome = this.worldMode === 'procedural' ? 'Procedural' : 'Oficina';
    if (typeof meta.groundType === 'number') {
      this.settings.groundType = meta.groundType;
    }
    const sx = Math.max(8, Math.min(160, Math.round(payload.mapSizeX ?? meta.mapSizeX ?? payload.mapSize ?? 32)));
    const sz = Math.max(8, Math.min(160, Math.round(payload.mapSizeZ ?? meta.mapSizeZ ?? sx)));

    this.screen = 'playing';
    document.body.dataset.state = 'playing';
    this.initMap(sx, sz);
    for (const rawB of payload.blocks) {
      if (typeof rawB?.s !== 'number' || rawB.s < 0 || rawB.s >= SHAPES.length) continue;
      const clean: BlockData = {
        s: rawB.s,
        c: typeof rawB.c === 'string' ? rawB.c : COLORS[0],
        t: typeof rawB.t === 'number' && rawB.t >= 0 && rawB.t < TEXTURES.length ? rawB.t : 0,
        yaw: ((rawB.yaw ?? 0) % 4 + 4) % 4,
        tilt: ((rawB.tilt ?? 0) % 4 + 4) % 4,
        x: Math.round(rawB.x ?? 0),
        y: Math.round(rawB.y ?? 0),
        z: Math.round(rawB.z ?? 0),
        e: ([0, 1, 2, 3].includes(rawB.e) ? rawB.e : 0) as StudStyle,
      };
      if (isFree(clean, this.cells, this.mapSize, this.mapDepth)) {
        this.putBrickImmediate(clean);
      }
    }
    this.customProps = Array.isArray(payload.customProps) ? [...payload.customProps] : [];
    if (this.worldMode === 'procedural' && (this.worldGen.floraStyle ?? '3d') !== 'lego') {
      const regen = generateProceduralWorld(sx, sz, {
        ...this.worldGen,
        floraStyle: this.worldGen.floraStyle ?? this.settings.floraStyle,
        floraDensity: this.worldGen.floraDensity ?? this.settings.floraDensity,
      });
      for (const fp of regen.floraPlacements) {
        this.mountFloraItem(fp);
      }
    }
    for (const cp of this.customProps) {
      this.mountFloraItem(cp);
    }
    this.shadowsDirty = true;
    this.walkMode = false;
    this.flyMode = false;
    this.zoomLevel = 1;
    this.currentFov = this.settings.fov;
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    this.updateLighting();
    sound.unlockAmbient();
    sound.play('click');
    this.showToast(`Aberto: ${meta.name} (${this.bricks.size} peças)`);
    this.emitHud(true);
    return true;
  }

  public setActiveWorldMeta(patch: { name?: string; icon?: WorldIconId; accentColor?: string }): void {
    if (patch.name !== undefined) this.activeWorldName = patch.name;
    if (patch.icon !== undefined) this.activeWorldIcon = patch.icon;
    if (patch.accentColor !== undefined) this.activeWorldAccent = patch.accentColor;
    this.emitHud(true);
  }

  public captureCoverDataUrl(): string | undefined {
    try {
      this.render();
      const src = this.renderer.domElement;
      const targetW = 280;
      const targetH = 158;
      const c = document.createElement('canvas');
      c.width = targetW;
      c.height = targetH;
      const ctx = c.getContext('2d');
      if (!ctx) return undefined;
      const sr = src.width / Math.max(1, src.height);
      const dr = targetW / targetH;
      let sx = 0;
      let sy = 0;
      let sw = src.width;
      let sh = src.height;
      if (sr > dr) {
        sw = src.height * dr;
        sx = (src.width - sw) / 2;
      } else {
        sh = src.width / dr;
        sy = (src.height - sh) / 2;
      }
      ctx.drawImage(src, sx, sy, sw, sh, 0, 0, targetW, targetH);
      return c.toDataURL('image/jpeg', 0.72);
    } catch {
      return undefined;
    }
  }

  public saveActiveWorld(captureCover = false): boolean {
    if (!this.activeWorldId) {
      this.activeWorldId = generateWorldId();
    }
    const existing = loadWorldData(this.activeWorldId)?.meta;
    const now = Date.now();
    const coverImage = captureCover ? this.captureCoverDataUrl() ?? existing?.coverImage : existing?.coverImage;
    const meta: WorldMeta = {
      id: this.activeWorldId,
      name: this.activeWorldName,
      icon: this.activeWorldIcon,
      accentColor: this.activeWorldAccent,
      coverImage,
      mapSizeX: this.mapSize,
      mapSizeZ: this.mapDepth,
      groundType: this.settings.groundType,
      worldMode: this.worldMode,
      worldGen: this.worldMode === 'procedural' ? { ...this.worldGen } : undefined,
      brickCount: this.bricks.size,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    return saveWorldRecord(
      meta,
      Array.from(this.bricks).map(cloneBlockData),
      this.seaLevel,
      this.customProps
    );
  }

  public returnToTitle(): void {
    if (this.screen === 'playing' && this.activeWorldId) {
      this.saveActiveWorld(this.bricks.size > 0);
    }
    this.screen = 'title';
    document.body.dataset.state = 'title';
    this.walkMode = false;
    this.exitPointerLock();
    this.zoomLevel = 1;
    this.currentFov = this.settings.fov;
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    this.loadDemoWorld();
    this.emitHud(true);
  }

  public cycleZoom(): void {
    this.zoomLevel = nextZoom(this.zoomLevel);
    if (!this.settings.smoothZoom || this.isSoftwareGl) {
      this.currentFov = zoomToFov(this.settings.fov, this.zoomLevel);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
    sound.play('zoom');
    this.showToast(this.zoomLevel === 1 ? 'Zoom normal (1×)' : `Zoom ${this.zoomLevel}×`);
    this.emitHud(true);
  }

  public setZoom(level: ZoomLevel): void {
    this.zoomLevel = level;
    if (!this.settings.smoothZoom || this.isSoftwareGl) {
      this.currentFov = zoomToFov(this.settings.fov, this.zoomLevel);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
    sound.play('zoom');
    this.emitHud(true);
  }

  public setTool(id: ToolId): void {
    this.tool = id;
    if (id !== 'placeFlora') {
      this.clearFloraBrushInternal();
    }
    this.pendingFirst = null;
    this.markerMesh.visible = false;
    this.rebuildGhost();
    sound.play('click');
    const def = TOOL_MAP[id];
    if (def) this.showToast(`${def.label}: ${def.hint}`);
    this.emitHud(true);
  }

  public selectHotbarSlot(index: number): void {
    this.slot = ((index % 9) + 9) % 9;
    this.brush.s = this.hotbar[this.slot];
    this.clearFloraBrushInternal();
    if (['erase', 'paint', 'eyedrop', 'move', 'placeFlora'].includes(this.tool)) {
      this.tool = 'build';
    }
    this.pendingFirst = null;
    this.rebuildGhost();
    sound.play('click');
    this.emitHud(true);
  }

  public setShape(shapeIndex: number): void {
    const safe = Math.max(0, Math.min(SHAPES.length - 1, shapeIndex));
    this.brush.s = safe;
    this.hotbar[this.slot] = safe;
    this.clearFloraBrushInternal();
    if (['erase', 'paint', 'eyedrop', 'move', 'placeFlora'].includes(this.tool)) {
      this.tool = 'build';
    }
    this.pendingFirst = null;
    this.rebuildGhost();
    sound.play('click');
    this.emitHud(true);
  }

  public setTexture(texIndex: number): void {
    const safe = Math.max(0, Math.min(TEXTURES.length - 1, texIndex));
    this.brush.t = safe;
    const def = TEXTURES[safe];
    if (def?.defaultColor) {
      this.brush.c = def.defaultColor;
    }
    this.rebuildGhost();
    sound.play('click');
    this.emitHud(true);
  }

  public setColor(color: string): void {
    this.brush.c = color;
    this.rebuildGhost();
    sound.play('click');
    this.emitHud(true);
  }

  public setStudStyle(style: StudStyle): void {
    this.brush.e = style;
    this.rebuildGhost();
    sound.play('rotate');
    this.emitHud(true);
  }

  public rotateBrush(delta: number): void {
    this.brush.yaw = ((this.brush.yaw + delta) % 4 + 4) % 4;
    if (this.activeFlora) {
      this.activeFlora.yaw = ((this.activeFlora.yaw + delta) % 4 + 4) % 4;
      this.floraGhostGroup.rotation.y = this.activeFlora.yaw * (Math.PI / 2);
    }
    this.rebuildGhost();
    sound.play('rotate');
    this.emitHud(true);
  }

  public tiltBrush(): void {
    this.brush.tilt = (this.brush.tilt + 1) % 4;
    this.rebuildGhost();
    sound.play('rotate');
    this.emitHud(true);
  }

  public toggleMirror(): void {
    this.mirror = !this.mirror;
    sound.play('click');
    this.showToast(this.mirror ? 'Espelho ativado' : 'Espelho desativado');
    this.emitHud(true);
  }

  public toggleWalkMode(): void {
    this.walkMode = !this.walkMode;
    this.pendingFirst = null;
    this.markerMesh.visible = false;
    if (this.walkMode) {
      const mx = this.mapSize / 2 - 2;
      const mz = this.mapDepth / 2 - 2;
      this.playerPos.set(
        Math.max(-mx, Math.min(mx, this.orbit.x)),
        this.worldMode === 'procedural' ? Math.max(0, this.seaLevel * PLATE_HEIGHT + 1) : 0,
        Math.max(-mz, Math.min(mz, this.orbit.z + Math.min(10, this.orbit.radius * 0.35)))
      );
      while (this.collidesPlayer(this.playerPos) && this.playerPos.y < 32) {
        this.playerPos.y += PLATE_HEIGHT;
      }
      this.playerYaw = this.orbit.yaw;
      this.playerPitch = -0.15;
      this.playerVy = 0;
      this.doubleJumpReady = true;
      this.airFraction = 1.0;
      this.flyMode = false;
      this.requestPointerLock();
      this.showToast('Caminhar: WASD anda · Espaço pula (2× voa) · R visão 1ª/3ª/2ª · Shift agacha');
    } else {
      this.flyMode = false;
      this.inWater = false;
      this.headUnderwater = false;
      this.avatar.root.visible = false;
      this.fpHand.group.visible = false;
      this.exitPointerLock();
    }
    this.rebuildGhost();
    sound.play('click');
    this.emitHud(true);
  }

  public cycleViewMode(): void {
    const order: WalkViewMode[] = ['first', 'third', 'second'];
    const idx = order.indexOf(this.settings.viewMode);
    const next = order[(idx + 1) % order.length];
    this.updateSettings({ viewMode: next });
    const labels: Record<WalkViewMode, string> = {
      first: '1ª pessoa',
      third: '3ª pessoa (costas)',
      second: '2ª pessoa (frente)',
    };
    this.showToast(`Câmera: ${labels[next]}`);
  }

  public uploadAvatarSkin(dataUrl: string): void {
    this.avatar.applySkinDataUrl(dataUrl);
    this.showToast('Skin aplicada ao boneco LEGO!');
    sound.play('click');
  }

  public buildStructure(opts: StructureOptions): number {
    const pieces = buildProceduralStructure(opts);
    // Anchor in front of camera target or player
    const anchorX = this.walkMode
      ? Math.round(this.playerPos.x + this.mapSize / 2 + Math.sin(this.playerYaw) * 8)
      : Math.round(this.orbit.x + this.mapSize / 2);
    const anchorZ = this.walkMode
      ? Math.round(this.playerPos.z + this.mapDepth / 2 - Math.cos(this.playerYaw) * 8)
      : Math.round(this.orbit.z + this.mapDepth / 2);
    const anchorY = this.walkMode
      ? Math.max(0, Math.round(this.playerPos.y / PLATE_HEIGHT))
      : this.worldMode === 'procedural'
      ? Math.max(0, this.seaLevel)
      : 0;

    const toAdd: BlockData[] = [];
    for (const p of pieces) {
      const candidate: BlockData = {
        ...p,
        x: Math.max(0, Math.min(this.mapSize - 2, anchorX + p.x)),
        y: Math.max(0, anchorY + p.y),
        z: Math.max(0, Math.min(this.mapDepth - 2, anchorZ + p.z)),
      };
      if (isFree(candidate, this.cells, this.mapSize, this.mapDepth)) {
        toAdd.push(candidate);
      }
    }
    this.applyChange([], toAdd);
    this.showToast(`Estrutura construída (${toAdd.length} peças)!`);
    return toAdd.length;
  }

  public flattenTerrain(radius = 8): void {
    const cx = Math.round((this.walkMode ? this.playerPos.x : this.orbit.x) + this.mapSize / 2);
    const cz = Math.round((this.walkMode ? this.playerPos.z : this.orbit.z) + this.mapDepth / 2);
    const targetY = this.walkMode
      ? Math.max(0, Math.floor(this.playerPos.y / PLATE_HEIGHT))
      : this.seaLevel;
    const toRemove: PlacedBrick[] = [];
    this.bricks.forEach((b) => {
      if (Math.hypot(b.x - cx, b.z - cz) <= radius && b.y >= targetY) {
        toRemove.push(b);
      }
    });
    if (toRemove.length > 0) {
      this.applyChange(toRemove, []);
      this.showToast(`Terreno aplainado (${toRemove.length} peças removidas)`);
    } else {
      this.showToast('Área já está limpa e plana');
    }
  }

  public placeFloraProp(
    kind: TreeSpecies | ProceduralPropKind,
    category: 'tree' | 'prop'
  ): void {
    const cx = Math.max(1, Math.min(this.mapSize - 1, (this.walkMode ? this.playerPos.x : this.orbit.x) + this.mapSize / 2));
    const cz = Math.max(1, Math.min(this.mapDepth - 1, (this.walkMode ? this.playerPos.z : this.orbit.z) + this.mapDepth / 2));
    // Place on top of highest block at (cx, cz), falling back to ground y = 0
    let topPlate = 0;
    const ix = Math.floor(cx);
    const iz = Math.floor(cz);
    this.bricks.forEach((b) => {
      const [nx, ny, nz] = gridDims(b);
      if (ix >= b.x && ix < b.x + nx && iz >= b.z && iz < b.z + nz) {
        topPlate = Math.max(topPlate, b.y + ny);
      }
    });
    const item: FloraPlacement = {
      id: `user_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      kind,
      category,
      x: cx,
      y: topPlate,
      z: cz,
      scale: 0.92 + Math.random() * 0.28,
      rotY: Math.random() * Math.PI * 2,
      seed: Math.floor(Math.random() * 999999),
    };
    this.customProps.push(item);
    this.mountFloraItem(item);
    this.shadowsDirty = true;
    const meta = FLORA_CATALOG.find((c) => c.id === kind);
    sound.play('place');
    this.showToast(`Modelo 3D colocado: ${meta?.label ?? kind}`);
  }

  public selectFloraBrush(
    kind: TreeSpecies | ProceduralPropKind,
    category: 'tree' | 'prop'
  ): void {
    this.activeFlora = {
      kind,
      category,
      yaw: this.brush.yaw,
      seed: Math.floor(Math.random() * 999999),
    };
    this.tool = 'placeFlora';
    this.pendingFirst = null;
    this.markerMesh.visible = false;
    this.rebuildFloraGhost();
    const meta = FLORA_CATALOG.find((c) => c.id === kind);
    sound.play('click');
    this.showToast(`${meta?.label ?? kind}: clique para colocar · F gira · Esc cancela`);
    this.emitHud(true);
  }

  public cancelFloraBrush(): void {
    if (!this.activeFlora && this.tool !== 'placeFlora') return;
    this.clearFloraBrushInternal();
    if (this.tool === 'placeFlora') this.tool = 'build';
    this.rebuildGhost();
    sound.play('click');
    this.emitHud(true);
  }

  private clearFloraBrushInternal(): void {
    this.activeFlora = null;
    this.clearFloraGhost();
  }

  private clearFloraGhost(): void {
    this.floraGhostGroup.visible = false;
    while (this.floraGhostGroup.children.length > 0) {
      const child = this.floraGhostGroup.children.pop()!;
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else {
            mat.dispose();
          }
        }
      });
    }
  }

  private rebuildFloraGhost(): void {
    this.clearFloraGhost();
    if (!this.activeFlora) return;
    const built =
      this.activeFlora.category === 'tree'
        ? this.assetLib.buildTree(this.activeFlora.kind as TreeSpecies, this.activeFlora.seed)
        : this.assetLib.buildProp(this.activeFlora.kind as ProceduralPropKind, this.activeFlora.seed);
    const alpha = Math.max(0.32, Math.min(0.88, this.settings.ghostOpacity + 0.12));
    built.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        const src = obj.material as THREE.MeshStandardMaterial;
        const cloned = src.clone();
        cloned.transparent = true;
        cloned.opacity = alpha;
        cloned.depthWrite = false;
        obj.material = cloned;
      }
    });
    this.floraGhostGroup.add(built.group);
    this.floraGhostGroup.rotation.y = this.activeFlora.yaw * (Math.PI / 2);
  }

  private getFloraAnchor(hit: PlacementResult): { x: number; y: number; z: number } {
    const x = Math.max(0.5, Math.min(this.mapSize - 0.5, hit.hitCell[0] + 0.5));
    const z = Math.max(0.5, Math.min(this.mapDepth - 0.5, hit.hitCell[2] + 0.5));
    let y = 0;
    if (hit.hitBlock) {
      const [, ny] = gridDims(hit.hitBlock);
      y = hit.hitBlock.y + ny;
    }
    if (this.activeFlora?.kind === 'lily_pad' && this.seaLevel > 0 && y < this.seaLevel) {
      y = this.seaLevel - 0.35;
    }
    return { x, y, z };
  }

  public clearCustomProps(): void {
    this.customProps = [];
    this.clearFloraGroup();
    if (this.worldMode === 'procedural' && (this.worldGen.floraStyle ?? '3d') !== 'lego') {
      const regen = generateProceduralWorld(this.mapSize, this.mapDepth, this.worldGen);
      for (const fp of regen.floraPlacements) {
        this.mountFloraItem(fp);
      }
    }
    this.shadowsDirty = true;
    this.showToast('Modelos 3D extras removidos');
  }

  public refreshProceduralFlora(): void {
    if (this.worldMode !== 'procedural') return;
    this.worldGen = {
      ...this.worldGen,
      floraStyle: this.settings.floraStyle,
      floraDensity: this.settings.floraDensity,
    };
    this.clearFloraGroup();
    if (this.settings.floraStyle !== 'lego') {
      const regen = generateProceduralWorld(this.mapSize, this.mapDepth, this.worldGen);
      for (const fp of regen.floraPlacements) {
        this.mountFloraItem(fp);
      }
    }
    for (const cp of this.customProps) {
      this.mountFloraItem(cp);
    }
    this.shadowsDirty = true;
  }

  private clearFloraGroup(): void {
    while (this.floraGroup.children.length > 0) {
      const child = this.floraGroup.children.pop()!;
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
    }
    this.swayTargets = [];
  }

  private mountFloraItem(item: FloraPlacement): void {
    const built =
      item.category === 'tree'
        ? this.assetLib.buildTree(item.kind as TreeSpecies, item.seed)
        : this.assetLib.buildProp(item.kind as ProceduralPropKind, item.seed);
    built.group.position.set(
      item.x - this.mapSize / 2,
      item.y * PLATE_HEIGHT,
      item.z - this.mapDepth / 2
    );
    built.group.rotation.y = item.rotY;
    built.group.scale.setScalar(item.scale);
    built.group.userData.propId = item.id;
    this.floraGroup.add(built.group);
    for (const s of built.swayTargets) {
      this.swayTargets.push(s);
    }
  }

  public loadPrefabToClipboard(name: string): void {
    const builder = PREFABS[name];
    if (!builder) return;
    this.clip = builder().map(cloneBlockData);
    this.tool = 'paste';
    this.pendingFirst = null;
    this.rebuildGhost();
    this.showToast(`${name} pronto: clique no mapa para posicionar`);
    sound.play('click');
    this.emitHud(true);
  }

  public cycleTimeOfDay(): void {
    const h = this.settings.hour;
    const next = h < 11 ? 16.5 : h < 19 ? 22.8 : 9.0;
    this.updateSettings({ hour: next });
    const l = computeLightingParams(next, this.settings.exposure);
    this.showToast(`Horário: ${l.label}`);
  }

  public updateSettings(patch: Partial<GameSettings>): void {
    this.settings = { ...this.settings, ...patch };
    this.applySettings(true);
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore
    }
    this.emitHud(true);
  }

  public resetSettings(): void {
    this.settings = { ...DEFAULT_SETTINGS };
    this.applySettings(true);
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore
    }
    this.showToast('Configurações restauradas');
    this.emitHud(true);
  }

  public clearAllBlocks(): void {
    const all = Array.from(this.bricks).map(cloneBlockData);
    if (!all.length) return;
    this.applyChange(Array.from(this.bricks), []);
    this.showToast('Mapa limpo (Ctrl+Z para desfazer)');
  }

  public undo(): void {
    const entry = this.undoStack.pop();
    if (!entry) return;
    for (const b of entry.added) {
      const found = this.findBrickAt(b);
      if (found) this.removeBrickImmediate(found);
    }
    for (const b of entry.removed) {
      if (isFree(b, this.cells, this.mapSize, this.mapDepth)) this.putBrickImmediate(b);
    }
    this.redoStack.push(entry);
    this.shadowsDirty = true;
    sound.play('undo');
    this.emitHud(true);
  }

  public redo(): void {
    const entry = this.redoStack.pop();
    if (!entry) return;
    for (const b of entry.removed) {
      const found = this.findBrickAt(b);
      if (found) this.removeBrickImmediate(found);
    }
    for (const b of entry.added) {
      if (isFree(b, this.cells, this.mapSize, this.mapDepth)) this.putBrickImmediate(b);
    }
    this.undoStack.push(entry);
    this.shadowsDirty = true;
    sound.play('place');
    this.emitHud(true);
  }

  public getBlockList(): Array<{ name: string; count: number }> {
    const counts = new Map<string, number>();
    this.bricks.forEach((b) => {
      const n = SHAPES[b.s]?.n ?? 'Peça';
      counts.set(n, (counts.get(n) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }

  public serialize(): string {
    const payload: SerializedWorld = {
      version: 3,
      mapSize: this.mapSize,
      mapSizeX: this.mapSize,
      mapSizeZ: this.mapDepth,
      name: this.activeWorldName,
      icon: this.activeWorldIcon,
      accentColor: this.activeWorldAccent,
      groundType: this.settings.groundType,
      blocks: Array.from(this.bricks).map(cloneBlockData),
    };
    return JSON.stringify(payload);
  }

  public saveManual(): void {
    try {
      localStorage.setItem(STORAGE_SAVE_KEY, this.serialize());
      const ok = this.saveActiveWorld(true);
      if (!ok) {
        this.showToast('Salvo parcialmente (memória do navegador quase cheia)');
      } else {
        this.showToast(`"${this.activeWorldName}" salvo com sucesso`);
      }
      sound.play('click');
      this.emitHud(true);
    } catch {
      this.showToast('Não foi possível salvar (memória cheia)');
      sound.play('error');
    }
  }

  public loadManual(): boolean {
    try {
      const raw = localStorage.getItem(STORAGE_SAVE_KEY);
      if (!raw) {
        this.showToast('Nenhuma construção salva encontrada');
        return false;
      }
      return this.restoreFromJson(raw);
    } catch {
      this.showToast('Erro ao carregar construção salva');
      return false;
    }
  }

  public loadAutosave(): boolean {
    try {
      const raw = localStorage.getItem(STORAGE_AUTO_KEY);
      if (!raw) return false;
      return this.restoreFromJson(raw);
    } catch {
      return false;
    }
  }

  public restoreFromJson(text: string): boolean {
    try {
      const parsed = JSON.parse(text) as Partial<SerializedWorld> & { N?: number; b?: BlockData[] };
      // Support v3 rectangular, v2 square, and original HTML export format { N, b }
      const rawSx = parsed.mapSizeX ?? parsed.mapSize ?? parsed.N;
      const rawSz = parsed.mapSizeZ ?? parsed.mapSize ?? parsed.N;
      const blocks = parsed.blocks ?? parsed.b;
      if (!rawSx || !rawSz || rawSx < 8 || rawSx > 160 || rawSz < 8 || rawSz > 160 || !Array.isArray(blocks)) {
        throw new Error('Formato inválido');
      }
      const sx = Math.round(rawSx);
      const sz = Math.round(rawSz);
      this.activeWorldId = generateWorldId();
      this.activeWorldName = typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : `Importado ${sx}×${sz}`;
      this.activeWorldIcon = parsed.icon ?? 'compass';
      this.activeWorldAccent = parsed.accentColor ?? '#06b6d4';
      if (typeof parsed.groundType === 'number') {
        this.settings.groundType = parsed.groundType;
      }
      this.screen = 'playing';
      document.body.dataset.state = 'playing';
      this.initMap(sx, sz);
      for (const rawB of blocks) {
        if (typeof rawB?.s !== 'number' || rawB.s < 0 || rawB.s >= SHAPES.length) continue;
        const clean: BlockData = {
          s: rawB.s,
          c: typeof rawB.c === 'string' ? rawB.c : COLORS[0],
          t: typeof rawB.t === 'number' && rawB.t >= 0 && rawB.t < TEXTURES.length ? rawB.t : 0,
          yaw: ((rawB.yaw ?? 0) % 4 + 4) % 4,
          tilt: ((rawB.tilt ?? 0) % 4 + 4) % 4,
          x: Math.round(rawB.x ?? 0),
          y: Math.round(rawB.y ?? 0),
          z: Math.round(rawB.z ?? 0),
          e: ([0, 1, 2, 3].includes(rawB.e) ? rawB.e : 0) as StudStyle,
        };
        if (isFree(clean, this.cells, this.mapSize, this.mapDepth)) this.putBrickImmediate(clean);
      }
      this.shadowsDirty = true;
      this.saveActiveWorld(false);
      this.showToast(`Carregado: ${this.bricks.size} peças (${sx}×${sz})`);
      sound.unlockAmbient();
      sound.play('click');
      this.emitHud(true);
      return true;
    } catch {
      this.showToast('Arquivo de construção inválido');
      sound.play('error');
      return false;
    }
  }

  public exportJson(): void {
    const blob = new Blob([this.serialize()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oficina-blocos-${this.mapSize}x${this.mapDepth}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.showToast('Arquivo JSON exportado');
  }

  public capturePhoto(): void {
    this.render();
    const url = this.renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'oficina-de-blocos.png';
    a.click();
    this.showToast('Foto PNG salva');
    sound.play('click');
  }

  public showToast(msg: string): void {
    this.toastMsg = msg;
    this.toastTimer = 3.0;
    this.hudDirty = true;
  }

  // ===== WORLD INTERNALS =====

  private initMap(sizeX: number, sizeZ: number = sizeX): void {
    this.mapSize = sizeX;
    this.mapDepth = sizeZ;
    this.clearBricksInternal();
    this.undoStack = [];
    this.redoStack = [];
    this.pendingFirst = null;
    this.markerMesh.visible = false;

    if (this.groundMesh) {
      this.scene.remove(this.groundMesh);
      this.groundMesh.geometry.dispose();
      (this.groundMesh.material as THREE.Material).dispose();
    }
    if (this.groundRimMesh) {
      this.scene.remove(this.groundRimMesh);
      this.groundRimMesh.geometry.dispose();
      (this.groundRimMesh.material as THREE.Material).dispose();
    }
    if (this.studsInstanced) {
      this.scene.remove(this.studsInstanced);
      this.studsInstanced.geometry.dispose();
      (this.studsInstanced.material as THREE.Material).dispose();
      this.studsInstanced = null;
    }
    if (this.gridHelper) {
      this.scene.remove(this.gridHelper);
      this.gridHelper.geometry.dispose();
      (this.gridHelper.material as THREE.Material).dispose();
      this.gridHelper = null;
    }

    const gDef = GROUND_TYPES[this.settings.groundType] ?? GROUND_TYPES[0];
    const groundMat = new THREE.MeshStandardMaterial({
      color: gDef.color,
      roughness: gDef.roughness,
      metalness: this.settings.groundType === 3 ? 0.15 : 0.02,
      envMapIntensity: 0.16,
    });
    this.groundMesh = new THREE.Mesh(new THREE.BoxGeometry(sizeX, 0.5, sizeZ), groundMat);
    this.groundMesh.position.y = -0.25;
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    // Subtle dark architectural rim table skirt around baseplate
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#1b2738',
      roughness: 0.78,
      metalness: 0.12,
      envMapIntensity: 0.12,
    });
    this.groundRimMesh = new THREE.Mesh(new THREE.BoxGeometry(sizeX + 1.2, 0.7, sizeZ + 1.2), rimMat);
    this.groundRimMesh.position.y = -0.45;
    this.groundRimMesh.receiveShadow = true;
    this.scene.add(this.groundRimMesh);

    // Ground studs via InstancedMesh (skip only huge maps on software GL for responsiveness)
    const studCount = sizeX * sizeZ;
    if (!(this.isSoftwareGl && studCount > 4500)) {
      const studGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.08, this.isSoftwareGl ? 6 : 10);
      this.studsInstanced = new THREE.InstancedMesh(studGeo, groundMat, studCount);
      const mat4 = new THREE.Matrix4();
      let idx = 0;
      for (let z = 0; z < sizeZ; z++) {
        for (let x = 0; x < sizeX; x++) {
          mat4.makeTranslation(x - sizeX / 2 + 0.5, 0.04, z - sizeZ / 2 + 0.5);
          this.studsInstanced.setMatrixAt(idx++, mat4);
        }
      }
      this.studsInstanced.instanceMatrix.needsUpdate = true;
      this.studsInstanced.computeBoundingSphere();
      this.studsInstanced.receiveShadow = true;
      this.scene.add(this.studsInstanced);
    }

    const span = Math.max(sizeX, sizeZ);
    this.orbit = {
      x: 0,
      y: 2.2,
      z: 0,
      yaw: 0.62,
      elev: 0.5,
      radius: Math.min(span, 64) * 1.15,
    };

    this.clearFloraGroup();
    this.customProps = [];
    this.updateGridHelper();
    this.rebuildWaterSurface();
    this.shadowFitCenter.set(1e9, 1e9);
    this.shadowsDirty = true;
  }

  private rebuildWaterSurface(): void {
    if (this.waterMesh) {
      this.scene.remove(this.waterMesh);
      this.waterMesh.geometry.dispose();
      this.waterMesh = null;
    }

    const wantWater =
      this.settings.realisticWater &&
      (this.seaLevel > 0 || this.settings.groundType === 3);
    if (!wantWater) return;

    if (!this.waterMat) {
      this.waterMat = createRealisticWaterMaterial();
    }

    const segs = this.isSoftwareGl ? 18 : 42;
    const geo = new THREE.PlaneGeometry(this.mapSize, this.mapDepth, segs, segs);
    geo.rotateX(-Math.PI / 2);
    this.waterMesh = new THREE.Mesh(geo, this.waterMat);
    const wy = this.seaLevel > 0 ? this.seaLevel * PLATE_HEIGHT - 0.16 : 0.06;
    this.waterMesh.position.set(0, wy, 0);
    this.waterMesh.renderOrder = 4;
    this.scene.add(this.waterMesh);
  }

  private populateDemoPrefabs(offX = 0, offZ = 0): void {
    const placements: Array<[string, number, number]> = [
      ['Casa', 7 + offX, 7 + offZ],
      ['Torre', 20 + offX, 4 + offZ],
      ['Árvore', 2 + offX, 11 + offZ],
      ['Árvore', 24 + offX, 13 + offZ],
      ['Carro', 17 + offX, 17 + offZ],
      ['Farol', 27 + offX, 20 + offZ],
      ['Bosque', 1 + offX, 0 + offZ],
      ['Fonte', 10 + offX, 18 + offZ],
    ];
    for (const [name, ox, oz] of placements) {
      const builder = PREFABS[name];
      if (!builder) continue;
      for (const piece of builder()) {
        const b: BlockData = { ...piece, x: piece.x + ox, z: piece.z + oz };
        if (isFree(b, this.cells, this.mapSize, this.mapDepth)) {
          this.putBrickImmediate(b);
        }
      }
    }
  }

  private loadDemoWorld(): void {
    this.activeWorldId = null;
    this.activeWorldName = 'Oficina Demo';
    this.initMap(32, 32);
    this.populateDemoPrefabs(0, 0);
    // Offset framing gently right of the Start card so the village fills the open hero area
    this.orbit = { x: -3.2, y: 2.8, z: 0.5, yaw: 0.42, elev: 0.35, radius: 33 };
    this.updateLighting();
    this.shadowsDirty = true;
  }

  private clearBricksInternal(): void {
    this.bricks.forEach((b) => this.worldGroup.remove(b.obj));
    this.bricks.clear();
    this.cells.clear();
  }

  private putBrickImmediate(b: BlockData): PlacedBrick {
    const clean = cloneBlockData(b);
    const geo = getShapeGeometry(clean.s, clean.e);
    const mat = getBlockMaterial(
      clean.c,
      clean.t,
      this.settings.bumpStrength * 0.024,
      this.settings.envReflections ? computeLightingParams(this.settings.hour, this.settings.exposure).envIntensity : 0
    );

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = !this.isSoftwareGl && this.settings.shadows;
    mesh.receiveShadow = true;

    const group = new THREE.Group();
    group.add(mesh);
    group.rotation.set((clean.tilt * Math.PI) / 2, (clean.yaw * Math.PI) / 2, 0, 'YXZ');
    const [cx, cy, cz] = blockCenterWorld(clean, this.mapSize, this.mapDepth);
    group.position.set(cx, cy, cz);
    group.updateMatrix();
    group.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;

    const placed: PlacedBrick = { ...clean, obj: group };
    this.worldGroup.add(group);
    this.bricks.add(placed);
    for (const k of occupiedKeys(placed)) {
      this.cells.set(k, placed);
    }
    return placed;
  }

  private removeBrickImmediate(brick: PlacedBrick): void {
    this.worldGroup.remove(brick.obj);
    this.bricks.delete(brick);
    for (const k of occupiedKeys(brick)) {
      this.cells.delete(k);
    }
  }

  private findBrickAt(b: BlockData): PlacedBrick | null {
    const hit = this.cells.get(cellKey(b.x, b.y, b.z));
    if (hit && hit.x === b.x && hit.y === b.y && hit.z === b.z && hit.s === b.s) return hit;
    for (const candidate of this.bricks) {
      if (candidate.x === b.x && candidate.y === b.y && candidate.z === b.z && candidate.s === b.s) {
        return candidate;
      }
    }
    return null;
  }

  private applyChange(toRemove: PlacedBrick[], toAdd: BlockData[]): void {
    const removedData: BlockData[] = [];
    const addedData: BlockData[] = [];

    for (const brick of toRemove) {
      if (this.bricks.has(brick)) {
        removedData.push(cloneBlockData(brick));
        this.removeBrickImmediate(brick);
      }
    }

    for (const data of toAdd) {
      if (
        isFree(data, this.cells, this.mapSize, this.mapDepth) &&
        !isInsidePlayer(data, this.mapSize, this.playerPos, this.walkMode, this.mapDepth)
      ) {
        this.putBrickImmediate(data);
        addedData.push(cloneBlockData(data));
      }
    }

    if (removedData.length + addedData.length > 0) {
      this.undoStack.push({ removed: removedData, added: addedData });
      if (this.undoStack.length > 150) this.undoStack.shift();
      this.redoStack = [];
      this.shadowsDirty = true;
      sound.play(addedData.length > 0 ? 'place' : 'remove');
      this.emitHud(true);
    } else if (toAdd.length > 0) {
      sound.play('error');
      this.showToast('Sem espaço para colocar a peça aqui');
    }
  }

  private rebuildGhost(): void {
    while (this.ghostGroup.children.length > 0) {
      this.ghostGroup.remove(this.ghostGroup.children[0]);
    }

    const addPreviewPiece = (b: BlockData) => {
      const geo = getShapeGeometry(b.s, b.e);
      const edges = getShapeEdges(b.s, b.e);
      const fill = new THREE.Mesh(geo, this.ghostFillMat);
      const wire = new THREE.LineSegments(edges, this.ghostLineMat);
      const holder = new THREE.Group();
      holder.add(fill, wire);
      holder.rotation.set((b.tilt * Math.PI) / 2, (b.yaw * Math.PI) / 2, 0, 'YXZ');
      this.ghostGroup.add(holder);
    };

    if (this.tool === 'paste' && this.clip.length > 0) {
      const maxPreview = Math.min(this.clip.length, 48);
      for (let i = 0; i < maxPreview; i++) {
        addPreviewPiece(this.clip[i]);
      }
    } else {
      addPreviewPiece({ ...this.brush, x: 0, y: 0, z: 0 });
    }
  }

  private updateGridHelper(): void {
    if (this.gridHelper && !this.settings.showGrid) {
      this.scene.remove(this.gridHelper);
      this.gridHelper.geometry.dispose();
      (this.gridHelper.material as THREE.Material).dispose();
      this.gridHelper = null;
    }
    if (this.settings.showGrid && !this.gridHelper) {
      const hw = this.mapSize / 2;
      const hd = this.mapDepth / 2;
      const pts: number[] = [];
      for (let x = 0; x <= this.mapSize; x++) {
        const px = x - hw;
        pts.push(px, 0.09, -hd, px, 0.09, hd);
      }
      for (let z = 0; z <= this.mapDepth; z++) {
        const pz = z - hd;
        pts.push(-hw, 0.09, pz, hw, 0.09, pz);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const mat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.28 });
      this.gridHelper = new THREE.LineSegments(geo, mat);
      this.scene.add(this.gridHelper);
    }
  }

  private applySettings(updateShadows: boolean): void {
    sound.configure(this.settings.soundEnabled, this.settings.soundVolume);

    const targetPR = this.isSoftwareGl ? 1 : Math.min(2, this.settings.pixelRatio * this.dynScale);
    this.renderer.setPixelRatio(targetPR);
    this.resize();

    const baseFov = this.settings.fov;
    this.currentFov = zoomToFov(baseFov, this.zoomLevel);
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();

    // Ground color
    if (this.groundMesh) {
      const gDef = GROUND_TYPES[this.settings.groundType] ?? GROUND_TYPES[0];
      const gm = this.groundMesh.material as THREE.MeshStandardMaterial;
      gm.color.set(gDef.color);
      gm.roughness = gDef.roughness;
    }

    // Shadows
    const wantShadows = !this.isSoftwareGl && this.settings.shadows;
    this.renderer.shadowMap.enabled = wantShadows;
    this.sunLight.castShadow = wantShadows;
    this.sunLight.shadow.radius = this.settings.shadowSoftness;

    const shadowSizes = [1024, 2048, 4096];
    const targetSize = shadowSizes[this.settings.shadowQuality] ?? 2048;
    if (wantShadows && this.sunLight.shadow.mapSize.x !== targetSize) {
      this.sunLight.shadow.mapSize.set(targetSize, targetSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }

    this.bricks.forEach((b) => {
      const mesh = b.obj.children[0] as THREE.Mesh;
      if (mesh) mesh.castShadow = wantShadows;
    });

    // Toggle hollow LEGO bricks geometry live if user flips the setting
    const hollowChanged =
      this.bricks.size > 0 &&
      (() => {
        const prevKey = (Array.from(this.bricks)[0]?.obj?.children[0] as THREE.Mesh | undefined)?.geometry?.uuid;
        setHollowBricksEnabled(this.settings.hollowBricks);
        const nextGeo = getShapeGeometry(Array.from(this.bricks)[0].s, Array.from(this.bricks)[0].e);
        return prevKey !== nextGeo.uuid;
      })();
    if (hollowChanged) {
      this.bricks.forEach((b) => {
        const mesh = b.obj.children[0] as THREE.Mesh | undefined;
        if (mesh) mesh.geometry = getShapeGeometry(b.s, b.e);
      });
      this.rebuildGhost();
    } else {
      setHollowBricksEnabled(this.settings.hollowBricks);
    }

    this.scene.environment = this.settings.envReflections ? this.envTexture : null;
    if (
      this.worldMode === 'procedural' &&
      (this.worldGen.floraStyle !== this.settings.floraStyle ||
        this.worldGen.floraDensity !== this.settings.floraDensity)
    ) {
      this.refreshProceduralFlora();
    }

    this.updateGridHelper();
    this.rebuildWaterSurface();
    this.updateLighting();
    if (updateShadows) {
      this.shadowFitCenter.set(1e9, 1e9);
      this.shadowsDirty = true;
    }
  }

  private updateLighting(): void {
    const l = computeLightingParams(this.settings.hour, this.settings.exposure, {
      skyPreset: this.settings.skyPreset,
      skyTopColor: this.settings.skyTopColor,
      skyHorizonColor: this.settings.skyHorizonColor,
      skyGroundColor: this.settings.skyGroundColor,
      aoStrength: this.settings.aoStrength,
      reflectionStrength: this.settings.rtxEnabled
        ? Math.max(1.25, this.settings.reflectionStrength)
        : this.settings.reflectionStrength,
    });

    const preset = this.settings.skyPreset !== 'auto' && this.settings.skyPreset !== 'custom'
      ? SKY_PRESETS.find((p) => p.id === this.settings.skyPreset)
      : undefined;

    this.skyUniforms.topColor.value.set(l.skyTop);
    this.skyUniforms.horizonColor.value.set(l.skyHorizon);
    this.skyUniforms.groundColor.value.set(l.skyGround);
    this.skyUniforms.sunDir.value.set(...l.sunDir);
    this.skyUniforms.night.value = l.nightAmount;
    this.skyUniforms.cloudCover.value = this.settings.cloudCover;
    this.skyUniforms.cloudsOn.value = this.settings.clouds ? 1 : 0;
    this.skyUniforms.cloudSpeed.value = this.settings.cloudSpeed;
    this.skyUniforms.cloudStyle.value = this.settings.cloudStyle;
    this.skyUniforms.cloudTint.value.set(preset?.cloudTint ?? this.settings.cloudTint);
    this.skyUniforms.sunSize.value = this.settings.sunSize;
    this.skyUniforms.sunGlow.value = this.settings.sunGlow;
    this.skyUniforms.sunRays.value = this.settings.rtxEnabled
      ? Math.max(0.55, this.settings.sunRays)
      : this.settings.sunRays;
    this.skyUniforms.starDensity.value = preset?.stars !== undefined && this.settings.skyPreset !== 'custom'
      ? Math.max(this.settings.starDensity, preset.stars)
      : this.settings.starDensity;
    this.skyUniforms.moonSize.value = this.settings.moonSize;
    this.skyUniforms.auroraOn.value = this.settings.auroraEnabled || preset?.aurora ? 1 : 0;
    this.skyUniforms.auroraIntensity.value = this.settings.auroraIntensity;
    this.skyUniforms.atmosphereHaze.value = this.settings.atmosphereHaze;

    this.lightDirVec.set(...l.lightDir).normalize();
    this.sunLight.color.set(l.sunColor);
    this.sunLight.intensity = l.sunIntensity;

    this.hemiLight.color.set(l.hemiSkyColor);
    this.hemiLight.groundColor.set(l.hemiGroundColor);
    this.hemiLight.intensity = l.hemiIntensity;

    this.rimLight.intensity = l.dayAmount * 0.24 + l.nightAmount * 0.06;

    this.fog.color.set(l.fogColor);
    this.fog.density = this.settings.fog ? this.settings.fogDensity : 0;

    this.renderer.toneMappingExposure = l.exposure;

    // Color correction & bloom sync
    const cc = this.settings.colorCorrectionEnabled;
    const bright = cc ? this.settings.brightness : 1.0;
    const cont = cc ? this.settings.contrast : 1.0;
    const sat = cc ? this.settings.saturation : 1.0;
    const temp = cc ? this.settings.temperature : 0.0;
    const vig = cc ? this.settings.vignette : 0.0;

    if (this.composer && this.gradePass && this.bloomPass) {
      this.bloomPass.enabled = this.settings.bloomEnabled || this.settings.rtxEnabled;
      this.bloomPass.strength = this.settings.rtxEnabled
        ? Math.max(0.24, this.settings.bloomStrength)
        : this.settings.bloomStrength;
      this.bloomPass.threshold = this.settings.bloomThreshold;

      this.gradePass.uniforms.brightness.value = bright;
      this.gradePass.uniforms.contrast.value = cont;
      this.gradePass.uniforms.saturation.value = sat;
      this.gradePass.uniforms.temperature.value = temp;
      this.gradePass.uniforms.vignette.value = vig;
      this.gradePass.uniforms.sharpen.value = this.settings.sharpen;
      this.gradePass.uniforms.chromaticAberration.value = this.settings.chromaticAberration;
      this.gradePass.uniforms.grain.value = this.settings.grain;
      this.gradePass.uniforms.dof.value = this.settings.dof;
      this.gradePass.uniforms.lensFlare.value = this.settings.lensFlare;
      this.renderer.domElement.style.filter = 'none';
    } else {
      // Fallback CSS filter for software WebGL so color correction stays visible everywhere
      const filters: string[] = [];
      if (Math.abs(bright - 1) > 0.02) filters.push(`brightness(${bright.toFixed(2)})`);
      if (Math.abs(cont - 1) > 0.02) filters.push(`contrast(${cont.toFixed(2)})`);
      if (Math.abs(sat - 1) > 0.02) filters.push(`saturate(${sat.toFixed(2)})`);
      if (temp > 0.08) filters.push(`sepia(${(temp * 0.18).toFixed(2)})`);
      if (temp < -0.08) filters.push(`hue-rotate(${(temp * 14).toFixed(1)}deg)`);
      this.renderer.domElement.style.filter = filters.length ? filters.join(' ') : 'none';
    }

    // Sync realistic animated water shader with sky, sun & clarity
    if (this.waterMat) {
      this.waterMat.uniforms.uSunDir.value.set(...l.sunDir);
      this.waterMat.uniforms.uSunColor.value.set(l.sunColor);
      this.waterMat.uniforms.uSkyTop.value.set(l.skyTop);
      this.waterMat.uniforms.uSkyHorizon.value.set(l.skyHorizon);
      this.waterMat.uniforms.uClarity.value = this.settings.waterClarity;
      this.waterMat.uniforms.uNight.value = l.nightAmount;
    }

    const activeEnv = this.settings.envReflections ? l.envIntensity : 0;
    this.scene.environmentIntensity = activeEnv;
    if (this.groundMesh) {
      (this.groundMesh.material as THREE.MeshStandardMaterial).envMapIntensity = activeEnv * 0.4;
    }
    if (this.groundRimMesh) {
      (this.groundRimMesh.material as THREE.MeshStandardMaterial).envMapIntensity = activeEnv * 0.28;
    }

    const gloss = this.settings.rtxEnabled
      ? Math.max(0.25, this.settings.specularGloss)
      : this.settings.specularGloss;
    updateAllMaterialEnvironment(this.settings.bumpStrength * 0.024, activeEnv, gloss);

    // Sync ambient nature soundscape with active time of day
    sound.configureAmbient({
      enabled: this.settings.ambientEnabled,
      masterVolume: this.settings.ambientMasterVolume,
      mode: this.settings.ambientMode,
      hour: this.settings.hour,
      windVolume: this.settings.ambientWindVolume,
      birdsVolume: this.settings.ambientBirdsVolume,
      cicadasVolume: this.settings.ambientCicadasVolume,
      cricketsVolume: this.settings.ambientCricketsVolume,
    });

    this.fitShadowCamera(true);
  }

  private fitShadowCamera(force = false): void {
    const cx = this.walkMode ? this.playerPos.x : this.orbit.x;
    const cz = this.walkMode ? this.playerPos.z : this.orbit.z;
    if (!force && Math.hypot(cx - this.shadowFitCenter.x, cz - this.shadowFitCenter.y) < 4) {
      return;
    }
    this.shadowFitCenter.set(Math.round(cx), Math.round(cz));
    const r = Math.min(Math.max(this.mapSize, this.mapDepth) * 0.8, this.settings.shadowDistance);
    const sc = this.sunLight.shadow.camera;
    sc.left = -r;
    sc.right = r;
    sc.top = r;
    sc.bottom = -r;
    sc.updateProjectionMatrix();

    this.sunLight.target.position.set(this.shadowFitCenter.x, 0, this.shadowFitCenter.y);
    this.sunLight.target.updateMatrixWorld();
    this.sunLight.position.copy(this.lightDirVec).multiplyScalar(95).add(this.sunLight.target.position);
    this.shadowsDirty = true;
  }

  private updateWeather(dt: number): void {
    const active = this.settings.weather > 0;
    this.rainPoints.visible = active;
    if (!active) return;
    const snow = this.settings.weather === 2;
    const mat = this.rainPoints.material as THREE.PointsMaterial;
    mat.color.set(snow ? '#ffffff' : '#9cc7ff');
    mat.size = snow ? 0.24 : 0.14;
    const speed = snow ? 3.5 : 28;
    const arr = this.rainPositions;
    for (let i = 1; i < arr.length; i += 3) {
      arr[i] -= speed * dt;
      if (arr[i] < 0) arr[i] += 38;
    }
    (this.rainPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  /**
   * Voxel DDA raycast returning exact hit cell, hit face normal, and flush placement.
   */
  private raycastAim(): PlacementResult | null {
    if (!this.groundMesh) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    if (this.walkMode) {
      this.ndcVec.set(0, 0);
    } else {
      this.ndcVec.set((this.pointerX / w) * 2 - 1, 1 - (this.pointerY / h) * 2);
    }
    this.raycaster.setFromCamera(this.ndcVec, this.camera);

    const o = this.raycaster.ray.origin;
    const d = this.raycaster.ray.direction;

    const px = o.x + this.mapSize / 2;
    const py = o.y / PLATE_HEIGHT;
    const pz = o.z + this.mapDepth / 2;
    const vx = d.x;
    const vy = d.y / PLATE_HEIGHT;
    const vz = d.z;

    const cx = Math.floor(px);
    const cy = Math.floor(py);
    const cz = Math.floor(pz);
    const c = [cx, cy, cz];
    const st = [vx >= 0 ? 1 : -1, vy >= 0 ? 1 : -1, vz >= 0 ? 1 : -1];
    const td = [
      Math.abs(1 / (vx || 1e-9)),
      Math.abs(1 / (vy || 1e-9)),
      Math.abs(1 / (vz || 1e-9)),
    ];
    const tm = [
      (vx >= 0 ? cx + 1 - px : px - cx) * td[0],
      (vy >= 0 ? cy + 1 - py : py - cy) * td[1],
      (vz >= 0 ? cz + 1 - pz : pz - cz) * td[2],
    ];

    let hitAxis = 1;
    let dist = 0;
    let hitBrick: PlacedBrick | null = null;
    let hit = false;
    const maxDist = this.walkMode ? 24 : 500;

    for (let step = 0; step < 1800 && dist < maxDist; step++) {
      const b = this.cells.get(cellKey(c[0], c[1], c[2]));
      if (b) {
        hitBrick = b;
        hit = true;
        break;
      }
      if (c[1] < 0) {
        if (c[0] >= 0 && c[0] < this.mapSize && c[2] >= 0 && c[2] < this.mapDepth) {
          hit = true;
        }
        break;
      }
      if (tm[0] < tm[1]) {
        if (tm[0] < tm[2]) {
          hitAxis = 0;
        } else {
          hitAxis = 2;
        }
      } else if (tm[1] < tm[2]) {
        hitAxis = 1;
      } else {
        hitAxis = 2;
      }
      dist = tm[hitAxis];
      tm[hitAxis] += td[hitAxis];
      c[hitAxis] += st[hitAxis];
    }

    if (!hit) {
      // Bedrock-style air-assist placement in walk mode (attach adjacent to player footing when aiming at sky/void)
      if (this.walkMode && this.settings.airAssist) {
        const fx = Math.floor(this.playerPos.x + this.mapSize / 2 + d.x * 3.0);
        const fy = Math.floor(Math.max(0, this.playerPos.y / PLATE_HEIGHT - 1));
        const fz = Math.floor(this.playerPos.z + this.mapDepth / 2 + d.z * 3.0);
        if (fx >= 0 && fx < this.mapSize && fz >= 0 && fz < this.mapDepth) {
          const assist = computePlacement(
            this.brush,
            [fx, fy, fz],
            [0, 1, 0],
            null,
            this.cells,
            this.mapSize,
            this.playerPos,
            this.walkMode,
            this.mapDepth,
            this.settings.placementMode
          );
          if (assist.valid) return assist;
        }
      }
      return null;
    }

    const normal: [number, number, number] = [0, 0, 0];
    normal[hitAxis] = -st[hitAxis];

    const res = computePlacement(
      this.brush,
      [c[0], c[1], c[2]],
      normal,
      hitBrick,
      this.cells,
      this.mapSize,
      this.playerPos,
      this.walkMode,
      this.mapDepth,
      this.settings.placementMode
    );
    res.hitBlock = hitBrick;
    return res;
  }

  private performAction(isRightClickErase: boolean): void {
    this.swingPhase = 1.0;
    const hit = this.raycastAim();
    if (!hit) return;

    const hitBrick = hit.hitBlock as PlacedBrick | null;
    const nb = hit.placed;
    const activeTool: ToolId = isRightClickErase ? 'erase' : this.tool;

    // Right-click while holding a 3D flora brush cancels it cleanly
    if (isRightClickErase && this.tool === 'placeFlora') {
      this.cancelFloraBrush();
      return;
    }

    // Live 3D model placement from Inventário → Natureza
    if (activeTool === 'placeFlora' && this.activeFlora) {
      const anchor = this.getFloraAnchor(hit);
      const item: FloraPlacement = {
        id: `user_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        kind: this.activeFlora.kind,
        category: this.activeFlora.category,
        x: anchor.x,
        y: anchor.y,
        z: anchor.z,
        scale: 0.92 + Math.random() * 0.24,
        rotY: this.activeFlora.yaw * (Math.PI / 2),
        seed: this.activeFlora.seed,
      };
      this.customProps.push(item);
      this.mountFloraItem(item);
      this.shadowsDirty = true;
      // Rotate seed gently for natural variety on the next click
      this.activeFlora.seed = Math.floor(Math.random() * 999999);
      this.rebuildFloraGhost();
      sound.play('place');
      this.emitHud(true);
      return;
    }

    // Single placement
    if (activeTool === 'build') {
      this.applyChange([], mirrorBricks([nb], this.mapSize, this.mirror));
      return;
    }

    if (activeTool === 'paste') {
      if (!this.clip.length) {
        this.showToast('Nada copiado ainda');
        return;
      }
      const list = computePaste(this.clip, nb, this.cells, this.mapSize, this.playerPos, this.walkMode, this.mapDepth);
      this.applyChange([], list);
      return;
    }

    if (activeTool === 'column') {
      const [, h] = gridDims(nb);
      const list = stackLevels([nb], 6, h);
      this.applyChange([], mirrorBricks(list, this.mapSize, this.mirror));
      return;
    }

    // Two-point tools
    const def = TOOL_MAP[activeTool];
    if (def?.twoPoint) {
      if (!this.pendingFirst) {
        this.pendingFirst = cloneBlockData(nb);
        const [cx, cy, cz] = blockCenterWorld(nb, this.mapSize, this.mapDepth);
        this.markerMesh.position.set(cx, cy - extents(nb)[1] / 2 + 0.1, cz);
        this.markerMesh.visible = true;
        this.showToast(`${def.label}: clique no segundo ponto`);
        sound.play('click');
        this.emitHud(true);
        return;
      }

      const a = this.pendingFirst;
      this.pendingFirst = null;
      this.markerMesh.visible = false;
      const [, stepH] = gridDims(a);
      const [sx, , sz] = gridDims(a);

      const bricksInRect = () =>
        Array.from(this.bricks).filter(
          (o) =>
            o.x >= Math.min(a.x, nb.x) &&
            o.x <= Math.max(a.x, nb.x) &&
            o.z >= Math.min(a.z, nb.z) &&
            o.z <= Math.max(a.z, nb.z)
        );

      switch (activeTool) {
        case 'line':
          this.applyChange([], mirrorBricks(buildSpan(a, nb, true), this.mapSize, this.mirror));
          break;
        case 'area':
          this.applyChange([], mirrorBricks(buildSpan(a, nb, false), this.mapSize, this.mirror));
          break;
        case 'wall':
          this.applyChange([], mirrorBricks(stackLevels(buildSpan(a, nb, true), 4, stepH), this.mapSize, this.mirror));
          break;
        case 'frameRect':
          this.applyChange([], mirrorBricks(rectEdges(buildSpan(a, nb, false)), this.mapSize, this.mirror));
          break;
        case 'room': {
          const edges = rectEdges(buildSpan(a, nb, false));
          this.applyChange([], mirrorBricks(stackLevels(edges, 5, stepH), this.mapSize, this.mirror));
          break;
        }
        case 'boxClosed': {
          const base = buildSpan(a, nb, false);
          const edges = rectEdges(base);
          const roof = base.map((o) => ({ ...cloneBlockData(o), y: a.y + 4 * stepH }));
          this.applyChange([], mirrorBricks([...base, ...stackLevels(edges, 4, stepH), ...roof], this.mapSize, this.mirror));
          break;
        }
        case 'castle': {
          const edges = rectEdges(buildSpan(a, nb, false));
          const crenels = edges.filter((_, i) => i % 2 === 0).map((o) => ({ ...cloneBlockData(o), y: a.y + 4 * stepH }));
          this.applyChange([], mirrorBricks([...stackLevels(edges, 4, stepH), ...crenels], this.mapSize, this.mirror));
          break;
        }
        case 'circle':
          this.applyChange([], mirrorBricks(buildCircle(a, nb), this.mapSize, this.mirror));
          break;
        case 'dome':
          this.applyChange([], buildShell(a, nb, 'dome'));
          break;
        case 'sphere':
          this.applyChange([], buildShell(a, nb, 'sphere'));
          break;
        case 'pyramid':
          this.applyChange([], buildPyramid(a, nb));
          break;
        case 'stairsRun': {
          const line = buildSpan(a, nb, true);
          const out: BlockData[] = [];
          line.forEach((o, i) => {
            const levels = Math.min(i + 1, 24);
            for (let j = 0; j < levels; j++) {
              out.push({ ...cloneBlockData(o), y: o.y + j * stepH });
            }
          });
          this.applyChange([], mirrorBricks(out, this.mapSize, this.mirror));
          break;
        }
        case 'spiral': {
          const r = Math.max(sx, sz, Math.min(10, Math.hypot(nb.x - a.x, nb.z - a.z)));
          const out: BlockData[] = [];
          for (let i = 0; i < 36; i++) {
            const ang = (i * Math.max(sx, sz) * 1.15) / r;
            out.push({
              ...cloneBlockData(a),
              x: Math.round(a.x + Math.cos(ang) * r),
              z: Math.round(a.z + Math.sin(ang) * r),
              y: a.y + i * stepH,
            });
          }
          this.applyChange([], out);
          break;
        }
        case 'chessFloor': {
          const span = buildSpan(a, nb, false).map((o) => ({
            ...cloneBlockData(o),
            c: (Math.round((o.x - a.x) / sx) + Math.round((o.z - a.z) / sz)) % 2 === 0 ? a.c : '#ffffff',
          }));
          this.applyChange([], mirrorBricks(span, this.mapSize, this.mirror));
          break;
        }
        case 'scatter': {
          const span = buildSpan(a, nb, false)
            .filter(() => Math.random() < 0.35)
            .map((o) => ({ ...cloneBlockData(o), yaw: sx === sz ? Math.floor(Math.random() * 4) : o.yaw }));
          this.applyChange([], mirrorBricks(span, this.mapSize, this.mirror));
          break;
        }
        case 'eraseArea':
          this.applyChange(bricksInRect(), []);
          break;
        case 'paintArea': {
          const list = bricksInRect();
          this.applyChange(
            list,
            list.map((o) => ({ ...cloneBlockData(o), c: this.brush.c, t: this.brush.t }))
          );
          break;
        }
        case 'texArea': {
          const list = bricksInRect();
          this.applyChange(
            list,
            list.map((o) => ({ ...cloneBlockData(o), t: this.brush.t }))
          );
          break;
        }
        case 'randPaint': {
          const list = bricksInRect();
          this.applyChange(
            list,
            list.map((o) => ({ ...cloneBlockData(o), c: COLORS[Math.floor(Math.random() * COLORS.length)] }))
          );
          break;
        }
        case 'raiseArea':
        case 'lowerArea': {
          const list = bricksInRect();
          const dy = activeTool === 'raiseArea' ? 3 : -3;
          this.applyChange(
            list,
            list.map((o) => ({ ...cloneBlockData(o), y: Math.max(0, o.y + dy) })).sort((p, q) => p.y - q.y)
          );
          break;
        }
        case 'copyArea': {
          const list = bricksInRect();
          if (!list.length) {
            this.showToast('Nenhuma peça nessa área para copiar');
            sound.play('error');
            return;
          }
          const minX = Math.min(...list.map((o) => o.x));
          const minY = Math.min(...list.map((o) => o.y));
          const minZ = Math.min(...list.map((o) => o.z));
          this.clip = list.map((o) => ({
            ...cloneBlockData(o),
            x: o.x - minX,
            y: o.y - minY,
            z: o.z - minZ,
          }));
          this.tool = 'paste';
          this.rebuildGhost();
          this.showToast(`${this.clip.length} peças copiadas! Clique para colar`);
          sound.play('click');
          this.emitHud(true);
          break;
        }
      }
      return;
    }

    // Block-targeting tools
    if (!hitBrick) return;

    switch (activeTool) {
      case 'erase':
        this.applyChange([hitBrick], []);
        break;
      case 'paint':
        this.applyChange([hitBrick], [{ ...cloneBlockData(hitBrick), c: this.brush.c, t: this.brush.t }]);
        sound.play('paint');
        break;
      case 'eyedrop':
        this.brush = {
          s: hitBrick.s,
          c: hitBrick.c,
          t: hitBrick.t,
          yaw: hitBrick.yaw,
          tilt: hitBrick.tilt,
          e: hitBrick.e,
        };
        this.hotbar[this.slot] = hitBrick.s;
        this.tool = 'build';
        this.rebuildGhost();
        this.showToast(`Copiado: ${SHAPES[hitBrick.s]?.n}`);
        sound.play('click');
        this.emitHud(true);
        break;
      case 'move':
        this.brush = {
          s: hitBrick.s,
          c: hitBrick.c,
          t: hitBrick.t,
          yaw: hitBrick.yaw,
          tilt: hitBrick.tilt,
          e: hitBrick.e,
        };
        this.hotbar[this.slot] = hitBrick.s;
        this.applyChange([hitBrick], []);
        this.tool = 'build';
        this.rebuildGhost();
        this.emitHud(true);
        break;
      case 'rotatePiece': {
        const rotated: BlockData = { ...cloneBlockData(hitBrick), yaw: (hitBrick.yaw + 1) % 4 };
        this.removeBrickImmediate(hitBrick);
        const ok = isFree(rotated, this.cells, this.mapSize, this.mapDepth);
        this.putBrickImmediate(hitBrick);
        if (ok) {
          this.applyChange([hitBrick], [rotated]);
        } else {
          sound.play('error');
          this.showToast('Sem espaço para girar esta peça');
        }
        break;
      }
      case 'dupUp': {
        const [, h] = gridDims(hitBrick);
        this.applyChange([], [{ ...cloneBlockData(hitBrick), y: hitBrick.y + h }]);
        break;
      }
      case 'replaceSame': {
        const list = Array.from(this.bricks).filter((o) => o.s === hitBrick.s && o.c === hitBrick.c);
        this.applyChange(
          list,
          list.map((o) => ({ ...cloneBlockData(o), c: this.brush.c, t: this.brush.t }))
        );
        break;
      }
      case 'confetti': {
        const list = Array.from(this.bricks).filter(
          (o) => Math.hypot(o.x - hitBrick.x, o.z - hitBrick.z) < 5.5
        );
        this.applyChange(
          list,
          list.map((o) => ({ ...cloneBlockData(o), c: COLORS[Math.floor(Math.random() * COLORS.length)] }))
        );
        break;
      }
      case 'bucket': {
        const seen = new Set<PlacedBrick>([hitBrick]);
        const queue: PlacedBrick[] = [hitBrick];
        const dirs = [
          [1, 0, 0], [-1, 0, 0],
          [0, 1, 0], [0, -1, 0],
          [0, 0, 1], [0, 0, -1],
        ];
        let cursor = 0;
        while (cursor < queue.length && queue.length < 300) {
          const cur = queue[cursor++];
          for (const k of occupiedKeys(cur)) {
            const [x, y, z] = k.split(',').map(Number);
            for (const [dx, dy, dz] of dirs) {
              const nbBrick = this.cells.get(cellKey(x + dx, y + dy, z + dz));
              if (nbBrick && !seen.has(nbBrick) && nbBrick.c === hitBrick.c) {
                seen.add(nbBrick);
                queue.push(nbBrick);
              }
            }
          }
        }
        this.applyChange(
          queue,
          queue.map((o) => ({ ...cloneBlockData(o), c: this.brush.c, t: this.brush.t }))
        );
        break;
      }
    }
  }

  private collidesPlayer(p: THREE.Vector3): boolean {
    const r = 0.28;
    const minX = Math.floor(p.x - r + this.mapSize / 2);
    const maxX = Math.floor(p.x + r + this.mapSize / 2);
    const minZ = Math.floor(p.z - r + this.mapDepth / 2);
    const maxZ = Math.floor(p.z + r + this.mapDepth / 2);
    const minY = Math.floor(p.y / PLATE_HEIGHT + 0.05);
    const maxY = Math.floor((p.y + 2.35) / PLATE_HEIGHT);
    for (let x = minX; x <= maxX; x++) {
      for (let z = minZ; z <= maxZ; z++) {
        if (x < 0 || z < 0 || x >= this.mapSize || z >= this.mapDepth) return true;
        for (let y = minY; y <= maxY; y++) {
          if (this.cells.has(cellKey(x, y, z))) return true;
        }
      }
    }
    return false;
  }

  private emitHud(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHudMs < 110) return;
    this.lastHudMs = now;
    this.hudDirty = false;

    let hasAutosave = false;
    let hasManualSave = false;
    try {
      hasAutosave = Boolean(localStorage.getItem(STORAGE_AUTO_KEY));
      hasManualSave = Boolean(localStorage.getItem(STORAGE_SAVE_KEY));
    } catch {
      // ignore
    }

    const coords = this.currentHover
      ? {
          x: this.currentHover.placed.x,
          y: this.currentHover.placed.y,
          z: this.currentHover.placed.z,
        }
      : null;

    this.onHud({
      screen: this.screen,
      mapSize: this.mapSize,
      mapDepth: this.mapDepth,
      activeWorldId: this.activeWorldId,
      activeWorldName: this.activeWorldName,
      brickCount: this.bricks.size,
      tool: this.tool,
      activeFlora: this.activeFlora
        ? {
            kind: this.activeFlora.kind,
            category: this.activeFlora.category,
            yaw: this.activeFlora.yaw,
          }
        : null,
      brush: { ...this.brush },
      hotbar: [...this.hotbar],
      slot: this.slot,
      mirror: this.mirror,
      walkMode: this.walkMode,
      flyMode: this.flyMode,
      viewMode: this.settings.viewMode,
      inWater: this.inWater,
      headUnderwater: this.headUnderwater,
      airFraction: this.airFraction,
      isProcedural: this.worldMode === 'procedural',
      seaLevel: this.seaLevel,
      activeBiome: this.activeBiome,
      zoomLevel: this.zoomLevel,
      fps: this.currentFps,
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0,
      clipCount: this.clip.length,
      hasPendingFirst: Boolean(this.pendingFirst),
      hour: this.settings.hour,
      ambientLabel: sound.getAmbientLabel(),
      toast: this.toastMsg,
      coords,
      pointerLocked: this.pointerLocked,
      hasAutosave,
      hasManualSave,
    });
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      try {
        const gl = this.renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (this.disposed) return;
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              this.frameId = window.setTimeout(poll, 8);
            } else {
              if (sync) gl.deleteSync(sync);
              this.frameId = window.setTimeout(this.tick, 90);
            }
          };
          this.frameId = window.setTimeout(poll, 8);
          return;
        }
      } catch {
        // Fallback
      }
      this.frameId = window.setTimeout(this.tick, 120);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private startLoop(): void {
    this.lastFrameMs = performance.now();
    this.tick();
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameMs) / 1000;
    this.lastFrameMs = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (!this.contextLost) {
      this.update(dt);
      this.render();
    }

    if (this.hudDirty) this.emitHud(false);
    this.scheduleNextFrame();
  };

  private update(dt: number): void {
    // FPS counter & gentle auto-perf scaling
    this.fpsFrames++;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 0.75) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsFrames = 0;
      this.fpsAccum = 0;
      if (this.settings.autoPerf && !this.isSoftwareGl && !document.hidden) {
        const nextScale =
          this.currentFps < 36
            ? Math.max(0.6, this.dynScale - 0.12)
            : this.currentFps > 55
            ? Math.min(1.0, this.dynScale + 0.05)
            : this.dynScale;
        if (Math.abs(nextScale - this.dynScale) > 0.02) {
          this.dynScale = nextScale;
          this.renderer.setPixelRatio(Math.min(2, this.settings.pixelRatio * this.dynScale));
          this.resize();
        }
      }
      if (this.settings.showFps) this.hudDirty = true;
    }

    // Toast timeout
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastMsg = null;
        this.hudDirty = true;
      }
    }

    // Clouds, animated water, post-process grain time & day cycle
    this.skyUniforms.time.value += this.screen === 'playing' ? dt : 0;
    if (this.waterMat) {
      this.waterMat.uniforms.uTime.value += dt;
    }
    if (this.gradePass) {
      this.gradePass.uniforms.time.value += dt;
    }
    if (this.swingPhase > 0) {
      this.swingPhase = Math.max(0, this.swingPhase - dt * 5.2);
    }
    this.particles.update(dt);

    // Gentle wind sway for 3D botanical flora & flickering campfire flames
    if (this.settings.floraWind && this.swayTargets.length > 0) {
      this.floraTime += dt;
      const t = this.floraTime;
      for (let i = 0; i < this.swayTargets.length; i++) {
        const s = this.swayTargets[i];
        const wave = Math.sin(t * s.speed + s.phase);
        if (s.isFlame) {
          s.obj.scale.y = s.baseScaleY * (0.88 + Math.abs(wave) * 0.28);
          s.obj.rotation.z = s.baseRotZ + Math.cos(t * s.speed * 1.3 + s.phase) * s.amp;
        } else {
          s.obj.rotation.z = s.baseRotZ + wave * s.amp;
          s.obj.rotation.x = s.baseRotX + Math.sin(t * s.speed * 0.72 + s.phase + 1.1) * s.amp * 0.55;
        }
      }
    }

    if (this.screen === 'playing' && this.settings.dayCycle) {
      this.settings.hour = (this.settings.hour + dt * 0.25) % 24;
      this.ambientSyncAccum += dt;
      if (this.ambientSyncAccum > 0.2) {
        this.ambientSyncAccum = 0;
        this.updateLighting();
      }
    }

    this.updateWeather(dt);

    // Smooth optical zoom interpolation
    const targetFov = zoomToFov(this.settings.fov, this.zoomLevel);
    if (Math.abs(this.currentFov - targetFov) > 0.05) {
      this.currentFov =
        this.settings.smoothZoom && !this.isSoftwareGl
          ? THREE.MathUtils.damp(this.currentFov, targetFov, 11, dt)
          : targetFov;
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Camera movement
    if (this.screen === 'title') {
      // Static calm framing on title screen (no motion / loading distraction)
      this.avatar.root.visible = false;
      this.fpHand.group.visible = false;
      this.setOrbitCamera();
    } else if (this.walkMode) {
      const fwd = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
        (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
      const strafe = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
      const sneaking = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      const sprinting = this.keys.has('ControlLeft') && fwd > 0;
      const moveMult = this.flyMode
        ? this.settings.flyMult
        : sneaking
        ? 0.52
        : sprinting
        ? this.settings.sprintMult
        : 1.0;

      // Water detection
      const waterSurfaceY = this.waterMesh ? this.waterMesh.position.y : -999;
      const prevWater = this.wasInWater;
      this.inWater = this.waterMesh !== null && this.playerPos.y < waterSurfaceY - 0.15;
      this.headUnderwater = this.waterMesh !== null && this.playerPos.y + this.settings.eyeHeight < waterSurfaceY;
      this.wasInWater = this.inWater;

      // Splash burst on water enter/exit
      if (this.inWater !== prevWater && this.waterMesh) {
        this.particles.spawnBurst(this.playerPos.x, waterSurfaceY + 0.1, this.playerPos.z, 'splash', 14);
        sound.play('place');
        this.hudDirty = true;
      }

      // Underwater rising bubbles & optional breath meter
      if (this.headUnderwater && this.settings.waterBubbles) {
        this.bubbleAccum += dt;
        if (this.bubbleAccum > 0.28) {
          this.bubbleAccum = 0;
          this.particles.spawnBurst(this.playerPos.x, this.playerPos.y + 1.2, this.playerPos.z, 'bubble', 2);
        }
      }
      if (this.headUnderwater && this.settings.waterDrown) {
        this.airFraction = Math.max(0, this.airFraction - dt / Math.max(4, this.settings.waterAirSec));
        this.hudDirty = true;
      } else if (this.airFraction < 1) {
        this.airFraction = Math.min(1, this.airFraction + dt * 0.45);
        this.hudDirty = true;
      }

      const waterDrag = this.inWater ? 0.68 : 1.0;
      const speed = 5.6 * moveMult * waterDrag * this.settings.walkSpeed * dt;
      const dx = (Math.sin(this.playerYaw) * fwd + Math.cos(this.playerYaw) * strafe) * speed;
      const dz = (-Math.cos(this.playerYaw) * fwd + Math.sin(this.playerYaw) * strafe) * speed;

      // Helper for Bedrock-style edge-safe sneaking
      const hasGroundBelow = (px: number, pz: number): boolean => {
        if (this.playerPos.y <= 0.15) return true;
        const gx = Math.floor(px + this.mapSize / 2);
        const gz = Math.floor(pz + this.mapDepth / 2);
        const gy = Math.floor(this.playerPos.y / PLATE_HEIGHT - 0.12);
        if (gy < 0) return true;
        return this.cells.has(cellKey(gx, gy, gz));
      };

      const oldX = this.playerPos.x;
      this.playerPos.x += dx;
      if (this.collidesPlayer(this.playerPos)) {
        this.playerPos.y += PLATE_HEIGHT + 0.02;
        if (Math.abs(this.playerVy) > 0.2 || this.collidesPlayer(this.playerPos)) {
          this.playerPos.y -= PLATE_HEIGHT + 0.02;
          this.playerPos.x = oldX;
        }
      } else if (sneaking && this.settings.edgeSafe && !this.flyMode && !this.inWater && Math.abs(this.playerVy) < 0.05) {
        if (!hasGroundBelow(this.playerPos.x, this.playerPos.z)) this.playerPos.x = oldX;
      }

      const oldZ = this.playerPos.z;
      this.playerPos.z += dz;
      if (this.collidesPlayer(this.playerPos)) {
        this.playerPos.y += PLATE_HEIGHT + 0.02;
        if (Math.abs(this.playerVy) > 0.2 || this.collidesPlayer(this.playerPos)) {
          this.playerPos.y -= PLATE_HEIGHT + 0.02;
          this.playerPos.z = oldZ;
        }
      } else if (sneaking && this.settings.edgeSafe && !this.flyMode && !this.inWater && Math.abs(this.playerVy) < 0.05) {
        if (!hasGroundBelow(this.playerPos.x, this.playerPos.z)) this.playerPos.z = oldZ;
      }

      if (this.flyMode) {
        this.playerVy = (this.keys.has('Space') ? 7 : 0) - (this.keys.has('ControlLeft') ? 7 : 0);
      } else if (this.inWater) {
        const swimUp = this.keys.has('Space') ? 4.4 : sneaking ? -3.8 : -1.0;
        this.playerVy = THREE.MathUtils.damp(this.playerVy, swimUp, 4.5, dt);
      } else {
        this.playerVy -= 26 * dt;
      }

      const prevY = this.playerPos.y;
      this.playerPos.y += this.playerVy * dt;
      if (this.playerPos.y < 0) {
        this.playerPos.y = 0;
        this.playerVy = 0;
        this.doubleJumpReady = true;
      } else if (this.collidesPlayer(this.playerPos)) {
        this.playerPos.y =
          this.playerVy < 0 ? Math.ceil(this.playerPos.y / PLATE_HEIGHT - 0.02) * PLATE_HEIGHT : prevY;
        if (this.playerVy < 0) this.doubleJumpReady = true;
        this.playerVy = 0;
      }

      const movingSpeed = Math.hypot(fwd, strafe) * 5.6 * moveMult;
      const heldGeo = getShapeGeometry(this.brush.s, this.brush.e);
      const eyeY = this.playerPos.y + this.settings.eyeHeight * (sneaking && !this.inWater ? 0.82 : 1.0);

      // Avatar rig & 1st/3rd/2nd person camera positioning
      this.avatar.root.position.copy(this.playerPos);
      this.avatar.root.rotation.y = -this.playerYaw;
      this.avatar.update({
        dt,
        movingSpeed,
        sneaking,
        swimming: this.inWater,
        headPitch: this.playerPitch,
        swingPhase: this.swingPhase,
        bobIntensity: this.settings.bobIntensity,
        heldColor: this.brush.c,
        heldGeo,
      });

      if (this.settings.viewMode === 'first') {
        this.avatar.root.visible = false;
        this.fpHand.group.visible = true;
        this.fpHand.update({
          dt,
          movingSpeed,
          swingPhase: this.swingPhase,
          bobIntensity: this.settings.bobIntensity,
          heldColor: this.brush.c,
          heldGeo,
        });
        const bobY = movingSpeed > 0.2 && !this.flyMode && !this.inWater
          ? Math.sin(performance.now() * 0.011) * 0.04 * this.settings.bobIntensity
          : 0;
        this.camera.position.set(this.playerPos.x, eyeY + bobY, this.playerPos.z);
        this.camera.rotation.set(this.playerPitch, -this.playerYaw, 0, 'YXZ');
      } else {
        this.avatar.root.visible = true;
        this.fpHand.group.visible = false;
        const dist = 6.8;
        const dirSign = this.settings.viewMode === 'third' ? -1 : 1;
        const camX = this.playerPos.x + Math.sin(this.playerYaw) * dist * dirSign;
        const camZ = this.playerPos.z - Math.cos(this.playerYaw) * dist * dirSign;
        const camY = eyeY + 1.65 - Math.sin(this.playerPitch) * (dirSign === -1 ? 2.0 : -1.2);
        this.camera.position.set(camX, Math.max(0.5, camY), camZ);
        this.camera.lookAt(this.playerPos.x, eyeY - 0.1, this.playerPos.z);
      }
    } else {
      this.avatar.root.visible = false;
      this.fpHand.group.visible = false;
      if (this.settings.autoOrbit) {
        this.orbit.yaw += dt * 0.14;
      }
      const fwd = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
        (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
      const strafe = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
      if (fwd !== 0 || strafe !== 0) {
        const sp = Math.max(10, this.orbit.radius * 0.65) * this.settings.walkSpeed * dt;
        this.orbit.x += (Math.sin(this.orbit.yaw) * fwd + Math.cos(this.orbit.yaw) * strafe) * sp;
        this.orbit.z += (-Math.cos(this.orbit.yaw) * fwd - Math.sin(this.orbit.yaw) * strafe) * sp;
      }
      this.setOrbitCamera();
    }

    this.camera.updateMatrixWorld();
    this.skyMesh.position.copy(this.camera.position);

    // Ghost preview & hover outline update (throttled cleanly)
    if (this.screen === 'playing' && (++this.hoverTick % 2 === 0 || !this.currentHover)) {
      const prevCoords = this.currentHover?.placed;
      this.currentHover = this.raycastAim();
      if (
        this.settings.showCoords &&
        ((prevCoords?.x !== this.currentHover?.placed.x) ||
          (prevCoords?.y !== this.currentHover?.placed.y) ||
          (prevCoords?.z !== this.currentHover?.placed.z))
      ) {
        this.hudDirty = true;
      }
    }

    this.updatePreviewMeshes();
    this.fitShadowCamera(false);
  }

  private setOrbitCamera(): void {
    const cx = this.orbit.x - Math.sin(this.orbit.yaw) * Math.cos(this.orbit.elev) * this.orbit.radius;
    const cy = this.orbit.y + Math.sin(this.orbit.elev) * this.orbit.radius;
    const cz = this.orbit.z + Math.cos(this.orbit.yaw) * Math.cos(this.orbit.elev) * this.orbit.radius;
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(this.orbit.x, this.orbit.y, this.orbit.z);
  }

  private updatePreviewMeshes(): void {
    if (this.screen !== 'playing' || !this.currentHover) {
      this.ghostGroup.visible = false;
      this.floraGhostGroup.visible = false;
      this.hoverOutline.visible = false;
      return;
    }

    // Live 3D botanical/prop placement ghost preview
    if (this.tool === 'placeFlora' && this.activeFlora) {
      this.ghostGroup.visible = false;
      this.hoverOutline.visible = false;
      const anchor = this.getFloraAnchor(this.currentHover);
      this.floraGhostGroup.position.set(
        anchor.x - this.mapSize / 2,
        anchor.y * PLATE_HEIGHT,
        anchor.z - this.mapDepth / 2
      );
      this.floraGhostGroup.rotation.y = this.activeFlora.yaw * (Math.PI / 2);
      this.floraGhostGroup.visible = true;
      return;
    }
    this.floraGhostGroup.visible = false;

    const toolDef = TOOL_MAP[this.tool];
    const showBlockOutline = Boolean(toolDef?.needsBlock && this.currentHover.hitBlock);

    if (showBlockOutline && this.currentHover.hitBlock) {
      const hb = this.currentHover.hitBlock;
      this.ghostGroup.visible = false;
      this.hoverOutline.geometry = getShapeEdges(hb.s, hb.e);
      const [cx, cy, cz] = blockCenterWorld(hb, this.mapSize, this.mapDepth);
      this.hoverOutline.position.set(cx, cy, cz);
      this.hoverOutline.rotation.set((hb.tilt * Math.PI) / 2, (hb.yaw * Math.PI) / 2, 0, 'YXZ');
      this.hoverOutline.scale.setScalar(1.025);
      this.hoverOutlineMat.color.set(this.tool === 'erase' ? '#ef4444' : '#ffc629');
      this.hoverOutline.visible = true;
      return;
    }

    this.hoverOutline.visible = false;
    const hideGhost = ['eraseArea', 'paintArea', 'texArea', 'randPaint', 'raiseArea', 'lowerArea', 'copyArea'].includes(this.tool);
    if (hideGhost) {
      this.ghostGroup.visible = false;
      return;
    }

    // Apply live user ghost preview settings (transparency, edges, color mode)
    this.ghostFillMat.opacity = this.settings.ghostOpacity;
    this.ghostLineMat.opacity = this.settings.ghostOutlineOpacity;
    const pickFillColor = (valid: boolean) => {
      if (!valid) return '#ef4444';
      if (this.settings.ghostColorMode === 'validity') return '#22c55e';
      if (this.settings.ghostColorMode === 'white') return '#f8fafc';
      return this.brush.c;
    };
    const showEdges = this.settings.ghostShowEdges;

    this.ghostGroup.visible = true;
    if (this.tool === 'paste' && this.clip.length > 0) {
      const list = computePaste(
        this.clip,
        this.currentHover.placed,
        this.cells,
        this.mapSize,
        this.playerPos,
        this.walkMode,
        this.mapDepth
      );
      const ok = list.length > 0 && list.every((o) => isFree(o, this.cells, this.mapSize, this.mapDepth));
      this.ghostFillMat.color.set(pickFillColor(ok));
      this.ghostLineMat.color.set(ok ? '#22c55e' : '#ef4444');
      for (let i = 0; i < this.ghostGroup.children.length; i++) {
        const holder = this.ghostGroup.children[i];
        const b = list[i];
        if (!b) {
          holder.visible = false;
          continue;
        }
        holder.visible = true;
        if (holder.children[1]) holder.children[1].visible = showEdges;
        const [cx, cy, cz] = blockCenterWorld(b, this.mapSize, this.mapDepth);
        holder.position.set(cx, cy, cz);
      }
    } else if (this.ghostGroup.children[0]) {
      const holder = this.ghostGroup.children[0];
      holder.visible = true;
      if (holder.children[1]) holder.children[1].visible = showEdges;
      const nb = this.currentHover.placed;
      const [cx, cy, cz] = blockCenterWorld(nb, this.mapSize, this.mapDepth);
      holder.position.set(cx, cy, cz);
      holder.rotation.set((nb.tilt * Math.PI) / 2, (nb.yaw * Math.PI) / 2, 0, 'YXZ');
      this.ghostFillMat.color.set(pickFillColor(this.currentHover.valid));
      this.ghostLineMat.color.set(this.currentHover.valid ? '#22c55e' : '#ef4444');
    }
  }

  private render(): void {
    if (this.shadowsDirty && !this.isSoftwareGl && this.settings.shadows) {
      this.renderer.shadowMap.needsUpdate = true;
      this.shadowsDirty = false;
    }
    const useComposer =
      this.composer &&
      (this.settings.rtxEnabled ||
        this.settings.bloomEnabled ||
        this.settings.colorCorrectionEnabled);
    if (useComposer && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    if (this.autosaveTimer !== null) clearInterval(this.autosaveTimer);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('contextmenu', this.onContextMenu);
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('wheel', this.onWheel);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestored);

    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('resize', this.resize);
    this.resizeObserver?.disconnect();

    this.exitPointerLock();
    this.clearFloraGhost();
    this.clearFloraGroup();
    this.assetLib.dispose();
    this.avatar.dispose();
    this.fpHand.dispose();
    this.particles.dispose();
    if (this.waterMesh) {
      this.waterMesh.geometry.dispose();
      this.waterMesh = null;
    }
    this.waterMat?.dispose();
    sound.dispose();
    this.composer?.dispose();
    this.envTexture?.dispose();
    disposeAllGeometries();
    disposeAllTextureResources();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }

}
