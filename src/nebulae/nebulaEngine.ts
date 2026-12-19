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

let cachedHorseheadTex: THREE.CanvasTexture | null = null;
let cachedHorseheadRimTex: THREE.CanvasTexture | null = null;
let cachedHourglassTex: THREE.CanvasTexture | null = null;

/**
 * Procedural high-resolution dark silhouette texture for Barnard 33 (Horsehead Nebula).
 * Carefully sculpted via smooth organic bezier contour + fBM dust-erosion edge perturbation
 * so the horse-head profile (arched neck, flared muzzle, jaw notch, ears, sloped shoulder)
 * is unmistakably recognizable against glowing IC 434.
 */
export function getHorseheadTextures(): {
  silhouette: THREE.CanvasTexture;
  rimGlow: THREE.CanvasTexture;
} {
  if (cachedHorseheadTex && cachedHorseheadRimTex) {
    return { silhouette: cachedHorseheadTex, rimGlow: cachedHorseheadRimTex };
  }

  const size = 512;
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = size;
  maskCanvas.height = size;
  const ctx = maskCanvas.getContext('2d')!;

  const drawHorseContour = (c: CanvasRenderingContext2D) => {
    c.beginPath();
    // Base broad shoulder anchored into dense dark molecular cloud below
    c.moveTo(0.08 * size, 0.99 * size);
    c.bezierCurveTo(0.11 * size, 0.84 * size, 0.14 * size, 0.72 * size, 0.19 * size, 0.60 * size);
    // Back of arched neck rising upward
    c.bezierCurveTo(0.24 * size, 0.45 * size, 0.23 * size, 0.31 * size, 0.28 * size, 0.21 * size);
    // Back ear sweeping slightly left-up
    c.quadraticCurveTo(0.25 * size, 0.12 * size, 0.28 * size, 0.08 * size);
    c.quadraticCurveTo(0.32 * size, 0.13 * size, 0.35 * size, 0.17 * size);
    // Front ear
    c.quadraticCurveTo(0.37 * size, 0.09 * size, 0.41 * size, 0.08 * size);
    c.quadraticCurveTo(0.42 * size, 0.15 * size, 0.44 * size, 0.19 * size);
    // Forehead & bridge of nose sloping boldly right-downward
    c.bezierCurveTo(0.51 * size, 0.20 * size, 0.60 * size, 0.23 * size, 0.67 * size, 0.30 * size);
    // Slight dip before flared snout / nostril
    c.bezierCurveTo(0.73 * size, 0.35 * size, 0.78 * size, 0.39 * size, 0.80 * size, 0.43 * size);
    // Muzzle tip & lower lip
    c.bezierCurveTo(0.81 * size, 0.47 * size, 0.76 * size, 0.50 * size, 0.71 * size, 0.49 * size);
    // Underside of snout curving inward to prominent jaw notch
    c.bezierCurveTo(0.65 * size, 0.48 * size, 0.60 * size, 0.45 * size, 0.55 * size, 0.45 * size);
    // Cheek / curved underside of head into deep throat curve
    c.bezierCurveTo(0.52 * size, 0.48 * size, 0.51 * size, 0.52 * size, 0.48 * size, 0.54 * size);
    // Concave front of neck descending into wide dark cloud base
    c.bezierCurveTo(0.45 * size, 0.57 * size, 0.49 * size, 0.68 * size, 0.56 * size, 0.77 * size);
    // Sloping front chest into bottom-right cloud shelf
    c.bezierCurveTo(0.64 * size, 0.86 * size, 0.73 * size, 0.92 * size, 0.83 * size, 0.99 * size);
    c.closePath();
  };

  // Build soft feathered silhouette with subtle dust irregularity
  ctx.save();
  ctx.filter = 'blur(4px)';
  ctx.fillStyle = 'rgba(7, 3, 6, 0.98)';
  drawHorseContour(ctx);
  ctx.fill();
  ctx.restore();

  // Layer tighter core for opaque dark molecular dust density
  ctx.save();
  ctx.filter = 'blur(1.5px)';
  ctx.fillStyle = 'rgba(4, 2, 4, 0.98)';
  drawHorseContour(ctx);
  ctx.fill();
  ctx.restore();

  // Carve organic dusty wispy texture into the edges and interior via pixel noise
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const a = d[idx + 3];
      if (a < 3) continue;
      const nx = x / size;
      // Multi-frequency deterministic grain to erode overly smooth vector curves
      const n1 = Math.sin(nx * 46.0 + Math.cos(ny * 38.0) * 1.9) * 0.5 + 0.5;
      const n2 = Math.cos(ny * 74.0 - Math.sin(nx * 62.0) * 2.1) * 0.5 + 0.5;
      const dustVar = n1 * 0.6 + n2 * 0.4;
      const bottomFade = Math.min(1, (1 - Math.max(0, ny - 0.84) / 0.16));
      const erodedA = a * (0.82 + 0.18 * dustVar) * bottomFade;
      // Whisper-warm dark sepia/burgundy tint on semi-transparent edges
      const edgeT = 1 - Math.min(1, a / 235);
      d[idx] = Math.round(6 + edgeT * 52 * dustVar);
      d[idx + 1] = Math.round(3 + edgeT * 18 * dustVar);
      d[idx + 2] = Math.round(6 + edgeT * 22 * dustVar);
      d[idx + 3] = Math.min(255, Math.max(0, Math.round(erodedA)));
    }
  }
  ctx.putImageData(img, 0, 0);

  // Separate UV-illuminated upper rim glow trace along top ridge (lit by Sigma Orionis)
  const rimCanvas = document.createElement('canvas');
  rimCanvas.width = size;
  rimCanvas.height = size;
  const rCtx = rimCanvas.getContext('2d')!;
  rCtx.save();
  rCtx.filter = 'blur(8px)';
  rCtx.strokeStyle = 'rgba(255, 165, 130, 0.9)';
  rCtx.lineWidth = 10;
  rCtx.beginPath();
  rCtx.moveTo(0.21 * size, 0.54 * size);
  rCtx.bezierCurveTo(0.25 * size, 0.40 * size, 0.24 * size, 0.27 * size, 0.28 * size, 0.19 * size);
  rCtx.quadraticCurveTo(0.27 * size, 0.10 * size, 0.30 * size, 0.09 * size);
  rCtx.quadraticCurveTo(0.36 * size, 0.14 * size, 0.40 * size, 0.09 * size);
  rCtx.bezierCurveTo(0.49 * size, 0.18 * size, 0.60 * size, 0.22 * size, 0.69 * size, 0.31 * size);
  rCtx.bezierCurveTo(0.75 * size, 0.36 * size, 0.79 * size, 0.40 * size, 0.80 * size, 0.44 * size);
  rCtx.stroke();
  rCtx.restore();

  rCtx.save();
  rCtx.filter = 'blur(2.5px)';
  rCtx.strokeStyle = 'rgba(255, 224, 195, 0.95)';
  rCtx.lineWidth = 3.2;
  rCtx.beginPath();
  rCtx.moveTo(0.25 * size, 0.39 * size);
  rCtx.bezierCurveTo(0.25 * size, 0.27 * size, 0.27 * size, 0.18 * size, 0.29 * size, 0.10 * size);
  rCtx.quadraticCurveTo(0.36 * size, 0.15 * size, 0.40 * size, 0.10 * size);
  rCtx.bezierCurveTo(0.49 * size, 0.19 * size, 0.60 * size, 0.23 * size, 0.68 * size, 0.30 * size);
  rCtx.bezierCurveTo(0.74 * size, 0.35 * size, 0.78 * size, 0.39 * size, 0.79 * size, 0.43 * size);
  rCtx.stroke();
  rCtx.restore();

  cachedHorseheadTex = new THREE.CanvasTexture(maskCanvas);
  cachedHorseheadTex.colorSpace = THREE.SRGBColorSpace;
  cachedHorseheadTex.wrapS = THREE.ClampToEdgeWrapping;
  cachedHorseheadTex.wrapT = THREE.ClampToEdgeWrapping;
  cachedHorseheadTex.needsUpdate = true;

  cachedHorseheadRimTex = new THREE.CanvasTexture(rimCanvas);
  cachedHorseheadRimTex.colorSpace = THREE.SRGBColorSpace;
  cachedHorseheadRimTex.wrapS = THREE.ClampToEdgeWrapping;
  cachedHorseheadRimTex.wrapT = THREE.ClampToEdgeWrapping;
  cachedHorseheadRimTex.needsUpdate = true;

  return { silhouette: cachedHorseheadTex, rimGlow: cachedHorseheadRimTex };
}

