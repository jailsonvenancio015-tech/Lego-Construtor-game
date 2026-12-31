import type {
  AmbientMode,
  BlockData,
  CloudStyle,
  CrosshairDef,
  GameSettings,
  PlacementMode,
  ShaderPreset,
  ShapeCategory,
  ShapeDef,
  ShapeKind,
  SkyPreset,
  StudStyle,
  TextureDef,
  TextureGroup,
  ToolDef,
} from './types';

export const PLATE_HEIGHT = 0.4;
export const MAX_HEIGHT_PLATES = 150;
export const MAP_SIZES: Array<{ size: number; label: string }> = [
  { size: 16, label: 'Cantinho' },
  { size: 32, label: 'Vila' },
  { size: 64, label: 'Cidade' },
  { size: 96, label: 'Reino' },
  { size: 128, label: 'Mundo' },
];

export const STUD_STYLES: ReadonlyArray<{ id: StudStyle; label: string }> = [
  { id: 0, label: 'Pinos cheios' },
  { id: 1, label: 'Pinos vazados' },
  { id: 2, label: 'Sem pinos' },
  { id: 3, label: 'Pino central' },
];

export const COLORS: readonly string[] = [
  '#d62828', // Vermelho
  '#ef476f', // Framboesa
  '#f77f00', // Laranja
  '#fcbf49', // Âmbar
  '#ffc629', // Amarelo bloco
  '#9ef01a', // Lima
  '#80b918', // Verde claro
  '#2b9348', // Verde folha
  '#1b4332', // Verde pinho
  '#00b4d8', // Ciano
  '#0077b6', // Azul oceano
  '#1d4ed8', // Azul royal
  '#1e2952', // Azul marinho
  '#7b2cbf', // Roxo
  '#a855f7', // Violeta
  '#ff70a6', // Rosa
  '#ffffff', // Branco
  '#dee2e6', // Cinza claro
  '#9aa5b1', // Cinza médio
  '#495057', // Grafite
  '#1b1b1e', // Preto
  '#8d5524', // Marrom
  '#c68642', // Caramelo
  '#f1e3c6', // Bege areia
];

export const GROUND_TYPES: ReadonlyArray<{ label: string; color: string; roughness: number }> = [
  { label: 'Grama', color: '#4f9a54', roughness: 0.85 },
  { label: 'Areia', color: '#d8c284', roughness: 0.92 },
  { label: 'Neve', color: '#e6edf5', roughness: 0.78 },
  { label: 'Água', color: '#2b7db8', roughness: 0.25 },
  { label: 'Asfalto', color: '#4c535c', roughness: 0.88 },
  { label: 'Terracota', color: '#b56c4c', roughness: 0.86 },
];

// ===== SHAPES CATALOG (130+ unique names, guaranteed unique IDs) =====
const _shapes: ShapeDef[] = [];
const _shapeNames = new Set<string>();

function addShape(
  n: string,
  w: number,
  d: number,
  h: number,
  k: ShapeKind,
  cat: ShapeCategory
) {
  if (_shapeNames.has(n)) {
    throw new Error(`Duplicate shape name detected: ${n}`);
  }
  _shapeNames.add(n);
  const id = n
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  _shapes.push({ id, n, w, d, h, k, cat });
}

