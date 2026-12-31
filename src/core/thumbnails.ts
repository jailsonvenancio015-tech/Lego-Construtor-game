import * as THREE from 'three';
import { PLATE_HEIGHT, SHAPES } from './catalog';
import { getShapeGeometry } from './geometry';

const thumbCache = new Map<number, string>();
let sharedThumbPromise: Promise<void> | null = null;
let thumbRenderer: THREE.WebGLRenderer | null = null;
let thumbScene: THREE.Scene | null = null;
let thumbCam: THREE.OrthographicCamera | null = null;
let thumbMat: THREE.MeshStandardMaterial | null = null;
let thumbMesh: THREE.Mesh | null = null;

function ensureThumbRenderer(): boolean {
  if (thumbRenderer) return true;
  try {
    thumbRenderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    thumbRenderer.setSize(96, 96);
    thumbRenderer.outputColorSpace = THREE.SRGBColorSpace;
    thumbRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    thumbRenderer.toneMappingExposure = 1.0;

    thumbScene = new THREE.Scene();
    const key = new THREE.DirectionalLight(0xfff5e4, 1.35);
    key.position.set(6, 10, 8);
    const hemi = new THREE.HemisphereLight(0xdcebff, 0x3b4d63, 0.75);
    thumbScene.add(key, hemi);

    thumbCam = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 100);
    thumbCam.position.set(9, 7.5, 9);
    thumbCam.lookAt(0, 0, 0);

    thumbMat = new THREE.MeshStandardMaterial({
      color: 0xffc629,
      roughness: 0.42,
      metalness: 0.08,
    });
    thumbMesh = new THREE.Mesh(new THREE.BufferGeometry(), thumbMat);
    thumbScene.add(thumbMesh);
    return true;
  } catch {
    return false;
  }
}

/**
 * Generates crisp 3D isometric thumbnails lazily on demand and caches them.
 * Uses a single reusable offscreen WebGL context only while generating, so
 * it never causes context exhaustion or blocks initial page load.
 */
export function getShapeThumbnail(shapeIndex: number): string | null {
  const safe = Math.max(0, Math.min(SHAPES.length - 1, shapeIndex));
  const cached = thumbCache.get(safe);
  if (cached) return cached;

  if (!ensureThumbRenderer() || !thumbRenderer || !thumbScene || !thumbCam || !thumbMesh) {
    return null;
  }

  const s = SHAPES[safe];
  const geo = getShapeGeometry(safe, 0);
  thumbMesh.geometry = geo;
  const k = Math.max(s.w, s.d, s.h * PLATE_HEIGHT) * 0.72 + 0.35;
  thumbCam.left = -k;
  thumbCam.right = k;
  thumbCam.top = k;
  thumbCam.bottom = -k;
  thumbCam.updateProjectionMatrix();

  thumbRenderer.render(thumbScene, thumbCam);
  const url = thumbRenderer.domElement.toDataURL('image/png');
  thumbCache.set(safe, url);
  return url;
}

/**
 * Pre-warms a subset of shape thumbnails (e.g., hotbar or visible category)
 * in idle slices so the UI stays instant with zero jank.
 */
export function warmThumbnails(indices: number[], onBatchDone?: () => void): void {
  if (sharedThumbPromise) {
    // Run quickly for requested missing ones
    let generated = false;
    for (const idx of indices) {
      if (!thumbCache.has(idx)) {
        getShapeThumbnail(idx);
        generated = true;
      }
    }
    if (generated && onBatchDone) onBatchDone();
    return;
  }
  sharedThumbPromise = new Promise<void>((resolve) => {
    let i = 0;
    const step = () => {
      const start = performance.now();
      while (i < indices.length && performance.now() - start < 10) {
        if (!thumbCache.has(indices[i])) {
          getShapeThumbnail(indices[i]);
        }
        i++;
      }
      if (i < indices.length) {
        setTimeout(step, 16);
      } else {
        sharedThumbPromise = null;
        if (onBatchDone) onBatchDone();
        resolve();
      }
    };
    step();
  });
}

export function disposeThumbRenderer(): void {
  if (thumbMat) thumbMat.dispose();
  if (thumbRenderer) {
    thumbRenderer.dispose();
    thumbRenderer.forceContextLoss();
  }
  thumbRenderer = null;
  thumbScene = null;
  thumbCam = null;
  thumbMat = null;
  thumbMesh = null;
}
