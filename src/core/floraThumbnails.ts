import * as THREE from 'three';
import type { ProceduralPropKind, TreeSpecies } from './types';
import { FLORA_CATALOG, ProceduralAssetLibrary } from '../engine/proceduralAssets';

const floraThumbCache = new Map<string, string>();
let floraThumbRenderer: THREE.WebGLRenderer | null = null;
let floraThumbScene: THREE.Scene | null = null;
let floraThumbCam: THREE.OrthographicCamera | null = null;
let floraThumbLib: ProceduralAssetLibrary | null = null;
let warmPromise: Promise<void> | null = null;

function ensureFloraThumbRenderer(): boolean {
  if (floraThumbRenderer) return true;
  try {
    floraThumbRenderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    floraThumbRenderer.setSize(112, 112);
    floraThumbRenderer.outputColorSpace = THREE.SRGBColorSpace;
    floraThumbRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    floraThumbRenderer.toneMappingExposure = 1.08;

    floraThumbScene = new THREE.Scene();
    const key = new THREE.DirectionalLight(0xfff5e4, 1.65);
    key.position.set(7, 11, 8);
    const fill = new THREE.DirectionalLight(0xbad6ff, 0.55);
    fill.position.set(-6, 5, -6);
    const hemi = new THREE.HemisphereLight(0xdcebff, 0x3b4d63, 0.85);
    floraThumbScene.add(key, fill, hemi);

    floraThumbCam = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 100);
    floraThumbLib = new ProceduralAssetLibrary();
    return true;
  } catch {
    return false;
  }
}

/**
 * Generates and caches a crisp isometric 3D thumbnail for any procedural
 * tree, plant, bush, rock, or village prop using a single reusable offscreen context.
 */
export function getFloraThumbnail(
  kind: TreeSpecies | ProceduralPropKind,
  category: 'tree' | 'prop'
): string | null {
  const key = `${category}:${kind}`;
  const cached = floraThumbCache.get(key);
  if (cached) return cached;

  if (!ensureFloraThumbRenderer() || !floraThumbRenderer || !floraThumbScene || !floraThumbCam || !floraThumbLib) {
    return null;
  }

  const built =
    category === 'tree'
      ? floraThumbLib.buildTree(kind as TreeSpecies, 4242)
      : floraThumbLib.buildProp(kind as ProceduralPropKind, 4242);
  const obj = built.group;
  floraThumbScene.add(obj);

  // Auto-frame camera cleanly around the model bounding box
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.6);
  const half = maxDim * 0.68;
  floraThumbCam.left = -half;
  floraThumbCam.right = half;
  floraThumbCam.top = half;
  floraThumbCam.bottom = -half;
  const dist = maxDim * 2.4 + 2;
  floraThumbCam.position.set(center.x + dist * 0.72, center.y + dist * 0.56, center.z + dist * 0.78);
  floraThumbCam.lookAt(center);
  floraThumbCam.updateProjectionMatrix();

  floraThumbRenderer.render(floraThumbScene, floraThumbCam);
  const url = floraThumbRenderer.domElement.toDataURL('image/png');

  floraThumbScene.remove(obj);
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
    }
  });

  floraThumbCache.set(key, url);
  return url;
}

/**
 * Progressively warms all 3D flora thumbnails in short idle slices
 * so opening the Natureza tab feels instantaneous with zero stutter.
 */
export function warmFloraThumbnails(onBatchDone?: () => void): void {
  const missing = FLORA_CATALOG.filter((item) => !floraThumbCache.has(`${item.category}:${item.id}`));
  if (missing.length === 0) return;

  if (warmPromise) {
    let generated = false;
    for (const item of missing.slice(0, 8)) {
      getFloraThumbnail(item.id, item.category);
      generated = true;
    }
    if (generated && onBatchDone) onBatchDone();
    return;
  }

  warmPromise = new Promise<void>((resolve) => {
    let i = 0;
    const step = () => {
      const start = performance.now();
      while (i < missing.length && performance.now() - start < 14) {
        const item = missing[i++];
        if (!floraThumbCache.has(`${item.category}:${item.id}`)) {
          getFloraThumbnail(item.id, item.category);
        }
      }
      if (onBatchDone) onBatchDone();
      if (i < missing.length) {
        setTimeout(step, 16);
      } else {
        warmPromise = null;
        resolve();
      }
    };
    step();
  });
}

export function disposeFloraThumbRenderer(): void {
  if (floraThumbLib) {
    floraThumbLib.dispose();
    floraThumbLib = null;
  }
  if (floraThumbRenderer) {
    floraThumbRenderer.dispose();
    floraThumbRenderer.forceContextLoss();
    floraThumbRenderer = null;
  }
  floraThumbScene = null;
  floraThumbCam = null;
  floraThumbCache.clear();
}
