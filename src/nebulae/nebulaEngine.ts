import * as THREE from 'three';
import type { NebulaFilterMode, NebulaSpec } from '@/src/data/nebulaData';

export const noopRaycast = () => null;

export function seeded(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function getFilterPalette(
  spec: NebulaSpec,
  filter: NebulaFilterMode,
): { primary: string; secondary: string; accent: string; core: string } {
  if (filter === 'h-alpha') {
    return { primary: '#6E1122', secondary: '#FF4E62', accent: '#FF9EA8', core: '#FFE2E6' };
  }
  if (filter === 'o-iii') {
    return { primary: '#09455E', secondary: '#26CBE8', accent: '#9BF2FF', core: '#EAFBFF' };
  }
  if (filter === 'infrared') {
    return { primary: '#5E240D', secondary: '#E88538', accent: '#FFD482', core: '#FFF0D1' };
  }
  return {
    primary: spec.primaryColor,
    secondary: spec.secondaryColor,
    accent: spec.accentColor,
    core: spec.coreColor,
  };
}

/** Numeric morphology ID consumed by NEBULA_RELIEF_VERTEX & NEBULA_RELIEF_FRAGMENT */
export function getMorphologyId(specId: string): number {
  switch (specId) {
    case 'orion-m42':
      return 0;
    case 'eagle-m16':
      return 1;
    case 'carina-ngc3372':
      return 2;
    case 'crab-m1':
      return 3;
    case 'ring-m57':
      return 4;
    case 'helix-ngc7293':
      return 5;
    case 'horsehead-ic434':
      return 6;
    case 'lagoon-m8':
      return 7;
    default:
      return 0;
  }
}

export function getFilterModeId(filter: NebulaFilterMode): number {
  switch (filter) {
    case 'visible':
      return 0;
    case 'h-alpha':
      return 1;
    case 'o-iii':
      return 2;
    case 'infrared':
      return 3;
  }
}

/** Shared lazy texture cache for genuine NASA/ESA/Hubble/JWST/ESO photographs */
const nebulaTextureCache = new Map<string, THREE.Texture>();
const textureLoader = new THREE.TextureLoader();

let fallbackBlackTex: THREE.DataTexture | null = null;

export function getFallbackBlackTexture(): THREE.DataTexture {
  if (fallbackBlackTex) return fallbackBlackTex;
  const data = new Uint8Array([3, 4, 10, 255]);
  fallbackBlackTex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  fallbackBlackTex.colorSpace = THREE.SRGBColorSpace;
  fallbackBlackTex.needsUpdate = true;
  return fallbackBlackTex;
}

export function loadNebulaTexture(
  url: string,
  maxAnisotropy: number,
  onLoaded?: (tex: THREE.Texture) => void,
  onError?: () => void,
): THREE.Texture | null {
  const cached = nebulaTextureCache.get(url);
  if (cached) {
    if (onLoaded) onLoaded(cached);
    return cached;
  }
  textureLoader.load(
    url,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = Math.min(8, maxAnisotropy || 4);
      tex.needsUpdate = true;
      nebulaTextureCache.set(url, tex);
      onLoaded?.(tex);
    },
    undefined,
    () => {
      onError?.();
    },
  );
  return null;
}

/**
 * Dispose textures for non-active nebulae if cache grows large, keeping GPU memory lean.
 */
export function pruneNebulaTextureCache(keepUrls: string[]): void {
  const keep = new Set(keepUrls);
  if (nebulaTextureCache.size <= 4) return;
  for (const [url, tex] of nebulaTextureCache.entries()) {
    if (!keep.has(url)) {
      tex.dispose();
      nebulaTextureCache.delete(url);
    }
  }
}

export function disposeNebulaEngineTextures(): void {
  for (const tex of nebulaTextureCache.values()) {
    tex.dispose();
  }
  nebulaTextureCache.clear();
  if (fallbackBlackTex) {
    fallbackBlackTex.dispose();
    fallbackBlackTex = null;
  }
}

export interface NebulaEnvProps {
  spec: NebulaSpec;
  filter: NebulaFilterMode;
  brightness: number;
  starDensity: number;
  particleDensity: number;
  dustBudget: number;
  reliefSegments: number;
  parallaxSteps: number;
  veilLayers: number;
}
