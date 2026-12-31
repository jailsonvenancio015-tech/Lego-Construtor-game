import type { BlockData, FloraPlacement, SerializedWorld, WorldIconId, WorldMeta } from './types';

const WORLDS_INDEX_KEY = 'oficina-blocos-worlds-v1';
const WORLD_DATA_PREFIX = 'oficina-blocos-world-data-';
const LEGACY_SAVE_KEY = 'oficina-blocos-save-v2';

export const WORLD_ICONS: ReadonlyArray<{ id: WorldIconId; label: string }> = [
  { id: 'home', label: 'Casa' },
  { id: 'castle', label: 'Castelo' },
  { id: 'trees', label: 'Bosque' },
  { id: 'mountain', label: 'Montanha' },
  { id: 'building', label: 'Cidade' },
  { id: 'compass', label: 'Aventura' },
  { id: 'sun', label: 'Sol' },
  { id: 'moon', label: 'Noite' },
  { id: 'star', label: 'Estrela' },
  { id: 'sparkles', label: 'Mágico' },
  { id: 'heart', label: 'Favorito' },
  { id: 'flame', label: 'Fogo' },
];

export const WORLD_ACCENT_COLORS: readonly string[] = [
  '#ffc629',
  '#ef4444',
  '#f97316',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
];

export function generateWorldId(): string {
  return `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function readIndex(): WorldMeta[] {
  try {
    const raw = localStorage.getItem(WORLDS_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is WorldMeta =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.mapSizeX === 'number' &&
        typeof item.mapSizeZ === 'number'
    );
  } catch {
    return [];
  }
}

function writeIndex(list: WorldMeta[]): boolean {
  try {
    localStorage.setItem(WORLDS_INDEX_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function listWorlds(): WorldMeta[] {
  migrateLegacySaveIfNeeded();
  return readIndex().sort((a, b) => b.updatedAt - a.updatedAt);
}

function migrateLegacySaveIfNeeded(): void {
  try {
    const existing = readIndex();
    if (existing.length > 0) return;
    const legacyRaw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (!legacyRaw) return;
    const parsed = JSON.parse(legacyRaw) as Partial<SerializedWorld>;
    if (!parsed || !Array.isArray(parsed.blocks) || typeof parsed.mapSize !== 'number') return;
    const id = generateWorldId();
    const now = Date.now();
    const meta: WorldMeta = {
      id,
      name: 'Meu Mundo Salvo',
      icon: 'home',
      accentColor: '#ffc629',
      mapSizeX: parsed.mapSizeX ?? parsed.mapSize,
      mapSizeZ: parsed.mapSizeZ ?? parsed.mapSize,
      groundType: parsed.groundType ?? 0,
      brickCount: parsed.blocks.length,
      createdAt: now,
      updatedAt: now,
    };
    const payload: SerializedWorld = {
      version: 3,
      mapSize: meta.mapSizeX,
      mapSizeX: meta.mapSizeX,
      mapSizeZ: meta.mapSizeZ,
      name: meta.name,
      icon: meta.icon,
      accentColor: meta.accentColor,
      groundType: meta.groundType,
      blocks: parsed.blocks,
    };
    localStorage.setItem(WORLD_DATA_PREFIX + id, JSON.stringify(payload));
    writeIndex([meta]);
  } catch {
    // Ignore storage issues
  }
}

export function saveWorldRecord(
  meta: WorldMeta,
  blocks: BlockData[],
  seaLevel?: number,
  customProps?: FloraPlacement[]
): boolean {
  try {
    const payload: SerializedWorld = {
      version: 5,
      mapSize: meta.mapSizeX,
      mapSizeX: meta.mapSizeX,
      mapSizeZ: meta.mapSizeZ,
      name: meta.name,
      icon: meta.icon,
      accentColor: meta.accentColor,
      groundType: meta.groundType,
      worldMode: meta.worldMode,
      worldGen: meta.worldGen,
      seaLevel,
      blocks,
      customProps: customProps && customProps.length > 0 ? customProps : undefined,
    };
    localStorage.setItem(WORLD_DATA_PREFIX + meta.id, JSON.stringify(payload));
    const list = readIndex();
    const idx = list.findIndex((w) => w.id === meta.id);
    const updated: WorldMeta = { ...meta, brickCount: blocks.length, updatedAt: Date.now() };
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...updated, coverImage: meta.coverImage ?? list[idx].coverImage };
    } else {
      list.push(updated);
    }
    return writeIndex(list);
  } catch {
    return false;
  }
}

export function loadWorldData(id: string): { meta: WorldMeta; payload: SerializedWorld } | null {
  try {
    const meta = readIndex().find((w) => w.id === id);
    const raw = localStorage.getItem(WORLD_DATA_PREFIX + id);
    if (!meta || !raw) return null;
    const payload = JSON.parse(raw) as SerializedWorld;
    if (!payload || !Array.isArray(payload.blocks)) return null;
    return { meta, payload };
  } catch {
    return null;
  }
}

export function updateWorldMeta(
  id: string,
  patch: Partial<Pick<WorldMeta, 'name' | 'icon' | 'accentColor' | 'coverImage'>>
): WorldMeta[] {
  const list = readIndex();
  const idx = list.findIndex((w) => w.id === id);
  if (idx >= 0) {
    list[idx] = {
      ...list[idx],
      ...patch,
      updatedAt: Date.now(),
    };
    writeIndex(list);
  }
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function deleteWorld(id: string): WorldMeta[] {
  try {
    localStorage.removeItem(WORLD_DATA_PREFIX + id);
  } catch {
    // ignore
  }
  const next = readIndex().filter((w) => w.id !== id);
  writeIndex(next);
  return next.sort((a, b) => b.updatedAt - a.updatedAt);
}

/**
 * Compresses an uploaded image file into a small 280x158 JPEG data URL
 * suitable for safe localStorage world cover storage.
 */
export function compressCoverImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler imagem'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida'));
      img.onload = () => {
        const targetW = 280;
        const targetH = 158;
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas indisponível'));
          return;
        }
        // Object-fit: cover crop
        const srcRatio = img.width / Math.max(1, img.height);
        const dstRatio = targetW / targetH;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcRatio > dstRatio) {
          sw = img.height * dstRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / dstRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function formatWorldDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}