/**
 * Twisted luminous Hourglass core texture for the Lagoon Nebula (M8).
 */
export function getHourglassCoreTexture(): THREE.CanvasTexture {
  if (cachedHourglassTex) return cachedHourglassTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const ny = (y / (size - 1)) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;
      const r2 = nx * nx + ny * ny;
      const idx = (y * size + x) * 4;
      if (r2 >= 0.86) {
        d[idx] = d[idx + 1] = d[idx + 2] = d[idx + 3] = 0;
        continue;
      }
      // Pinch waist along y = 0, widen into twin golden-pink lobes above and below
      const pinch = 0.24 + Math.abs(ny) * 0.65;
      const dx = Math.abs(nx + Math.sin(ny * 3.1) * 0.08);
      const lobe = Math.exp(-(dx * dx) / (pinch * pinch * 0.55)) * Math.exp(-(ny * ny) / 0.36);
      const core = Math.exp(-(r2 * 14.0));
      const alpha = Math.min(1, lobe * 0.82 + core * 0.9);
      const twist = 0.85 + 0.15 * Math.sin(nx * 14 + ny * 9);

      d[idx] = Math.min(255, Math.round((215 + core * 40) * twist));
      d[idx + 1] = Math.min(255, Math.round((130 + core * 115) * twist));
      d[idx + 2] = Math.min(255, Math.round((105 + core * 135) * twist));
      d[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  cachedHourglassTex = new THREE.CanvasTexture(canvas);
  cachedHourglassTex.colorSpace = THREE.SRGBColorSpace;
  cachedHourglassTex.wrapS = THREE.ClampToEdgeWrapping;
  cachedHourglassTex.wrapT = THREE.ClampToEdgeWrapping;
  cachedHourglassTex.needsUpdate = true;
  return cachedHourglassTex;
}

export function disposeNebulaEngineTextures(): void {
  if (cachedHorseheadTex) {
    cachedHorseheadTex.dispose();
    cachedHorseheadTex = null;
  }
  if (cachedHorseheadRimTex) {
    cachedHorseheadRimTex.dispose();
    cachedHorseheadRimTex = null;
  }
  if (cachedHourglassTex) {
    cachedHourglassTex.dispose();
    cachedHourglassTex = null;
  }
}

export interface NebulaEnvProps {
  spec: NebulaSpec;
  filter: NebulaFilterMode;
  brightness: number;
  starDensity: number;
  particleDensity: number;
  dustBudget: number;
}
