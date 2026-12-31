export type ShapeKind =
  | 'box'
  | 'tile'
  | 'slope'
  | 'inv'
  | 'slopeCorner'
  | 'round'
  | 'cone'
  | 'pyr'
  | 'dome'
  | 'halfDome'
  | 'arch'
  | 'wedge'
  | 'stairs'
  | 'cornerStairs'
  | 'fence'
  | 'corner'
  | 'win'
  | 'door'
  | 'grille'
  | 'flower'
  | 'antenna'
  | 'wheel'
  | 'flag'
  | 'technic'
  | 'curve'
  | 'invCurve'
  | 'hex'
  | 'oct'
  | 'star'
  | 'heart'
  | 'gear'
  | 'chimney'
  | 'tree'
  | 'palm'
  | 'bush'
  | 'rock'
  | 'table'
  | 'chair'
  | 'bed'
  | 'lamp'
  | 'cross'
  | 'tee'
  | 'ushape'
  | 'frame'
  | 'beam'
  | 'ladder'
  | 'shelf'
  | 'sphere'
  | 'halfSphere'
  | 'gem'
  | 'ring'
  | 'post'
  | 'goblet'
  | 'steps2'
  | 'lshape'
  | 'zshape'
  | 'tube'
  | 'bench'
  | 'sofa'
  | 'shroom'
  | 'crown'
  | 'pillar'
  | 'fountain'
  | 'barrel'
  | 'crate'
  | 'books'
  | 'tv'
  | 'cactus'
  | 'sign'
  | 'bridge'
  | 'windmill'
  | 'balcony'
  | 'roofPeak'
  | 'awning'
  | 'pipeElbow'
  | 'capsule'
  | 'torusKnot'
  | 'vase'
  | 'statue';

export type ShapeCategory =
  | 'Blocos'
  | 'Placas'
  | 'Lisos'
  | 'Telhados'
  | 'Curvas'
  | 'Redondos'
  | 'Construção'
  | 'Portas e Janelas'
  | 'Especiais'
  | 'Técnicos'
  | 'Móveis'
  | 'Natureza'
  | 'Decoração'
  | 'Urbano';

export interface ShapeDef {
  id: string;
  n: string;
  w: number;
  d: number;
  h: number;
  k: ShapeKind;
  cat: ShapeCategory;
}

export type TextureGroup =
  | 'Clássicas'
  | 'Natureza'
  | 'Obra e Pedra'
  | 'Arquitetura'
  | 'Metais e Vidro'
  | 'Gemas e Energia'
  | 'Padrões'
  | 'Tech e Neon'
  | 'Tecidos e Arte';

export interface TextureDef {
  index: number;
  id: string;
  name: string;
  group: TextureGroup;
  metalness: number;
  roughness: number;
  transparent?: boolean;
  opacity?: number;
  emissive?: boolean;
  emissiveIntensity?: number;
  defaultColor?: string;
}

export type StudStyle = 0 | 1 | 2 | 3;

export interface BlockData {
  s: number; // shape index
  c: string; // hex color
  t: number; // texture index
  yaw: number; // 0..3 (90deg increments around Y)
  tilt: number; // 0..3 (90deg increments around X)
  x: number;
  y: number;
  z: number;
  e: StudStyle;
}

export interface BrushState {
  s: number;
  c: string;
  t: number;
  yaw: number;
  tilt: number;
  e: StudStyle;
}

export type ToolId =
  | 'build'
  | 'erase'
  | 'paint'
  | 'eyedrop'
  | 'move'
  | 'rotatePiece'
  | 'line'
  | 'area'
  | 'wall'
  | 'room'
  | 'castle'
  | 'frameRect'
  | 'column'
  | 'circle'
  | 'sphere'
  | 'dome'
  | 'pyramid'
  | 'stairsRun'
  | 'spiral'
  | 'chessFloor'
  | 'boxClosed'
  | 'eraseArea'
  | 'paintArea'
  | 'texArea'
  | 'randPaint'
  | 'bucket'
  | 'replaceSame'
  | 'raiseArea'
  | 'lowerArea'
  | 'scatter'
  | 'confetti'
  | 'dupUp'
  | 'copyArea'
  | 'paste';

export type ToolGroup = 'Peça' | 'Área' | 'Formas';

export interface ToolDef {
  id: ToolId;
  label: string;
  shortcut: string;
  group: ToolGroup;
  hint: string;
  twoPoint?: boolean;
  needsBlock?: boolean;
}

export interface CrosshairDef {
  id: string;
  name: string;
  paths: string[];
}

export type ShaderPreset = 'default' | 'realistic' | 'rtx' | 'vibrant' | 'pastel' | 'retro';
export type SkyPreset =
  | 'auto'
  | 'clear'
  | 'golden'
  | 'sunset'
  | 'aurora'
  | 'twilight'
  | 'overcast'
  | 'starry'
  | 'cyberpunk'
  | 'custom';
export type CloudStyle = 0 | 1 | 2 | 3; // 0 suave, 1 fofas, 2 dramáticas, 3 cirros
export type GhostColorMode = 'block' | 'validity' | 'white';
export type PlacementMode = 'face' | 'grid' | 'stack';
export type AmbientMode = 'auto' | 'morning' | 'afternoon' | 'night' | 'custom';