// Blocos padrão
(
  [
    [1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [1, 8], [1, 10],
    [2, 2], [2, 3], [2, 4], [2, 6], [2, 8], [2, 10],
    [3, 3], [3, 6],
    [4, 4], [4, 6], [4, 8],
  ] as const
).forEach(([w, d]) => addShape(`Bloco ${w}x${d}`, w, d, 3, 'box', 'Blocos'));

// Blocos altos & pilares quadrados
(
  [
    [1, 1, 6], [1, 1, 9], [1, 1, 12],
    [1, 2, 6], [1, 2, 9],
    [2, 2, 6], [2, 2, 9],
    [1, 1, 18], [1, 2, 18], [2, 2, 18],
  ] as const
).forEach(([w, d, h]) =>
  addShape(h >= 18 ? `Pilar ${w}x${d}` : `Bloco alto ${w}x${d} (${h})`, w, d, h, 'box', 'Blocos')
);

// Placas
(
  [
    [1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [1, 8],
    [2, 2], [2, 3], [2, 4], [2, 6], [2, 8],
    [4, 4], [4, 6], [4, 8],
    [6, 6], [6, 8],
    [8, 8], [8, 12], [8, 16],
  ] as const
).forEach(([w, d]) => addShape(`Placa ${w}x${d}`, w, d, 1, 'box', 'Placas'));

// Lisos (Tiles sem pinos)
(
  [
    [1, 1], [1, 2], [1, 3], [1, 4], [1, 6],
    [2, 2], [2, 4], [2, 6],
    [4, 4], [4, 6],
  ] as const
).forEach(([w, d]) => addShape(`Liso ${w}x${d}`, w, d, 1, 'tile', 'Lisos'));

// Telhados & rampas
addShape('Telhado 1x1', 1, 1, 3, 'slope', 'Telhados');
addShape('Telhado 1x2', 1, 2, 3, 'slope', 'Telhados');
addShape('Telhado 2x2', 2, 2, 3, 'slope', 'Telhados');
addShape('Telhado 2x3', 2, 3, 3, 'slope', 'Telhados');
addShape('Telhado 4x2', 4, 2, 3, 'slope', 'Telhados');
addShape('Telhado 6x2', 6, 2, 3, 'slope', 'Telhados');
addShape('Telhado alto 2x2', 2, 2, 6, 'slope', 'Telhados');
addShape('Telhado alto 2x3', 2, 3, 6, 'slope', 'Telhados');
addShape('Rampa 2x4', 2, 4, 3, 'slope', 'Telhados');
addShape('Rampa longa 2x6', 2, 6, 6, 'slope', 'Telhados');
addShape('Telhado invertido 2x2', 2, 2, 3, 'inv', 'Telhados');
addShape('Telhado invertido 1x2', 1, 2, 3, 'inv', 'Telhados');
addShape('Telhado canto 2x2', 2, 2, 3, 'slopeCorner', 'Telhados');
addShape('Cumeeira 4x2', 4, 2, 3, 'roofPeak', 'Telhados');
addShape('Toldo 4x2', 4, 2, 3, 'awning', 'Telhados');
addShape('Pirâmide 2x2', 2, 2, 3, 'pyr', 'Telhados');
addShape('Pirâmide 4x4', 4, 4, 6, 'pyr', 'Telhados');
addShape('Pirâmide 6x6', 6, 6, 9, 'pyr', 'Telhados');
addShape('Cunha 2x2', 2, 2, 3, 'wedge', 'Telhados');
addShape('Cunha 3x3', 3, 3, 3, 'wedge', 'Telhados');

// Curvas
addShape('Curva 1x2', 1, 2, 3, 'curve', 'Curvas');
addShape('Curva 1x3', 1, 3, 3, 'curve', 'Curvas');
addShape('Curva 1x5', 1, 5, 3, 'curve', 'Curvas');
addShape('Curva 2x2', 2, 2, 6, 'curve', 'Curvas');
addShape('Curva 2x3', 2, 3, 6, 'curve', 'Curvas');
addShape('Curva 2x5', 2, 5, 6, 'curve', 'Curvas');
addShape('Curva invertida 2x3', 2, 3, 3, 'invCurve', 'Curvas');
addShape('Cotovelo 2x2', 2, 2, 6, 'pipeElbow', 'Curvas');

// Redondos & Esferas
addShape('Cilindro 1x1', 1, 1, 3, 'round', 'Redondos');
addShape('Cilindro 2x2', 2, 2, 3, 'round', 'Redondos');
addShape('Cilindro 4x4', 4, 4, 3, 'round', 'Redondos');
addShape('Tubo alto 2x2', 2, 2, 6, 'round', 'Redondos');
addShape('Torre redonda 2x2', 2, 2, 15, 'round', 'Redondos');
addShape('Coluna fina', 1, 1, 15, 'round', 'Redondos');
addShape('Disco 2x2', 2, 2, 1, 'round', 'Redondos');
addShape('Disco 4x4', 4, 4, 1, 'round', 'Redondos');
addShape('Cone 1x1', 1, 1, 3, 'cone', 'Redondos');
addShape('Cone 2x2', 2, 2, 6, 'cone', 'Redondos');
addShape('Cone 3x3', 3, 3, 9, 'cone', 'Redondos');
addShape('Cone alto 2x2', 2, 2, 12, 'cone', 'Redondos');
addShape('Cúpula 2x2', 2, 2, 3, 'dome', 'Redondos');
addShape('Cúpula 4x4', 4, 4, 6, 'dome', 'Redondos');
addShape('Cúpula 6x6', 6, 6, 9, 'dome', 'Redondos');
addShape('Meia cúpula 2x2', 2, 2, 3, 'halfDome', 'Redondos');
addShape('Esfera 1x1', 1, 1, 3, 'sphere', 'Redondos');
addShape('Esfera 2x2', 2, 2, 5, 'sphere', 'Redondos');
addShape('Esfera 4x4', 4, 4, 10, 'sphere', 'Redondos');
addShape('Esfera 6x6', 6, 6, 15, 'sphere', 'Redondos');
addShape('Meia esfera 2x2', 2, 2, 3, 'halfSphere', 'Redondos');
addShape('Cápsula 1x1', 1, 1, 6, 'capsule', 'Redondos');
addShape('Hexágono 2x2', 2, 2, 3, 'hex', 'Redondos');
addShape('Octógono 2x2', 2, 2, 3, 'oct', 'Redondos');
addShape('Anel 3x3', 3, 3, 1, 'ring', 'Redondos');
addShape('Tubo oco 2x2', 2, 2, 3, 'tube', 'Redondos');
addShape('Tubo oco 4x4', 4, 4, 6, 'tube', 'Redondos');

// Construção
addShape('Arco 1x4', 4, 1, 3, 'arch', 'Construção');
addShape('Arco alto', 4, 1, 6, 'arch', 'Construção');
addShape('Arco gigante', 8, 1, 9, 'arch', 'Construção');
addShape('Escada 2x3', 2, 3, 9, 'stairs', 'Construção');
addShape('Escada larga 4x4', 4, 4, 12, 'stairs', 'Construção');
addShape('Escada de canto', 3, 3, 9, 'cornerStairs', 'Construção');
addShape('Escada de mão', 2, 1, 15, 'ladder', 'Construção');
addShape('Painel 1x4', 4, 1, 9, 'box', 'Construção');
addShape('Painel 6x1', 6, 1, 9, 'box', 'Construção');
addShape('Cerca 1x4', 4, 1, 6, 'fence', 'Construção');
addShape('Canto L', 2, 2, 3, 'corner', 'Construção');
addShape('Chaminé 2x2', 2, 2, 6, 'chimney', 'Construção');
addShape('Coluna clássica', 2, 2, 15, 'pillar', 'Construção');
addShape('Coluna baixa', 1, 1, 9, 'pillar', 'Construção');
addShape('Pódio 4x4', 4, 4, 6, 'steps2', 'Construção');
addShape('Moldura 2x2', 2, 1, 6, 'frame', 'Construção');
addShape('Moldura 4x1', 4, 1, 9, 'frame', 'Construção');
addShape('Viga I 4x1', 4, 1, 3, 'beam', 'Construção');
addShape('Sacada 4x2', 4, 2, 6, 'balcony', 'Construção');
addShape('Passarela 6x2', 6, 2, 3, 'bridge', 'Construção');

// Portas e Janelas
addShape('Janela 4x1', 4, 1, 9, 'win', 'Portas e Janelas');
addShape('Janela baixa 2x1', 2, 1, 6, 'win', 'Portas e Janelas');
addShape('Porta 4x1', 4, 1, 15, 'door', 'Portas e Janelas');
addShape('Porta dupla 6x1', 6, 1, 15, 'door', 'Portas e Janelas');
addShape('Grade 1x2', 2, 1, 1, 'grille', 'Portas e Janelas');

// Especiais geométricos
addShape('Cruz 3x3', 3, 3, 3, 'cross', 'Especiais');
addShape('Peça T 3x2', 3, 2, 3, 'tee', 'Especiais');
addShape('Peça U 3x2', 3, 2, 3, 'ushape', 'Especiais');
addShape('Peça L 2x2', 2, 2, 3, 'lshape', 'Especiais');
addShape('Peça L grande', 4, 4, 3, 'lshape', 'Especiais');
addShape('Peça Z 3x2', 3, 2, 3, 'zshape', 'Especiais');
addShape('Nó toro 2x2', 2, 2, 5, 'torusKnot', 'Especiais');

// Técnicos
addShape('Técnico 1x2', 2, 1, 3, 'technic', 'Técnicos');
addShape('Técnico 1x4', 4, 1, 3, 'technic', 'Técnicos');
addShape('Técnico 1x6', 6, 1, 3, 'technic', 'Técnicos');
addShape('Técnico 1x8', 8, 1, 3, 'technic', 'Técnicos');
addShape('Engrenagem 2x2', 2, 2, 1, 'gear', 'Técnicos');
addShape('Roda', 2, 1, 5, 'wheel', 'Técnicos');
addShape('Antena', 1, 1, 12, 'antenna', 'Técnicos');

// Móveis
addShape('Mesa 4x2', 4, 2, 6, 'table', 'Móveis');
addShape('Cadeira 2x2', 2, 2, 9, 'chair', 'Móveis');
addShape('Cama 2x4', 2, 4, 4, 'bed', 'Móveis');
addShape('Banco 3x1', 3, 1, 6, 'bench', 'Móveis');
addShape('Sofá 4x2', 4, 2, 6, 'sofa', 'Móveis');
addShape('Estante 3x1', 3, 1, 12, 'shelf', 'Móveis');
addShape('Livros 2x1', 2, 1, 3, 'books', 'Móveis');
addShape('TV 3x1', 3, 1, 6, 'tv', 'Móveis');

// Natureza
addShape('Pinheiro', 2, 2, 12, 'tree', 'Natureza');
addShape('Palmeira', 2, 2, 15, 'palm', 'Natureza');
addShape('Arbusto', 2, 2, 3, 'bush', 'Natureza');
addShape('Pedra bruta', 2, 2, 3, 'rock', 'Natureza');
addShape('Flor', 1, 1, 3, 'flower', 'Natureza');
addShape('Cogumelo', 2, 2, 6, 'shroom', 'Natureza');
addShape('Cacto', 1, 1, 9, 'cactus', 'Natureza');

// Decoração
addShape('Estrela', 2, 2, 1, 'star', 'Decoração');
addShape('Coração', 2, 2, 1, 'heart', 'Decoração');
addShape('Bandeira', 2, 1, 12, 'flag', 'Decoração');
addShape('Cristal 1x1', 1, 1, 6, 'gem', 'Decoração');
addShape('Cristal grande', 2, 2, 9, 'gem', 'Decoração');
addShape('Taça', 2, 2, 6, 'goblet', 'Decoração');
addShape('Vaso 1x1', 1, 1, 6, 'vase', 'Decoração');
addShape('Coroa', 2, 2, 4, 'crown', 'Decoração');
addShape('Estátua 2x2', 2, 2, 12, 'statue', 'Decoração');

// Urbano
addShape('Poste de luz', 1, 1, 18, 'lamp', 'Urbano');
addShape('Poste simples', 1, 1, 15, 'post', 'Urbano');
addShape('Fonte 4x4', 4, 4, 9, 'fountain', 'Urbano');
addShape('Barril 2x2', 2, 2, 6, 'barrel', 'Urbano');
addShape('Caixote 2x2', 2, 2, 5, 'crate', 'Urbano');
addShape('Placa de rua', 2, 1, 9, 'sign', 'Urbano');
addShape('Moinho 2x2', 2, 2, 12, 'windmill', 'Urbano');

export const SHAPES: readonly ShapeDef[] = _shapes;

export const SHAPE_CATEGORIES: ShapeCategory[] = [
  'Blocos',
  'Placas',
  'Lisos',
  'Telhados',
  'Curvas',
  'Redondos',
  'Construção',
  'Portas e Janelas',
  'Especiais',
  'Técnicos',
  'Móveis',
  'Natureza',
  'Decoração',
  'Urbano',
];

export function findShapeIndex(name: string): number {
  const idx = SHAPES.findIndex((s) => s.n === name);
  if (idx === -1) {
    throw new Error(`Shape not found in catalog: ${name}`);
  }
  return idx;
}

// ===== TEXTURES CATALOG (96 unique names, calibrated PBR parameters) =====
const _textures: TextureDef[] = [];
const _texNames = new Set<string>();

function addTex(
  name: string,
  group: TextureGroup,
  opts: Partial<Omit<TextureDef, 'index' | 'id' | 'name' | 'group'>> = {}
) {
  if (_texNames.has(name)) {
    throw new Error(`Duplicate texture name detected: ${name}`);
  }
  _texNames.add(name);
  const id = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  _textures.push({
    index: _textures.length,
    id,
    name,
    group,
    metalness: opts.metalness ?? 0.04,
    roughness: opts.roughness ?? 0.52,
    transparent: opts.transparent,
    opacity: opts.opacity,
    emissive: opts.emissive,
    emissiveIntensity: opts.emissiveIntensity,
    defaultColor: opts.defaultColor,
  });
}

// Clássicas (0..9)
addTex('Liso', 'Clássicas', { roughness: 0.42 });
addTex('Fosco', 'Clássicas', { roughness: 0.85 });
addTex('Verniz', 'Clássicas', { roughness: 0.16, metalness: 0.05 });
addTex('Xadrez', 'Clássicas', { roughness: 0.48 });
addTex('Listras', 'Clássicas', { roughness: 0.5 });
addTex('Bolinhas', 'Clássicas', { roughness: 0.45 });
addTex('Diagonal', 'Clássicas', { roughness: 0.5 });
addTex('Zigue-zague', 'Clássicas', { roughness: 0.5 });
addTex('Losangos', 'Clássicas', { roughness: 0.46 });
addTex('Argyle', 'Clássicas', { roughness: 0.62 });

// Natureza
addTex('Madeira', 'Natureza', { roughness: 0.72 });
addTex('Tábuas', 'Natureza', { roughness: 0.74 });
addTex('Tronco', 'Natureza', { roughness: 0.84 });
addTex('Parquet', 'Natureza', { roughness: 0.42 });
addTex('Bambu', 'Natureza', { roughness: 0.58 });
addTex('Palha', 'Natureza', { roughness: 0.88 });
addTex('Cortiça', 'Natureza', { roughness: 0.9 });
addTex('Grama', 'Natureza', { roughness: 0.86 });
addTex('Folhas', 'Natureza', { roughness: 0.78 });
addTex('Terra', 'Natureza', { roughness: 0.92 });
addTex('Areia', 'Natureza', { roughness: 0.9 });
addTex('Neve', 'Natureza', { roughness: 0.76 });
addTex('Cascalho', 'Natureza', { roughness: 0.88 });
addTex('Seixos', 'Natureza', { roughness: 0.72 });
addTex('Musgo', 'Natureza', { roughness: 0.88 });
addTex('Nuvem', 'Natureza', { roughness: 0.9 });

// Obra e Pedra
addTex('Tijolo', 'Obra e Pedra', { roughness: 0.82 });
addTex('Tijolo antigo', 'Obra e Pedra', { roughness: 0.88 });
addTex('Pedra', 'Obra e Pedra', { roughness: 0.84 });
addTex('Pedra talhada', 'Obra e Pedra', { roughness: 0.76 });
addTex('Concreto', 'Obra e Pedra', { roughness: 0.86 });
addTex('Adobe', 'Obra e Pedra', { roughness: 0.88 });
addTex('Basalto', 'Obra e Pedra', { roughness: 0.78 });
addTex('Granito', 'Obra e Pedra', { roughness: 0.65 });
addTex('Mármore', 'Obra e Pedra', { roughness: 0.25, metalness: 0.06 });
addTex('Quartzo', 'Obra e Pedra', { roughness: 0.22, metalness: 0.08 });
addTex('Paralelepípedo', 'Obra e Pedra', { roughness: 0.8 });
addTex('Português', 'Obra e Pedra', { roughness: 0.72 });
addTex('Telha', 'Obra e Pedra', { roughness: 0.74 });
addTex('Azulejo', 'Obra e Pedra', { roughness: 0.2 });
addTex('Mosaico', 'Obra e Pedra', { roughness: 0.3 });
addTex('Asfalto', 'Obra e Pedra', { roughness: 0.9 });

// Metais e Vidro
addTex('Metal', 'Metais e Vidro', { metalness: 0.78, roughness: 0.28 });
addTex('Aço escovado', 'Metais e Vidro', { metalness: 0.84, roughness: 0.32 });
addTex('Ouro', 'Metais e Vidro', { metalness: 0.88, roughness: 0.22, defaultColor: '#ffc629' });
addTex('Cobre', 'Metais e Vidro', { metalness: 0.82, roughness: 0.28, defaultColor: '#d97a4a' });
addTex('Bronze', 'Metais e Vidro', { metalness: 0.78, roughness: 0.34, defaultColor: '#a87542' });
addTex('Ferrugem', 'Metais e Vidro', { metalness: 0.35, roughness: 0.85, defaultColor: '#8d5524' });
addTex('Rebites', 'Metais e Vidro', { metalness: 0.72, roughness: 0.36 });
addTex('Chapa xadrez', 'Metais e Vidro', { metalness: 0.8, roughness: 0.34 });
addTex('Hexaplaca', 'Metais e Vidro', { metalness: 0.7, roughness: 0.3 });
addTex('Vidro', 'Metais e Vidro', { transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1 });
addTex('Vidro fumê', 'Metais e Vidro', { transparent: true, opacity: 0.56, roughness: 0.12, metalness: 0.15 });
addTex('Vitral', 'Metais e Vidro', { transparent: true, opacity: 0.78, roughness: 0.18, metalness: 0.05 });
addTex('Gelo', 'Metais e Vidro', { transparent: true, opacity: 0.62, roughness: 0.14, metalness: 0.08 });
addTex('Geleira', 'Metais e Vidro', { roughness: 0.24, metalness: 0.05 });
addTex('Cristal', 'Metais e Vidro', { transparent: true, opacity: 0.6, roughness: 0.08, metalness: 0.2 });

// Padrões
addTex('Colmeia', 'Padrões', { roughness: 0.48 });
addTex('Triângulos', 'Padrões', { roughness: 0.5 });
addTex('Escamas', 'Padrões', { roughness: 0.4 });
addTex('Dragão', 'Padrões', { roughness: 0.44 });
addTex('Cobra', 'Padrões', { roughness: 0.48 });
addTex('Ondas', 'Padrões', { roughness: 0.44 });
addTex('Espiral', 'Padrões', { roughness: 0.46 });
addTex('Anéis', 'Padrões', { roughness: 0.48 });
addTex('Degraus', 'Padrões', { roughness: 0.55 });
addTex('Grade', 'Padrões', { roughness: 0.48, metalness: 0.2 });
addTex('Persiana', 'Padrões', { roughness: 0.54 });
addTex('Corações', 'Padrões', { roughness: 0.48 });
addTex('Estrelas', 'Padrões', { roughness: 0.44 });
addTex('Camuflagem', 'Padrões', { roughness: 0.78 });
addTex('Teia', 'Padrões', { roughness: 0.68 });
addTex('Bolhas', 'Padrões', { roughness: 0.26 });
addTex('Chevron', 'Padrões', { roughness: 0.5 });
addTex('Labirinto', 'Padrões', { roughness: 0.58 });

// Tech e Neon
addTex('Carbono', 'Tech e Neon', { metalness: 0.45, roughness: 0.34 });
addTex('Carbono fino', 'Tech e Neon', { metalness: 0.55, roughness: 0.28 });
addTex('Circuito', 'Tech e Neon', { metalness: 0.4, roughness: 0.42 });
addTex('Chip', 'Tech e Neon', { metalness: 0.5, roughness: 0.35 });
addTex('Pixel', 'Tech e Neon', { roughness: 0.52 });
addTex('Painel solar', 'Tech e Neon', { metalness: 0.55, roughness: 0.16, defaultColor: '#1d3557' });
addTex('Neon', 'Tech e Neon', { emissive: true, emissiveIntensity: 0.65, roughness: 0.2 });
addTex('Led matriz', 'Tech e Neon', { emissive: true, emissiveIntensity: 0.55, roughness: 0.25 });
addTex('Lava', 'Tech e Neon', { emissive: true, emissiveIntensity: 0.62, roughness: 0.7, defaultColor: '#f77f00' });
addTex('Magma', 'Tech e Neon', { emissive: true, emissiveIntensity: 0.48, roughness: 0.78, defaultColor: '#d62828' });
addTex('Lanterna', 'Tech e Neon', { emissive: true, emissiveIntensity: 0.7, roughness: 0.22, defaultColor: '#ffe082' });
addTex('Galáxia', 'Tech e Neon', { roughness: 0.38, metalness: 0.18 });
addTex('Estrelado', 'Tech e Neon', { roughness: 0.42, metalness: 0.12 });

// Tecidos e Arte
addTex('Tecido', 'Tecidos e Arte', { roughness: 0.88 });
addTex('Jeans', 'Tecidos e Arte', { roughness: 0.9 });
addTex('Couro', 'Tecidos e Arte', { roughness: 0.64 });
addTex('Cesta', 'Tecidos e Arte', { roughness: 0.82 });
addTex('Tela', 'Tecidos e Arte', { roughness: 0.86 });
addTex('Papelão', 'Tecidos e Arte', { roughness: 0.92 });
addTex('Tartan', 'Tecidos e Arte', { roughness: 0.84 });
addTex('Terrazzo', 'Tecidos e Arte', { roughness: 0.45 });
addTex('Veludo', 'Tecidos e Arte', { roughness: 0.94 });
addTex('Seda', 'Tecidos e Arte', { roughness: 0.28, metalness: 0.08 });
addTex('Linho', 'Tecidos e Arte', { roughness: 0.88 });
addTex('Camurça', 'Tecidos e Arte', { roughness: 0.92 });
addTex('Tapete', 'Tecidos e Arte', { roughness: 0.96 });
addTex('Tweed', 'Tecidos e Arte', { roughness: 0.86 });
addTex('Sisal', 'Tecidos e Arte', { roughness: 0.9 });
addTex('Rattan', 'Tecidos e Arte', { roughness: 0.78 });

// Arquitetura
addTex('Tijolo branco', 'Arquitetura', { roughness: 0.78, defaultColor: '#edf1f5' });
addTex('Madeira escura', 'Arquitetura', { roughness: 0.68, defaultColor: '#5c3a21' });
addTex('Madeira clara', 'Arquitetura', { roughness: 0.7, defaultColor: '#d9b382' });
addTex('Cedro', 'Arquitetura', { roughness: 0.74, defaultColor: '#b56e3f' });
addTex('Carvalho', 'Arquitetura', { roughness: 0.72, defaultColor: '#a67b4b' });
addTex('Mogno', 'Arquitetura', { roughness: 0.52, defaultColor: '#6d2c22' });
addTex('Mármore preto', 'Arquitetura', { roughness: 0.2, metalness: 0.08, defaultColor: '#252932' });
addTex('Mármore verde', 'Arquitetura', { roughness: 0.22, metalness: 0.06, defaultColor: '#2d5a47' });
addTex('Mármore rosa', 'Arquitetura', { roughness: 0.24, metalness: 0.05, defaultColor: '#e2b8be' });
addTex('Ardósia', 'Arquitetura', { roughness: 0.76, defaultColor: '#48525e' });
addTex('Terracota', 'Arquitetura', { roughness: 0.84, defaultColor: '#c46f4a' });
addTex('Gesso', 'Arquitetura', { roughness: 0.88, defaultColor: '#f2f1ed' });
addTex('Reboco', 'Arquitetura', { roughness: 0.9, defaultColor: '#e5ddd0' });
addTex('Calçada', 'Arquitetura', { roughness: 0.86, defaultColor: '#a8b0b8' });
addTex('Piso madeira', 'Arquitetura', { roughness: 0.44, defaultColor: '#b47d4c' });
addTex('Piso pedra', 'Arquitetura', { roughness: 0.74, defaultColor: '#8d9399' });

// Extras em Metais e Vidro
addTex('Espelho', 'Metais e Vidro', { metalness: 0.98, roughness: 0.04, defaultColor: '#dce6f2' });
addTex('Cromo', 'Metais e Vidro', { metalness: 0.96, roughness: 0.08, defaultColor: '#cfd8e3' });
addTex('Titânio', 'Metais e Vidro', { metalness: 0.86, roughness: 0.26, defaultColor: '#8c96a4' });
addTex('Prata', 'Metais e Vidro', { metalness: 0.92, roughness: 0.16, defaultColor: '#e2e8f0' });
addTex('Latão', 'Metais e Vidro', { metalness: 0.84, roughness: 0.28, defaultColor: '#d4af37' });
addTex('Ouro rosa', 'Metais e Vidro', { metalness: 0.86, roughness: 0.24, defaultColor: '#e2a392' });
addTex('Aço inox', 'Metais e Vidro', { metalness: 0.9, roughness: 0.2, defaultColor: '#cbd5e1' });
addTex('Ferro fundido', 'Metais e Vidro', { metalness: 0.65, roughness: 0.68, defaultColor: '#3a3f47' });
addTex('Vidro azul', 'Metais e Vidro', { transparent: true, opacity: 0.46, roughness: 0.07, metalness: 0.12, defaultColor: '#38bdf8' });
addTex('Vidro verde', 'Metais e Vidro', { transparent: true, opacity: 0.46, roughness: 0.07, metalness: 0.12, defaultColor: '#34d399' });
addTex('Vidro âmbar', 'Metais e Vidro', { transparent: true, opacity: 0.48, roughness: 0.08, metalness: 0.1, defaultColor: '#fbbf24' });
addTex('Vidro fosco', 'Metais e Vidro', { transparent: true, opacity: 0.72, roughness: 0.48, metalness: 0.04, defaultColor: '#e2e8f0' });

// Gemas e Energia
addTex('Ônix', 'Gemas e Energia', { roughness: 0.18, metalness: 0.12, defaultColor: '#17191e' });
addTex('Obsidiana', 'Gemas e Energia', { roughness: 0.12, metalness: 0.22, defaultColor: '#1e1633' });
addTex('Pérola', 'Gemas e Energia', { roughness: 0.18, metalness: 0.15, defaultColor: '#f5efe9' });
addTex('Esmeralda', 'Gemas e Energia', { transparent: true, opacity: 0.78, roughness: 0.1, metalness: 0.2, defaultColor: '#10b981' });
addTex('Rubi', 'Gemas e Energia', { transparent: true, opacity: 0.78, roughness: 0.1, metalness: 0.2, defaultColor: '#e11d48' });
addTex('Safira', 'Gemas e Energia', { transparent: true, opacity: 0.78, roughness: 0.1, metalness: 0.22, defaultColor: '#2563eb' });
addTex('Ametista', 'Gemas e Energia', { transparent: true, opacity: 0.78, roughness: 0.12, metalness: 0.18, defaultColor: '#9333ea' });
addTex('Opala', 'Gemas e Energia', { roughness: 0.14, metalness: 0.22, defaultColor: '#d9f2f7' });
addTex('Turquesa', 'Gemas e Energia', { roughness: 0.26, metalness: 0.08, defaultColor: '#14b8a6' });
addTex('Água clara', 'Gemas e Energia', { transparent: true, opacity: 0.52, roughness: 0.06, metalness: 0.15, defaultColor: '#0ea5e9' });
addTex('Lava azul', 'Gemas e Energia', { emissive: true, emissiveIntensity: 0.7, roughness: 0.6, defaultColor: '#38bdf8' });
addTex('Plasma', 'Gemas e Energia', { emissive: true, emissiveIntensity: 0.75, roughness: 0.2, defaultColor: '#c084fc' });
addTex('Energia', 'Gemas e Energia', { emissive: true, emissiveIntensity: 0.72, roughness: 0.16, defaultColor: '#22d3ee' });
addTex('Holográfico', 'Gemas e Energia', { emissive: true, emissiveIntensity: 0.35, roughness: 0.12, metalness: 0.55, defaultColor: '#a78bfa' });
addTex('Vaporwave', 'Gemas e Energia', { emissive: true, emissiveIntensity: 0.38, roughness: 0.3, defaultColor: '#f472b6' });
addTex('Glitch', 'Gemas e Energia', { emissive: true, emissiveIntensity: 0.42, roughness: 0.35, defaultColor: '#2dd4bf' });

// Extras em Padrões
addTex('Art Déco', 'Padrões', { roughness: 0.34, metalness: 0.22 });
addTex('Grego', 'Padrões', { roughness: 0.52 });
addTex('Damasco', 'Padrões', { roughness: 0.62 });
addTex('Paisley', 'Padrões', { roughness: 0.68 });
addTex('Palhinha', 'Padrões', { roughness: 0.82 });
addTex('Papel parede', 'Padrões', { roughness: 0.85 });
addTex('Giz', 'Padrões', { roughness: 0.94 });
addTex('Cyber', 'Tech e Neon', { emissive: true, emissiveIntensity: 0.42, metalness: 0.45, roughness: 0.28, defaultColor: '#06b6d4' });
addTex('Matriz', 'Tech e Neon', { emissive: true, emissiveIntensity: 0.48, roughness: 0.3, defaultColor: '#22c55e' });
addTex('Acrílico', 'Clássicas', { transparent: true, opacity: 0.82, roughness: 0.1, metalness: 0.06 });
addTex('Cimento queimado', 'Obra e Pedra', { roughness: 0.52, metalness: 0.06, defaultColor: '#9ca3af' });
addTex('Espuma', 'Natureza', { roughness: 0.9, defaultColor: '#e0f2fe' });

export const TEXTURES: readonly TextureDef[] = _textures;

export const TEXTURE_GROUPS: TextureGroup[] = [
  'Clássicas',
  'Natureza',
  'Obra e Pedra',
  'Arquitetura',
  'Metais e Vidro',
  'Gemas e Energia',
  'Padrões',
  'Tech e Neon',
  'Tecidos e Arte',
];

// ===== CROSSHAIRS (16 crisp options) =====
export const CROSSHAIRS: readonly CrosshairDef[] = [
  { id: 'none', name: 'Nenhuma', paths: [] },
  { id: 'cross', name: 'Cruz', paths: ['M-9 0H9', 'M0-9V9'] },
  { id: 'open', name: 'Aberta', paths: ['M-10 0h6', 'M4 0h6', 'M0-10v6', 'M0 4v6'] },
  { id: 'dot', name: 'Ponto', paths: ['M0 0h0.1'] },
  { id: 'circle', name: 'Círculo', paths: ['M-7 0a7 7 0 1014 0a7 7 0 10-14 0'] },
  { id: 'circleDot', name: 'Anel+ponto', paths: ['M-8 0a8 8 0 1016 0a8 8 0 10-16 0', 'M0 0h0.1'] },
  { id: 'square', name: 'Quadrado', paths: ['M-7-7H7V7H-7z'] },
  { id: 'x', name: 'Xis', paths: ['M-7-7L7 7', 'M7-7L-7 7'] },
  { id: 't', name: 'Mira T', paths: ['M-9 0H9', 'M0 0v9'] },
  { id: 'arrow', name: 'Seta', paths: ['M-8 5L0-3l8 8'] },
  { id: 'diamond', name: 'Diamante', paths: ['M0-9L9 0 0 9-9 0z'] },
  {
    id: 'target',
    name: 'Alvo',
    paths: ['M-6 0a6 6 0 1012 0a6 6 0 10-12 0', 'M-11 0h4', 'M7 0h4', 'M0-11v4', 'M0 7v4'],
  },
  { id: 'brackets', name: 'Colchetes', paths: ['M-8-5v10', 'M-8-5h3', 'M-8 5h3', 'M8-5v10', 'M8-5h-3', 'M8 5h-3', 'M0 0h0.1'] },
  {
    id: 'tactical',
    name: 'Tática',
    paths: ['M-11 0h5', 'M6 0h5', 'M0-11v5', 'M0 6v5', 'M0 0h0.1', 'M-3 3v2', 'M3 3v2'],
  },
  { id: 'star', name: 'Estrela', paths: ['M0-9v18', 'M-9 0h18', 'M-6-6L6 6', 'M6-6L-6 6'] },
  { id: 'dots', name: '4 Pontos', paths: ['M-6 0h0.1', 'M6 0h0.1', 'M0-6h0.1', 'M0 6h0.1', 'M0 0h0.1'] },
];

// ===== TOOLS (Zero conflicts with WASD, C=Zoom, F=Rotate, G=Tilt, Z=Stud, T/N=Radial, E=Inv, Y=Cfg, U=HUD, M=Mirror, 0=Time, Tab=Walk) =====
export const TOOLS: readonly ToolDef[] = [
  // Peça
  { id: 'build', label: 'Construir', shortcut: 'B', group: 'Peça', hint: 'Clique para colocar peça' },
  { id: 'erase', label: 'Apagar', shortcut: 'X', group: 'Peça', hint: 'Clique para remover peça', needsBlock: true },
  { id: 'paint', label: 'Pintar', shortcut: 'P', group: 'Peça', hint: 'Pinta cor e textura da peça', needsBlock: true },
  { id: 'eyedrop', label: 'Conta-gotas', shortcut: 'I', group: 'Peça', hint: 'Copia forma, cor e textura', needsBlock: true },
  { id: 'move', label: 'Mover', shortcut: 'V', group: 'Peça', hint: 'Pega e reposiciona a peça', needsBlock: true },
  { id: 'rotatePiece', label: 'Girar peça', shortcut: ',', group: 'Peça', hint: 'Gira a peça já colocada', needsBlock: true },

  // Área
  { id: 'area', label: 'Área', shortcut: 'K', group: 'Área', hint: 'Preenche um retângulo', twoPoint: true },
  { id: 'eraseArea', label: 'Apagar área', shortcut: '-', group: 'Área', hint: 'Remove peças no retângulo', twoPoint: true },
  { id: 'paintArea', label: 'Pintar área', shortcut: '=', group: 'Área', hint: 'Pinta todas as peças da área', twoPoint: true },
  { id: 'texArea', label: 'Textura área', shortcut: '#', group: 'Área', hint: 'Aplica só a textura na área', twoPoint: true },
  { id: 'bucket', label: 'Balde', shortcut: 'J', group: 'Área', hint: 'Pinta peças conectadas da mesma cor', needsBlock: true },
  { id: 'replaceSame', label: 'Trocar iguais', shortcut: 'H', group: 'Área', hint: 'Troca cor/textura de peças iguais', needsBlock: true },
  { id: 'randPaint', label: 'Colorir sortido', shortcut: '!', group: 'Área', hint: 'Cores aleatórias na área', twoPoint: true },
  { id: 'raiseArea', label: 'Subir área', shortcut: '(', group: 'Área', hint: 'Eleva peças em 3 placas', twoPoint: true },
  { id: 'lowerArea', label: 'Descer área', shortcut: ')', group: 'Área', hint: 'Abaixa peças em 3 placas', twoPoint: true },
  { id: 'copyArea', label: 'Copiar área', shortcut: 'Ctrl+C', group: 'Área', hint: 'Copia peças entre 2 pontos', twoPoint: true },
  { id: 'paste', label: 'Colar', shortcut: 'Q', group: 'Área', hint: 'Posiciona a cópia ou modelo' },
  { id: 'dupUp', label: 'Duplicar cima', shortcut: '.', group: 'Área', hint: 'Clona a peça logo acima', needsBlock: true },

  // Formas
  { id: 'line', label: 'Linha', shortcut: 'L', group: 'Formas', hint: 'Traça linha reta de peças', twoPoint: true },
  { id: 'wall', label: 'Parede', shortcut: 'R', group: 'Formas', hint: 'Ergue parede de 4 níveis', twoPoint: true },
  { id: 'column', label: 'Coluna', shortcut: 'Alt+V', group: 'Formas', hint: 'Empilha 6 peças na vertical' },
  { id: 'frameRect', label: 'Moldura', shortcut: 'Alt+M', group: 'Formas', hint: 'Contorno retangular', twoPoint: true },
  { id: 'room', label: 'Sala', shortcut: '/', group: 'Formas', hint: '4 paredes de 5 níveis', twoPoint: true },
  { id: 'boxClosed', label: 'Caixa fechada', shortcut: '@', group: 'Formas', hint: 'Sala com piso e teto', twoPoint: true },
  { id: 'castle', label: 'Muralha', shortcut: '%', group: 'Formas', hint: 'Muralha com ameias', twoPoint: true },
  { id: 'circle', label: 'Círculo', shortcut: 'O', group: 'Formas', hint: 'Anel circular de peças', twoPoint: true },
  { id: 'dome', label: 'Cúpula', shortcut: ']', group: 'Formas', hint: 'Constrói cúpula oca', twoPoint: true },
  { id: 'sphere', label: 'Esfera 3D', shortcut: "'", group: 'Formas', hint: 'Constrói esfera oca', twoPoint: true },
  { id: 'pyramid', label: 'Pirâmide', shortcut: '\\', group: 'Formas', hint: 'Pirâmide escalonada', twoPoint: true },
  { id: 'stairsRun', label: 'Escadaria', shortcut: '[', group: 'Formas', hint: 'Rampa de degraus', twoPoint: true },
  { id: 'spiral', label: 'Espiral', shortcut: '$', group: 'Formas', hint: 'Escada helicoidal', twoPoint: true },
  { id: 'chessFloor', label: 'Piso xadrez', shortcut: '*', group: 'Formas', hint: 'Piso alternado com branco', twoPoint: true },
  { id: 'scatter', label: 'Espalhar', shortcut: '&', group: 'Formas', hint: 'Distribui aleatoriamente na área', twoPoint: true },
  { id: 'confetti', label: 'Confete', shortcut: ';', group: 'Formas', hint: 'Cores festivas ao redor', needsBlock: true },
];

export const TOOL_MAP: Record<string, ToolDef> = Object.fromEntries(TOOLS.map((t) => [t.id, t]));

export const DEFAULT_HOTBAR = (): number[] => [
  findShapeIndex('Bloco 2x2'),
  findShapeIndex('Bloco 2x4'),
  findShapeIndex('Bloco 1x4'),
  findShapeIndex('Placa 2x2'),
  findShapeIndex('Liso 2x2'),
  findShapeIndex('Telhado 2x2'),
  findShapeIndex('Cilindro 2x2'),
  findShapeIndex('Arco 1x4'),
  findShapeIndex('Janela 4x1'),
];

export const QUALITY_PRESETS: ReadonlyArray<Partial<GameSettings> & { label: string }> = [
  {
    label: 'Leve',
    quality: 0,
    pixelRatio: 0.75,
    shadows: false,
    shadowQuality: 0,
    clouds: false,
    fog: false,
    envReflections: false,
    bumpStrength: 0.5,
  },
  {
    label: 'Equilibrado',
    quality: 1,
    pixelRatio: 1,
    shadows: true,
    shadowQuality: 1,
    shadowDistance: 44,
    clouds: true,
    fog: true,
    envReflections: true,
    bumpStrength: 1,
  },
  {
    label: 'Ultra',
    quality: 2,
    pixelRatio: 1.5,
    shadows: true,
    shadowQuality: 2,
    shadowDistance: 56,
    clouds: true,
    fog: true,
    envReflections: true,
    bumpStrength: 1.4,
  },
];

export const TIME_PRESETS: ReadonlyArray<{ label: string; hour: number }> = [
  { label: 'Alvorada', hour: 6.2 },
  { label: 'Manhã', hour: 9.0 },
  { label: 'Meio-dia', hour: 12.5 },
  { label: 'Tarde', hour: 16.5 },
  { label: 'Pôr do sol', hour: 18.2 },
  { label: 'Noite', hour: 22.8 },
];

export const SHADER_PRESETS: ReadonlyArray<{
  id: ShaderPreset;
  label: string;
  patch: Partial<GameSettings>;
}> = [
  {
    id: 'default',
    label: 'Padrão',
    patch: {
      shaderPreset: 'default',
      rtxEnabled: false,
      bloomEnabled: false,
      bloomStrength: 0.22,
      bloomThreshold: 0.88,
      colorCorrectionEnabled: true,
      brightness: 1.0,
      contrast: 1.04,
      saturation: 1.1,
      temperature: 0.06,
      vignette: 0.0,
      reflectionStrength: 1.0,
      aoStrength: 0.35,
      specularGloss: 0.0,
      sunRays: 0.25,
    },
  },
  {
    id: 'realistic',
    label: 'Realista',
    patch: {
      shaderPreset: 'realistic',
      rtxEnabled: true,
      bloomEnabled: true,
      bloomStrength: 0.24,
      bloomThreshold: 0.85,
      colorCorrectionEnabled: true,
      brightness: 1.02,
      contrast: 1.1,
      saturation: 1.08,
      temperature: 0.08,
      vignette: 0.14,
      reflectionStrength: 1.35,
      aoStrength: 0.55,
      specularGloss: 0.25,
      sunRays: 0.45,
    },
  },
  {
    id: 'rtx',
    label: 'RTX Cinema',
    patch: {
      shaderPreset: 'rtx',
      rtxEnabled: true,
      bloomEnabled: true,
      bloomStrength: 0.38,
      bloomThreshold: 0.78,
      colorCorrectionEnabled: true,
      brightness: 1.03,
      contrast: 1.16,
      saturation: 1.16,
      temperature: 0.12,
      vignette: 0.22,
      reflectionStrength: 1.8,
      aoStrength: 0.75,
      specularGloss: 0.55,
      sunRays: 0.65,
    },
  },
  {
    id: 'vibrant',
    label: 'Vibrante',
    patch: {
      shaderPreset: 'vibrant',
      rtxEnabled: false,
      bloomEnabled: true,
      bloomStrength: 0.28,
      bloomThreshold: 0.82,
      colorCorrectionEnabled: true,
      brightness: 1.05,
      contrast: 1.14,
      saturation: 1.3,
      temperature: 0.1,
      vignette: 0.08,
      reflectionStrength: 1.15,
      aoStrength: 0.3,
      specularGloss: 0.15,
      sunRays: 0.35,
    },
  },
  {
    id: 'pastel',
    label: 'Pastel',
    patch: {
      shaderPreset: 'pastel',
      rtxEnabled: false,
      bloomEnabled: true,
      bloomStrength: 0.2,
      bloomThreshold: 0.9,
      colorCorrectionEnabled: true,
      brightness: 1.08,
      contrast: 0.92,
      saturation: 0.86,
      temperature: 0.12,
      vignette: 0.06,
      reflectionStrength: 0.8,
      aoStrength: 0.15,
      specularGloss: 0.05,
      sunRays: 0.2,
    },
  },
  {
    id: 'retro',
    label: 'Retrô',
    patch: {
      shaderPreset: 'retro',
      rtxEnabled: false,
      bloomEnabled: false,
      bloomStrength: 0.15,
      bloomThreshold: 0.9,
      colorCorrectionEnabled: true,
      brightness: 0.96,
      contrast: 1.22,
      saturation: 0.82,
      temperature: 0.28,
      vignette: 0.38,
      reflectionStrength: 0.65,
      aoStrength: 0.45,
      specularGloss: 0.0,
      sunRays: 0.15,
    },
  },
];

export const SKY_PRESETS: ReadonlyArray<{
  id: SkyPreset;
  label: string;
  top?: string;
  horizon?: string;
  ground?: string;
  cloudTint?: string;
  aurora?: boolean;
  stars?: number;
}> = [
  { id: 'auto', label: 'Automático' },
  { id: 'clear', label: 'Céu Limpo', top: '#1d6fd6', horizon: '#b8dcf7', ground: '#8cbbe2', cloudTint: '#ffffff', aurora: false, stars: 0.2 },
  { id: 'golden', label: 'Tarde Dourada', top: '#2b6cb8', horizon: '#f3cfa0', ground: '#c9a37d', cloudTint: '#fff0d6', aurora: false, stars: 0.1 },
  { id: 'sunset', label: 'Pôr do Sol', top: '#3c4582', horizon: '#f08b57', ground: '#8f5946', cloudTint: '#ffc49e', aurora: false, stars: 0.35 },
  { id: 'aurora', label: 'Aurora', top: '#050c1f', horizon: '#14304a', ground: '#0a1626', cloudTint: '#7dd3c8', aurora: true, stars: 0.9 },
  { id: 'twilight', label: 'Crepúsculo', top: '#1b2654', horizon: '#9e6b9e', ground: '#3e355c', cloudTint: '#d8b4d8', aurora: false, stars: 0.55 },
  { id: 'overcast', label: 'Nebuloso', top: '#60738a', horizon: '#aebcc9', ground: '#7c8a96', cloudTint: '#e2e8f0', aurora: false, stars: 0.0 },
  { id: 'starry', label: 'Estrelado', top: '#030816', horizon: '#0d1b38', ground: '#070f21', cloudTint: '#64748b', aurora: false, stars: 1.0 },
  { id: 'cyberpunk', label: 'Neon', top: '#120826', horizon: '#7c1d6f', ground: '#1f0b33', cloudTint: '#f472b6', aurora: true, stars: 0.65 },
  { id: 'custom', label: 'Personalizado' },
];

export const CLOUD_STYLES: ReadonlyArray<{ id: CloudStyle; label: string }> = [
  { id: 0, label: 'Suaves' },
  { id: 1, label: 'Fofas' },
  { id: 2, label: 'Dramáticas' },
  { id: 3, label: 'Cirros' },
];

export const PLACEMENT_MODES: ReadonlyArray<{ id: PlacementMode; label: string; desc: string }> = [
  { id: 'face', label: 'Preciso (face)', desc: 'Encosta na face exata clicada' },
  { id: 'grid', label: 'Grade', desc: 'Alinha ao nível da base/chão' },
  { id: 'stack', label: 'Empilhar fácil', desc: 'Sobe direto sobre o bloco' },
];

export const AMBIENT_MODES: ReadonlyArray<{ id: AmbientMode; label: string }> = [
  { id: 'auto', label: 'Auto (Horário)' },
  { id: 'morning', label: 'Manhã' },
  { id: 'afternoon', label: 'Tarde' },
  { id: 'night', label: 'Noite' },
  { id: 'custom', label: 'Manual' },
];

export const DEFAULT_SETTINGS: GameSettings = {
  theme: 'dark',
  quality: 1,
  pixelRatio: 1,
  autoPerf: true,
  fov: 62,
  crosshairStyle: 2,
  crosshairColor: '#ffffff',
  crosshairSize: 1.0,
  crosshairThickness: 2,
  crosshairOpacity: 0.95,
  walkSpeed: 1.0,
  jumpForce: 9.5,
  eyeHeight: 2.3,
  invertY: false,
  placementMode: 'face',
  dragBuild: false,
  ghostOpacity: 0.5,
  ghostOutlineOpacity: 0.95,
  ghostColorMode: 'block',
  ghostShowEdges: true,
  viewMode: 'first',
  edgeSafe: true,
  airAssist: true,
  doubleJump: true,
  doubleJumpHeight: 1.0,
  jumpParticles: true,
  sprintMult: 1.8,
  flyMult: 1.8,
  bobIntensity: 0.85,
  realisticWater: true,
  waterOverlay: true,
  waterBubbles: true,
  waterDrown: false,
  waterClarity: 0.72,
  waterAirSec: 15,
  hollowBricks: true,
  floraStyle: '3d',
  floraDensity: 1.0,
  floraWind: true,
  soundEnabled: true,
  soundVolume: 0.7,
  ambientEnabled: true,
  ambientMasterVolume: 0.55,
  ambientMode: 'auto',
  ambientWindVolume: 0.65,
  ambientBirdsVolume: 0.7,
  ambientCicadasVolume: 0.6,
  ambientCricketsVolume: 0.65,
  rtxEnabled: false,
  shaderPreset: 'default',
  bloomEnabled: false,
  bloomStrength: 0.22,
  bloomThreshold: 0.88,
  colorCorrectionEnabled: true,
  brightness: 1.0,
  contrast: 1.04,
  temperature: 0.06,
  vignette: 0.0,
  reflectionStrength: 1.0,
  aoStrength: 0.35,
  specularGloss: 0.0,
  sunRays: 0.25,
  sharpen: 0.0,
  chromaticAberration: 0.0,
  grain: 0.0,
  lensFlare: 0.2,
  dof: 0.0,
  ssr: false,
  rtgi: false,
  contactShadows: true,
  hour: 16.0,
  dayCycle: false,
  shadows: true,
  shadowQuality: 1,
  shadowDistance: 44,
  shadowSoftness: 2.5,
  bumpStrength: 1.0,
  envReflections: true,
  exposure: 1.0,
  saturation: 1.1,
  skyPreset: 'auto',
  skyTopColor: '#2c78db',
  skyHorizonColor: '#f3cfa0',
  skyGroundColor: '#8cbbe2',
  sunSize: 1.0,
  sunGlow: 0.65,
  clouds: true,
  cloudCover: 0.48,
  cloudSpeed: 1.0,
  cloudStyle: 0,
  cloudTint: '#ffffff',
  starDensity: 0.7,
  moonSize: 1.0,
  auroraEnabled: false,
  auroraIntensity: 0.65,
  atmosphereHaze: 0.45,
  fog: true,
  fogDensity: 0.004,
  weather: 0,
  groundType: 0,
  showGrid: false,
  mouseSensitivity: 1.0,
  autoOrbit: false,
  smoothZoom: true,
  uiScale: 1.0,
  showHelp: true,
  showFps: false,
  showCoords: true,
};

// ===== VERIFIED PREFAB MODELS (16 rich builds using unique exact shape names) =====
const P1 = (name: string, c: string, x: number, y: number, z: number, yaw = 0, t = 0): BlockData => ({
  s: findShapeIndex(name),
  c,
  t,
  e: 0,
  tilt: 0,
  yaw,
  x,
  y,
  z,
});

const texIdx = (name: string): number => {
  const i = TEXTURES.findIndex((t) => t.name === name);
  return i === -1 ? 0 : i;
};

export const PREFABS: Record<string, () => BlockData[]> = {
  Casa: () => {
    const a: BlockData[] = [];
    const w = '#f1e3c6';
    const r = '#d62828';
    const brick = texIdx('Tijolo');
    const tile = texIdx('Telha');
    // Foundation
    a.push(P1('Placa 8x8', '#9aa5b1', 0, 0, 0, 0, texIdx('Pedra')));
    for (let j = 0; j < 5; j++) {
      const y = 1 + j * 3;
      // Front wall (z=6): leave doorway opening x=2..5 for Porta 4x1
      a.push(P1('Bloco 1x2', w, 0, y, 6, 1, brick));
      a.push(P1('Bloco 1x2', w, 6, y, 6, 1, brick));
      // Back wall (z=0): leave window opening x=2..5 at y=4..12 for Janela 4x1
      if (j === 0 || j === 4) {
        a.push(P1('Bloco 1x4', w, 0, y, 0, 1, brick));
        a.push(P1('Bloco 1x4', w, 4, y, 0, 1, brick));
      } else {
        a.push(P1('Bloco 1x2', w, 0, y, 0, 1, brick));
        a.push(P1('Bloco 1x2', w, 6, y, 0, 1, brick));
      }
      // Right wall (x=7) solid
      a.push(P1('Bloco 1x4', w, 7, y, 1, 0, brick));
      a.push(P1('Bloco 1x1', w, 7, y, 5, 0, brick));
      // Left wall (x=0): leave window opening z=2..3 at y=4..9 for Janela baixa 2x1
      if (j === 1 || j === 2) {
        a.push(P1('Bloco 1x1', w, 0, y, 1, 0, brick));
        a.push(P1('Bloco 1x2', w, 0, y, 4, 0, brick));
      } else {
        a.push(P1('Bloco 1x4', w, 0, y, 1, 0, brick));
        a.push(P1('Bloco 1x1', w, 0, y, 5, 0, brick));
      }
    }
    a.push(P1('Porta 4x1', '#8d5524', 2, 1, 6, 0, texIdx('Madeira')));
    a.push(P1('Janela 4x1', '#00b4d8', 2, 4, 0, 0, texIdx('Vidro')));
    a.push(P1('Janela baixa 2x1', '#00b4d8', 0, 4, 2, 1, texIdx('Vidro')));
    // Non-overlapping roof across z=0..6
    for (const x of [0, 4]) {
      a.push(P1('Telhado 4x2', r, x, 16, 0, 2, tile));
      a.push(P1('Bloco 2x4', r, x, 16, 2, 1, tile));
      a.push(P1('Bloco 1x4', r, x, 16, 4, 1, tile));
      a.push(P1('Telhado 4x2', r, x, 16, 5, 0, tile));
    }
    a.push(P1('Chaminé 2x2', '#495057', 5, 19, 2, 0, texIdx('Tijolo')));
    return a;
  },
  Torre: () => {
    const a: BlockData[] = [];
    const st = texIdx('Pedra talhada');
    for (let j = 0; j < 10; j++) {
      for (let x = 0; x < 6; x += 2) {
        for (let z = 0; z < 6; z += 2) {
          if (x !== 2 || z !== 2) {
            a.push(P1('Bloco 2x2', (x + z + j * 2) % 4 ? '#cbd5e1' : '#94a3b8', x, j * 3, z, 0, st));
          }
        }
      }
    }
    a.push(P1('Placa 6x6', '#495057', 0, 30, 0, 0, texIdx('Pedra')));
    for (const x of [0, 4]) {
      for (const z of [0, 4]) {
        a.push(P1('Cone 2x2', '#d62828', x, 31, z, 0, texIdx('Telha')));
      }
    }
    a.push(P1('Bandeira', '#ffc629', 2, 31, 2));
    return a;
  },
  Árvore: () => [
    P1('Cilindro 2x2', '#8d5524', 1, 0, 1, 0, texIdx('Tronco')),
    P1('Cilindro 2x2', '#8d5524', 1, 3, 1, 0, texIdx('Tronco')),
    P1('Cilindro 2x2', '#8d5524', 1, 6, 1, 0, texIdx('Tronco')),
    P1('Bloco 4x4', '#2b9348', 0, 9, 0, 0, texIdx('Folhas')),
    P1('Bloco 2x2', '#40a852', 1, 12, 1, 0, texIdx('Folhas')),
    P1('Cone 2x2', '#2b9348', 1, 15, 1, 0, texIdx('Folhas')),
  ],
  Carro: () => {
    const a: BlockData[] = [];
    const red = '#d62828';
    for (const x of [0, 5]) {
      for (const z of [1, 5]) {
        a.push(P1('Roda', '#1b1b1e', x, 0, z, 1));
      }
    }
    a.push(
      P1('Placa 4x8', '#495057', 1, 3, 0, 0, texIdx('Metal')),
      P1('Bloco 2x4', red, 1, 4, 0, 0, texIdx('Verniz')),
      P1('Bloco 2x4', red, 3, 4, 0, 0, texIdx('Verniz')),
      P1('Bloco 4x4', red, 1, 4, 4, 0, texIdx('Verniz')),
      P1('Bloco 4x4', '#00b4d8', 1, 7, 3, 0, texIdx('Vidro')),
      P1('Placa 4x4', red, 1, 10, 3, 0, texIdx('Verniz')),
      P1('Liso 1x1', '#ffc629', 1, 7, 0, 0, texIdx('Lanterna')),
      P1('Liso 1x1', '#ffc629', 4, 7, 0, 0, texIdx('Lanterna'))
    );
    return a;
  },
  Farol: () =>
    [...Array(8)]
      .map((_, i) => P1('Cilindro 2x2', i % 2 ? '#ffffff' : '#d62828', 0, i * 3, 0))
      .concat([
        P1('Cilindro 2x2', '#ffc629', 0, 24, 0, 0, texIdx('Lanterna')),
        P1('Cone 2x2', '#1b1b1e', 0, 27, 0, 0, texIdx('Metal')),
      ]),
  Ponte: () => {
    const a: BlockData[] = [];
    const wood = texIdx('Tábuas');
    for (let x = 0; x < 16; x += 4) {
      a.push(
        P1('Arco alto', '#9aa5b1', x, 0, 0, 0, texIdx('Pedra')),
        P1('Arco alto', '#9aa5b1', x, 0, 3, 0, texIdx('Pedra')),
        P1('Placa 4x4', '#8d5524', x, 6, 0, 0, wood),
        P1('Cerca 1x4', '#8d5524', x, 7, 0, 0, wood),
        P1('Cerca 1x4', '#8d5524', x, 7, 3, 0, wood)
      );
    }
    return a;
  },
  Bosque: () => {
    const a: BlockData[] = [];
    const coords = [
      [0, 0], [3, 1], [6, 0], [9, 2], [1, 4], [5, 4], [10, 5],
      [0, 8], [4, 7], [8, 9], [2, 11], [6, 12],
    ];
    coords.forEach(([x, z], i) => {
      if (i % 5 === 0) a.push(P1('Pedra bruta', '#9aa5b1', x, 0, z, 0, texIdx('Pedra')));
      else if (i % 3 === 0) a.push(P1('Arbusto', '#80b918', x, 0, z, 0, texIdx('Folhas')));
      else a.push(P1('Pinheiro', '#1b4332', x, 0, z, 0, texIdx('Folhas')));
    });
    return a;
  },
  Pirâmide: () => {
    const a: BlockData[] = [];
    const sand = texIdx('Pedra talhada');
    for (let l = 0; l < 5; l++) {
      for (let x = l; x < 10 - l; x += 2) {
        for (let z = l; z < 10 - l; z += 2) {
          a.push(P1('Bloco 2x2', '#e0ac69', x, l * 3, z, 0, sand));
        }
      }
    }
    return a;
  },
  Muralha: () => {
    const a: BlockData[] = [];
    const st = texIdx('Tijolo antigo');
    for (let j = 0; j < 5; j++) {
      for (let x = 0; x < 16; x += 4) {
        a.push(P1('Bloco 2x4', '#9aa5b1', x, j * 3, 0, 1, st));
      }
    }
    for (let x = 0; x < 16; x += 2) {
      a.push(P1('Bloco 1x1', '#495057', x, 15, 0, 0, st));
      a.push(P1('Bloco 1x1', '#495057', x, 15, 1, 0, st));
    }
    return a;
  },
  Robô: () => [
    P1('Bloco alto 1x1 (9)', '#495057', 0, 0, 0, 0, texIdx('Metal')),
    P1('Bloco alto 1x1 (9)', '#495057', 3, 0, 0, 0, texIdx('Metal')),
    P1('Bloco 2x4', '#1d4ed8', 0, 9, 0, 1, texIdx('Metal')),
    P1('Bloco 2x4', '#1d4ed8', 0, 12, 0, 1, texIdx('Metal')),
    P1('Bloco 2x2', '#cbd5e1', 1, 15, 0, 0, texIdx('Metal')),
    P1('Bloco 2x2', '#cbd5e1', 1, 18, 0, 0, texIdx('Aço escovado')),
    P1('Antena', '#d62828', 1, 21, 0),
  ],
  Fonte: () => [
    P1('Fonte 4x4', '#dee2e6', 0, 0, 0, 0, texIdx('Mármore')),
    P1('Liso 2x2', '#00b4d8', 1, 2, 1, 0, texIdx('Vidro')),
  ],
  Caminhão: () => {
    const a: BlockData[] = [];
    for (const x of [0, 5]) {
      for (const z of [1, 5, 8]) {
        a.push(P1('Roda', '#1b1b1e', x, 0, z, 1));
      }
    }
    a.push(
      P1('Placa 4x8', '#495057', 1, 3, 0, 0, texIdx('Metal')),
      P1('Bloco 4x4', '#f77f00', 1, 4, 0, 0, texIdx('Verniz')),
      P1('Bloco 4x4', '#00b4d8', 1, 7, 0, 0, texIdx('Vidro')),
      P1('Placa 4x4', '#f77f00', 1, 10, 0, 0, texIdx('Verniz')),
      P1('Bloco 4x4', '#ffffff', 1, 4, 4, 0, texIdx('Chapa xadrez')),
      P1('Bloco 4x4', '#ffffff', 1, 7, 4, 0, texIdx('Chapa xadrez'))
    );
    return a;
  },
  Moinho: () => [
    P1('Bloco 4x4', '#f1e3c6', 0, 0, 0, 0, texIdx('Adobe')),
    P1('Bloco 4x4', '#f1e3c6', 0, 3, 0, 0, texIdx('Adobe')),
    P1('Bloco 4x4', '#f1e3c6', 0, 6, 0, 0, texIdx('Adobe')),
    P1('Pirâmide 4x4', '#d62828', 0, 9, 0, 0, texIdx('Telha')),
    P1('Moinho 2x2', '#8d5524', 1, 6, 4, 0, texIdx('Madeira')),
  ],
  ArcoTriunfo: () => {
    const st = texIdx('Mármore');
    return [
      P1('Arco gigante', '#f1e3c6', 0, 0, 0, 0, st),
      P1('Arco gigante', '#f1e3c6', 0, 0, 1, 0, st),
      P1('Bloco 2x8', '#f1e3c6', 0, 9, 0, 1, st),
      P1('Placa 2x8', '#dee2e6', 0, 12, 0, 1, st),
      P1('Coroa', '#ffc629', 3, 13, 0, 0, texIdx('Ouro')),
    ];
  },
  Oásis: () => [
    P1('Placa 8x8', '#d8c284', 0, 0, 0, 0, texIdx('Areia')),
    P1('Disco 4x4', '#00b4d8', 2, 1, 2, 0, texIdx('Vidro')),
    P1('Palmeira', '#2b9348', 0, 1, 0),
    P1('Palmeira', '#2b9348', 6, 1, 5),
    P1('Pedra bruta', '#9aa5b1', 5, 1, 1, 0, texIdx('Pedra')),
  ],
  Praça: () => [
    P1('Placa 8x8', '#dee2e6', 0, 0, 0, 0, texIdx('Português')),
    P1('Fonte 4x4', '#f1e3c6', 2, 1, 2, 0, texIdx('Mármore')),
    P1('Banco 3x1', '#8d5524', 2, 1, 0, 0, texIdx('Madeira')),
    P1('Banco 3x1', '#8d5524', 2, 1, 7, 2, texIdx('Madeira')),
    P1('Poste de luz', '#1b1b1e', 0, 1, 0),
    P1('Poste de luz', '#1b1b1e', 7, 1, 7),
  ],
};