export interface GameSettings {
  theme: 'light' | 'dark' | 'system';
  quality: 0 | 1 | 2;
  pixelRatio: number;
  autoPerf: boolean;
  fov: number;
  // Crosshair
  crosshairStyle: number;
  crosshairColor: string;
  crosshairSize: number;
  crosshairThickness: number;
  crosshairOpacity: number;
  // Gameplay & Placement
  walkSpeed: number;
  jumpForce: number;
  eyeHeight: number;
  invertY: boolean;
  placementMode: PlacementMode;
  dragBuild: boolean;
  ghostOpacity: number;
  ghostOutlineOpacity: number;
  ghostColorMode: GhostColorMode;
  ghostShowEdges: boolean;
  // Audio & Ambient Nature
  soundEnabled: boolean;
  soundVolume: number;
  ambientEnabled: boolean;
  ambientMasterVolume: number;
  ambientMode: AmbientMode;
  ambientWindVolume: number;
  ambientBirdsVolume: number;
  ambientCicadasVolume: number;
  ambientCricketsVolume: number;
  // Shaders / RTX & Color Correction
  rtxEnabled: boolean;
  shaderPreset: ShaderPreset;
  bloomEnabled: boolean;
  bloomStrength: number;
  bloomThreshold: number;
  colorCorrectionEnabled: boolean;
  brightness: number;
  contrast: number;
  temperature: number; // -1 cool .. +1 warm
  vignette: number;
  reflectionStrength: number;
  aoStrength: number;
  specularGloss: number;
  sunRays: number;
  // Lighting & Shadows
  hour: number;
  dayCycle: boolean;
  shadows: boolean;
  shadowQuality: 0 | 1 | 2; // 1024, 2048, 4096
  shadowDistance: number;
  shadowSoftness: number;
  bumpStrength: number;
  envReflections: boolean;
  exposure: number;
  saturation: number;
  // Sky customization
  skyPreset: SkyPreset;
  skyTopColor: string;
  skyHorizonColor: string;
  skyGroundColor: string;
  sunSize: number;
  sunGlow: number;
  clouds: boolean;
  cloudCover: number;
  cloudSpeed: number;
  cloudStyle: CloudStyle;
  cloudTint: string;
  starDensity: number;
  moonSize: number;
  auroraEnabled: boolean;
  auroraIntensity: number;
  atmosphereHaze: number;
  // World
  fog: boolean;
  fogDensity: number;
  weather: 0 | 1 | 2; // 0 clear, 1 rain, 2 snow
  groundType: number;
  showGrid: boolean;
  // Camera
  mouseSensitivity: number;
  autoOrbit: boolean;
  smoothZoom: boolean;
  // UI
  uiScale: number;
  showHelp: boolean;
  showFps: boolean;
  showCoords: boolean;
}

export type ZoomLevel = 1 | 5 | 10 | 30;

export type AppScreen = 'title' | 'playing';

export type SettingsTab =
  | 'Geral'
  | 'Shaders'
  | 'Céu'
  | 'Luz'
  | 'Mira'
  | 'Colocação'
  | 'Sons'
  | 'Mundo'
  | 'Câmera'
  | 'Tela';

export type InventoryTab =
  | 'Favoritos'
  | 'Recentes'
  | ShapeCategory
  | 'Modelos'
  | 'Texturas'
  | 'Cores'
  | 'Encaixe';

export type WorldIconId =
  | 'home'
  | 'castle'
  | 'trees'
  | 'mountain'
  | 'building'
  | 'compass'
  | 'sun'
  | 'moon'
  | 'star'
  | 'sparkles'
  | 'heart'
  | 'flame';

export interface WorldMeta {
  id: string;
  name: string;
  icon: WorldIconId;
  accentColor: string;
  coverImage?: string; // compressed JPEG data URL
  mapSizeX: number;
  mapSizeZ: number;
  groundType: number;
  brickCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface HudSnapshot {
  screen: AppScreen;
  mapSize: number;
  mapDepth: number;
  activeWorldId: string | null;
  activeWorldName: string;
  brickCount: number;
  tool: ToolId;
  brush: BrushState;
  hotbar: number[];
  slot: number;
  mirror: boolean;
  walkMode: boolean;
  flyMode: boolean;
  zoomLevel: ZoomLevel;
  fps: number;
  canUndo: boolean;
  canRedo: boolean;
  clipCount: number;
  hasPendingFirst: boolean;
  hour: number;
  ambientLabel: string;
  toast: string | null;
  coords: { x: number; y: number; z: number } | null;
  pointerLocked: boolean;
  hasAutosave: boolean;
  hasManualSave: boolean;
}

export interface PlacementResult {
  hitBlock: BlockData | null;
  placed: BlockData;
  hitCell: [number, number, number];
  normal: [number, number, number];
  rawY: number;
  valid: boolean;
}

export interface LightingParams {
  sunDir: [number, number, number];
  lightDir: [number, number, number];
  skyTop: string;
  skyHorizon: string;
  skyGround: string;
  fogColor: string;
  sunColor: string;
  sunIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  envIntensity: number;
  exposure: number;
  nightAmount: number;
  dayAmount: number;
  duskAmount: number;
  label: string;
}

export interface SerializedWorld {
  version: number;
  mapSize: number;
  mapSizeX?: number;
  mapSizeZ?: number;
  name?: string;
  icon?: WorldIconId;
  accentColor?: string;
  groundType?: number;
  coverImage?: string;
  blocks: BlockData[];
}
