import * as THREE from 'three';
import type { BodyKind } from '@/src/data/celestialData';

/**
 * High-speed deterministic 3D permutation-table noise for seamless spherical
 * planet textures AND baked volumetric nebula cloud textures.
 * ~25x faster than Math.sin-based hashing so initial page load never freezes.
 */

const PERM = new Uint8Array(512);
const VALS = new Float32Array(256);

(function initNoiseTables() {
  let seed = 133791;
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    p[i] = i;
    seed = (seed * 16807) % 2147483647;
    VALS[i] = (seed - 1) / 2147483646;
  }
  for (let i = 255; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  for (let i = 0; i < 256; i++) {
    PERM[i] = p[i];
    PERM[i + 256] = p[i];
  }
})();

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = x <= edge0 ? 0 : x >= edge1 ? 1 : (x - edge0) / (edge1 - edge0);
  return t * t * (3 - 2 * t);
}

function noise3(x: number, y: number, z: number, seed: number): number {
  const xf = Math.floor(x);
  const yf = Math.floor(y);
  const zf = Math.floor(z);
  const fx = x - xf;
  const fy = y - yf;
  const fz = z - zf;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const w = fz * fz * (3 - 2 * fz);

  const X = (xf + seed) & 255;
  const Y = yf & 255;
  const Z = zf & 255;

  const A = PERM[X] + Y;
  const B = PERM[(X + 1) & 255] + Y;
  const AA = PERM[A & 255] + Z;
  const AB = PERM[(A + 1) & 255] + Z;
  const BA = PERM[B & 255] + Z;
  const BB = PERM[(B + 1) & 255] + Z;

  const g000 = VALS[PERM[AA & 255]];
  const g100 = VALS[PERM[BA & 255]];
  const g010 = VALS[PERM[AB & 255]];
  const g110 = VALS[PERM[BB & 255]];
  const g001 = VALS[PERM[(AA + 1) & 255]];
  const g101 = VALS[PERM[(BA + 1) & 255]];
  const g011 = VALS[PERM[(AB + 1) & 255]];
  const g111 = VALS[PERM[(BB + 1) & 255]];

  const x00 = g000 + (g100 - g000) * u;
  const x10 = g010 + (g110 - g010) * u;
  const x01 = g001 + (g101 - g001) * u;
  const x11 = g011 + (g111 - g011) * u;

  const y0 = x00 + (x10 - x00) * v;
  const y1 = x01 + (x11 - x01) * v;

  return y0 + (y1 - y0) * w;
}

function fbm3(x: number, y: number, z: number, seed: number, octaves: number): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise3(x * freq, y * freq, z * freq, (seed + i * 41) & 255);
    norm += amp;
    freq *= 2.04;
    amp *= 0.5;
  }
  return value / norm;
}

function fastHash2(x: number, y: number): number {
  return VALS[PERM[(x + PERM[y & 255]) & 255]];
}

export interface PlanetTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  cloudsMap?: THREE.CanvasTexture;
  lightsMap?: THREE.CanvasTexture;
  ringMap?: THREE.CanvasTexture;
}

const textureCache = new Map<string, PlanetTextureSet>();
const nebulaTextureCache = new Map<string, THREE.CanvasTexture>();

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function getPlanetTextures(
  kind: BodyKind,
  baseWidth = 512,
  anisotropy = 4,
): PlanetTextureSet {
  // Cap procedural sphere textures at 512x256 for zero main-thread stutter;
  // combined with bump/roughness maps and anisotropic filtering they stay sharp.
  const width = Math.min(baseWidth, 512);
  const height = Math.floor(width / 2);
  const key = `${kind}_${width}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext('2d')!;
  const cImg = cCtx.createImageData(width, height);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(width, height);

  let roughCanvas: HTMLCanvasElement | undefined;
  let rCtx: CanvasRenderingContext2D | undefined;
  let rImg: ImageData | undefined;

  let lightsCanvas: HTMLCanvasElement | undefined;
  let lCtx: CanvasRenderingContext2D | undefined;
  let lImg: ImageData | undefined;

  let cloudsCanvas: HTMLCanvasElement | undefined;
  let clCtx: CanvasRenderingContext2D | undefined;
  let clImg: ImageData | undefined;

  if (kind === 'earth') {
    roughCanvas = document.createElement('canvas');
    roughCanvas.width = width;
    roughCanvas.height = height;
    rCtx = roughCanvas.getContext('2d')!;
    rImg = rCtx.createImageData(width, height);

    lightsCanvas = document.createElement('canvas');
    lightsCanvas.width = width;
    lightsCanvas.height = height;
    lCtx = lightsCanvas.getContext('2d')!;
    lImg = lCtx.createImageData(width, height);

    cloudsCanvas = document.createElement('canvas');
    cloudsCanvas.width = width;
    cloudsCanvas.height = height;
    clCtx = cloudsCanvas.getContext('2d')!;
    clImg = clCtx.createImageData(width, height);
  }

  // Deterministic crater catalog using fast dot-product threshold
  const craters: Array<{ x: number; y: number; z: number; r: number; cosR: number; depth: number }> = [];
  if (kind === 'moon' || kind === 'mars') {
    const count = kind === 'moon' ? 54 : 24;
    const baseSeed = kind === 'moon' ? 42 : 91;
    for (let i = 0; i < count; i++) {
      const u = fastHash2(i * 3 + 1, baseSeed);
      const v = fastHash2(i * 5 + 7, baseSeed + 13);
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const rad =
        kind === 'moon'
          ? 0.05 + fastHash2(i * 7, baseSeed + 29) * 0.17
          : 0.045 + fastHash2(i * 7, baseSeed + 29) * 0.12;
      craters.push({
        x: Math.sin(phi) * Math.cos(theta),
        y: Math.cos(phi),
        z: Math.sin(phi) * Math.sin(theta),
        r: rad,
        cosR: Math.cos(rad),
        depth: 0.42 + fastHash2(i * 11, baseSeed + 41) * 0.52,
      });
    }
  }

  const cData = cImg.data;
  const bData = bImg.data;
  const rData = rImg?.data;
  const lData = lImg?.data;
  const clData = clImg?.data;

  // Precompute trig tables for longitude
  const cosTheta = new Float32Array(width);
  const sinTheta = new Float32Array(width);
  for (let px = 0; px < width; px++) {
    const theta = (px / width) * Math.PI * 2;
    cosTheta[px] = Math.cos(theta);
    sinTheta[px] = Math.sin(theta);
  }

  for (let py = 0; py < height; py++) {
    const v = py / (height - 1);
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const absLat = Math.abs(cosPhi);
    const sy = cosPhi;

    for (let px = 0; px < width; px++) {
      const u = px / width;
      const sx = sinPhi * cosTheta[px];
      const sz = sinPhi * sinTheta[px];
      const idx = (py * width + px) * 4;

      let r = 0;
      let g = 0;
      let b = 0;
      let bump = 128;

      if (kind === 'earth') {
        const warp = fbm3(sx * 1.4, sy * 1.4, sz * 1.4, 11, 2) * 0.62;
        const cont = fbm3(sx * 2.15 + warp, sy * 2.15 - warp * 0.45, sz * 2.15 + warp * 0.3, 41, 4);
        const detail = fbm3(sx * 7.2, sy * 7.2, sz * 7.2, 79, 2);
        const elev = cont * 0.84 + detail * 0.16;
        const seaLevel = 0.5;
        const polarIce = smoothstep(0.76, 0.9, absLat + (detail - 0.5) * 0.11);

        if (elev < seaLevel) {
          const depthT = smoothstep(seaLevel - 0.22, seaLevel, elev);
          r = lerp(6, 22, depthT);
          g = lerp(20, 72, depthT);
          b = lerp(58, 128, depthT);
          bump = 114 + depthT * 8;
          if (rData) {
            rData[idx] = rData[idx + 1] = rData[idx + 2] = 72;
            rData[idx + 3] = 255;
          }
          if (lData) {
            lData[idx] = lData[idx + 1] = lData[idx + 2] = 0;
            lData[idx + 3] = 255;
          }
        } else {
          const landH = smoothstep(seaLevel, 0.8, elev);
          const moisture = fbm3(sx * 3.1 + 3.2, sy * 3.1, sz * 3.1 - 1.8, 113, 3);
          const aridBelt = smoothstep(0.08, 0.28, absLat) * (1 - smoothstep(0.45, 0.65, absLat));
          const desert = smoothstep(0.42, 0.72, aridBelt + (0.5 - moisture) * 0.62);

          let lr = lerp(24, 58, moisture * 0.5 + landH * 0.35);
          let lg = lerp(60, 96, moisture * 0.65);
          let lb = lerp(34, 48, landH * 0.3);

          lr = lerp(lr, 172, desert * 0.8);
          lg = lerp(lg, 148, desert * 0.8);
          lb = lerp(lb, 106, desert * 0.8);

          const mountain = smoothstep(0.55, 0.86, landH);
          lr = lerp(lr, 130, mountain);
          lg = lerp(lg, 124, mountain);
          lb = lerp(lb, 118, mountain);

          const snowPeak = smoothstep(0.82, 0.96, landH);
          lr = lerp(lr, 226, snowPeak);
          lg = lerp(lg, 234, snowPeak);
          lb = lerp(lb, 244, snowPeak);

          r = lr;
          g = lg;
          b = lb;
          bump = 128 + landH * 112;

          if (rData) {
            rData[idx] = rData[idx + 1] = rData[idx + 2] = 216;
            rData[idx + 3] = 255;
          }

          if (lData) {
            const coastProx = 1 - smoothstep(0.0, 0.26, landH);
            const popBand = 1 - smoothstep(0.56, 0.82, absLat);
            const cluster = fbm3(sx * 14.0, sy * 14.0, sz * 14.0, 151, 2);
            const spark = fastHash2(px, py);
            const cityVal =
              smoothstep(0.58, 0.78, cluster + coastProx * 0.14) *
              popBand *
              (0.4 + 0.6 * spark);
            const intensity = cityVal > 0.04 ? Math.min(255, Math.floor(cityVal * 255)) : 0;
            lData[idx] = intensity;
            lData[idx + 1] = Math.floor(intensity * 0.84);
            lData[idx + 2] = Math.floor(intensity * 0.56);
            lData[idx + 3] = 255;
          }
        }

        r = lerp(r, 224, polarIce);
        g = lerp(g, 234, polarIce);
        b = lerp(b, 246, polarIce);
        if (polarIce > 0.5 && rData) {
          rData[idx] = rData[idx + 1] = rData[idx + 2] = 178;
        }

        if (clData) {
          const cWarp = fbm3(sx * 2.1, sy * 2.6, sz * 2.1, 181, 2) * 0.78;
          const swirl = fbm3(
            sx * 3.8 + cWarp,
            sy * 5.0 - cWarp * 0.35,
            sz * 3.8 + cWarp * 0.55,
            211,
            4,
          );
          const alpha = smoothstep(0.49, 0.78, swirl) * 0.86;
          clData[idx] = 234;
          clData[idx + 1] = 242;
          clData[idx + 2] = 252;
          clData[idx + 3] = Math.floor(alpha * 255);
        }
      } else if (kind === 'mars') {
        const macro = fbm3(sx * 2.3, sy * 2.3, sz * 2.3, 29, 4);
        const micro = fbm3(sx * 8.5, sy * 8.5, sz * 8.5, 67, 2);
        const elev = macro * 0.78 + micro * 0.22;

        const canyonBand =
          Math.exp(-Math.pow((sy + 0.14) * 14, 2)) *
          Math.exp(-Math.pow((u - 0.36) * 8, 2));
        const canyon = canyonBand * (0.65 + 0.35 * micro);

        let mr = lerp(112, 204, elev);
        let mg = lerp(52, 110, elev);
        let mb = lerp(36, 72, elev);

        const basalt = smoothstep(0.48, 0.28, elev);
        mr = lerp(mr, 86, basalt * 0.65);
        mg = lerp(mg, 46, basalt * 0.65);
        mb = lerp(mb, 36, basalt * 0.65);

        mr = lerp(mr, 64, canyon * 0.72);
        mg = lerp(mg, 32, canyon * 0.72);
        mb = lerp(mb, 26, canyon * 0.72);

        let craterOffset = 0;
        for (let i = 0; i < craters.length; i++) {
          const c = craters[i];
          const dot = sx * c.x + sy * c.y + sz * c.z;
          if (dot > c.cosR) {
            const d = Math.acos(Math.min(1, dot));
            const t = d / c.r;
            if (t < 0.78) {
              craterOffset -= (1 - t / 0.78) * 34 * c.depth;
              mr *= 0.94;
              mg *= 0.92;
            } else {
              craterOffset += Math.sin(((t - 0.78) / 0.22) * Math.PI) * 20 * c.depth;
            }
          }
        }

        const cap = smoothstep(0.84, 0.94, absLat + (micro - 0.5) * 0.08);
        r = lerp(mr, 230, cap);
        g = lerp(mg, 224, cap);
        b = lerp(mb, 216, cap);
        bump = 118 + elev * 105 - canyon * 72 + craterOffset;
      } else if (kind === 'gas-giant') {
        const turb = fbm3(sx * 4.0, sy * 8.5, sz * 4.0, 53, 3);
        const fine = fbm3(sx * 9.5, sy * 20.0, sz * 9.5, 97, 2);
        const latWarp = sy + (turb - 0.5) * 0.14 + (fine - 0.5) * 0.04;

        const bandA = Math.sin(latWarp * 24.0) * 0.5 + 0.5;
        const bandB = Math.cos(latWarp * 11.5 + 1.1) * 0.5 + 0.5;
        const mixVal = bandA * 0.62 + bandB * 0.38;

        let jr = lerp(142, 228, mixVal);
        let jg = lerp(104, 204, mixVal);
        let jb = lerp(76, 172, mixVal);

        const darkBelt = smoothstep(0.68, 0.9, Math.sin(latWarp * 18.0 + 0.6) * 0.5 + 0.5);
        jr = lerp(jr, 128, darkBelt * 0.55);
        jg = lerp(jg, 78, darkBelt * 0.55);
        jb = lerp(jb, 56, darkBelt * 0.55);

        const poleHaze = smoothstep(0.68, 0.96, absLat);
        jr = lerp(jr, 112, poleHaze * 0.6);
        jg = lerp(jg, 108, poleHaze * 0.6);
        jb = lerp(jb, 114, poleHaze * 0.6);

        let du = Math.abs(u - 0.28);
        if (du > 0.5) du = 1 - du;
        const dy = sy + 0.34;
        const spotDist = Math.sqrt((du / 0.068) * (du / 0.068) + (dy / 0.095) * (dy / 0.095));
        if (spotDist < 1.35) {
          const spotMask = smoothstep(1.32, 0.28, spotDist);
          const swirlRing = Math.sin(spotDist * 9.5 + fine * 3.0) * 0.5 + 0.5;
          jr = lerp(jr, lerp(192, 152, swirlRing), spotMask * 0.88);
          jg = lerp(jg, lerp(86, 58, swirlRing), spotMask * 0.88);
          jb = lerp(jb, lerp(62, 42, swirlRing), spotMask * 0.88);
        }

        r = jr;
        g = jg;
        b = jb;
        bump = 122 + (turb - 0.5) * 28 + (bandA - 0.5) * 18;
      } else if (kind === 'ringed') {
        const turb = fbm3(sx * 3.0, sy * 9.5, sz * 3.0, 127, 3);
        const lat = sy + (turb - 0.5) * 0.045;
        const wave1 = Math.sin(lat * 20.0) * 0.5 + 0.5;
        const wave2 = Math.cos(lat * 9.0 + 0.4) * 0.5 + 0.5;
        const t = wave1 * 0.5 + wave2 * 0.5;

        let sr = lerp(176, 228, t);
        let sg = lerp(156, 208, t);
        let sb = lerp(122, 168, t);

        const polarCool = smoothstep(0.66, 0.96, absLat);
        sr = lerp(sr, 128, polarCool * 0.5);
        sg = lerp(sg, 134, polarCool * 0.5);
        sb = lerp(sb, 126, polarCool * 0.5);

        r = sr;
        g = sg;
        b = sb;
        bump = 126 + (wave1 - 0.5) * 12;
      } else if (kind === 'icy') {
        const base = fbm3(sx * 3.2, sy * 3.2, sz * 3.2, 17, 3);
        const ridge1 = Math.abs(Math.sin((sx * 6.5 + sy * 4.2 + base * 2.2) * Math.PI));
        const ridge2 = Math.abs(Math.sin((sz * 7.1 - sy * 5.8 + base * 2.8) * Math.PI));
        const cracks = Math.min(
          1,
          smoothstep(0.085, 0.0, ridge1) + smoothstep(0.065, 0.0, ridge2) * 0.78,
        );

        let ir = lerp(180, 226, base);
        let ig = lerp(198, 234, base);
        let ib = lerp(214, 246, base);

        ir = lerp(ir, 138, cracks * 0.68);
        ig = lerp(ig, 102, cracks * 0.68);
        ib = lerp(ib, 86, cracks * 0.68);

        const icyTint = smoothstep(0.55, 0.96, absLat);
        ir = lerp(ir, 164, icyTint * 0.35);
        ig = lerp(ig, 206, icyTint * 0.35);
        ib = lerp(ib, 232, icyTint * 0.35);

        r = ir;
        g = ig;
        b = ib;
        bump = 148 - cracks * 64 + (base - 0.5) * 28;
      } else if (kind === 'moon') {
        const maria = fbm3(sx * 2.1, sy * 2.1, sz * 2.1, 7, 4);
        const regolith = fbm3(sx * 10.0, sy * 10.0, sz * 10.0, 31, 2);
        const isMaria = smoothstep(0.46, 0.34, maria);

        let lr = lerp(172, 92, isMaria) + (regolith - 0.5) * 32;
        let lg = lerp(174, 94, isMaria) + (regolith - 0.5) * 32;
        let lb = lerp(178, 98, isMaria) + (regolith - 0.5) * 30;

        let craterOffset = 0;
        for (let i = 0; i < craters.length; i++) {
          const c = craters[i];
          const dot = sx * c.x + sy * c.y + sz * c.z;
          if (dot > c.cosR) {
            const d = Math.acos(Math.min(1, dot));
            const t = d / c.r;
            if (t < 0.76) {
              const bowl = 1 - t / 0.76;
              craterOffset -= bowl * 54 * c.depth;
              lr -= bowl * 24;
              lg -= bowl * 24;
              lb -= bowl * 22;
            } else {
              const rim = Math.sin(((t - 0.76) / 0.24) * Math.PI);
              craterOffset += rim * 34 * c.depth;
              lr += rim * 22;
              lg += rim * 22;
              lb += rim * 22;
            }
          }
        }

        r = Math.max(24, Math.min(232, lr));
        g = Math.max(24, Math.min(234, lg));
        b = Math.max(28, Math.min(238, lb));
        bump = 130 + (regolith - 0.5) * 45 + craterOffset;
      }

      cData[idx] = r < 0 ? 0 : r > 255 ? 255 : r | 0;
      cData[idx + 1] = g < 0 ? 0 : g > 255 ? 255 : g | 0;
      cData[idx + 2] = b < 0 ? 0 : b > 255 ? 255 : b | 0;
      cData[idx + 3] = 255;

      const bv = bump < 0 ? 0 : bump > 255 ? 255 : bump | 0;
      bData[idx] = bData[idx + 1] = bData[idx + 2] = bv;
      bData[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const result: PlanetTextureSet = {
    map: configureTexture(colorCanvas, true, anisotropy),
    bumpMap: configureTexture(bumpCanvas, false, anisotropy),
  };

  if (roughCanvas && rCtx && rImg) {
    rCtx.putImageData(rImg, 0, 0);
    result.roughnessMap = configureTexture(roughCanvas, false, anisotropy);
  }
  if (cloudsCanvas && clCtx && clImg) {
    clCtx.putImageData(clImg, 0, 0);
    result.cloudsMap = configureTexture(cloudsCanvas, true, anisotropy);
  }
  if (lightsCanvas && lCtx && lImg) {
    lCtx.putImageData(lImg, 0, 0);
    result.lightsMap = configureTexture(lightsCanvas, true, anisotropy);
  }
  if (kind === 'ringed') {
    result.ringMap = createSaturnRingTexture(anisotropy);
  }

  textureCache.set(key, result);
  return result;
}

function createSaturnRingTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, 16);

  for (let x = 0; x < size; x++) {
    const t = x / (size - 1);
    let alpha = 0;
    let r = 212;
    let g = 196;
    let b = 166;

    const ripple =
      Math.sin(t * 140) * 0.14 +
      Math.sin(t * 62 + 1.4) * 0.1 +
      Math.cos(t * 280) * 0.08;

    if (t >= 0.05 && t < 0.24) {
      const f = smoothstep(0.05, 0.16, t);
      alpha = f * (0.28 + ripple * 0.25);
      r = 165;
      g = 152;
      b = 132;
    } else if (t >= 0.24 && t < 0.6) {
      alpha = 0.88 + ripple * 0.26;
      r = 228 + ripple * 26;
      g = 212 + ripple * 22;
      b = 180 + ripple * 18;
    } else if (t >= 0.6 && t < 0.675) {
      alpha = 0.05;
    } else if (t >= 0.675 && t < 0.92) {
      const encke = t > 0.84 && t < 0.858 ? 0.07 : 1;
      alpha = (0.6 + ripple * 0.2) * encke * (1 - smoothstep(0.88, 0.92, t) * 0.35);
      r = 202;
      g = 192;
      b = 172;
    } else if (t >= 0.94 && t < 0.96) {
      alpha = 0.22;
    }

    alpha = Math.max(0, Math.min(1, alpha));
    const ri = Math.max(0, Math.min(255, r | 0));
    const gi = Math.max(0, Math.min(255, g | 0));
    const bi = Math.max(0, Math.min(255, b | 0));
    const ai = (alpha * 255) | 0;

    for (let y = 0; y < 16; y++) {
      const idx = (y * size + x) * 4;
      img.data[idx] = ri;
      img.data[idx + 1] = gi;
      img.data[idx + 2] = bi;
      img.data[idx + 3] = ai;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Baked organic volumetric-style nebula puff texture with guaranteed zero-alpha border.
 * Uses multi-stage Gaussian + smoothstep circular masking so overlapping camera-facing
 * sprites never expose rectangular edges, diagonal planes, or polygonal artifacts.
 */
export function getNebulaCloudTexture(
  colorA: string,
  colorB: string,
  seed: number,
  darkDust = false,
): THREE.CanvasTexture {
  const key = `${colorA}_${colorB}_${seed}_${darkDust ? 'd' : 'e'}`;
  const cached = nebulaTextureCache.get(key);
  if (cached) return cached;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const cA = new THREE.Color(colorA);
  const cB = new THREE.Color(colorB);
  const sInt = Math.floor(Math.abs(seed) * 19 + 11) & 255;

  for (let y = 0; y < size; y++) {
    const ny = (y / (size - 1)) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;
      const r2 = nx * nx + ny * ny;
      const idx = (y * size + x) * 4;
      // Strict early zero well inside the unit circle (dist >= 0.88) so mipmaps never bleed edge pixels
      if (r2 >= 0.7744) {
        data[idx] = data[idx + 1] = data[idx + 2] = data[idx + 3] = 0;
        continue;
      }

      const dist = Math.sqrt(r2);
      const radial = smoothstep(0.88, 0.04, dist);
      const gauss = Math.exp(-r2 * 4.1);
      const envelope = radial * radial * (0.45 + 0.55 * gauss);

      const px = nx * 2.05 + seed * 1.9;
      const py = ny * 2.05 - seed * 1.3;
      const w = fbm3(px * 0.85, py * 0.85, 0.7, (sInt + 17) & 255, 2) * 0.65;
      const q = fbm3(px + w, py - w * 0.7, 0.35, sInt, 3);
      const n = fbm3(px + q * 1.35, py - q * 0.85, 1.15, (sInt + 53) & 255, 4);

      if (darkDust) {
        const dustAlpha = smoothstep(0.32, 0.76, n) * envelope;
        data[idx] = Math.round(cA.r * 255);
        data[idx + 1] = Math.round(cA.g * 255);
        data[idx + 2] = Math.round(cA.b * 255);
        data[idx + 3] = Math.min(255, (dustAlpha * 235) | 0);
      } else {
        // Carve natural wispy filaments rather than solid round discs
        const filament = smoothstep(0.33, 0.82, n);
        const cloud = filament * envelope;
        const ridge = Math.pow(Math.max(n - 0.52, 0), 2.0) * 0.95 * envelope;

        const mixT = smoothstep(0.24, 0.78, q);
        const red = (lerp(cA.r, cB.r, mixT) * (0.75 + 0.25 * n) + ridge * (cB.r * 0.55 + 0.26)) * 255;
        const grn = (lerp(cA.g, cB.g, mixT) * (0.75 + 0.25 * n) + ridge * (cB.g * 0.55 + 0.3)) * 255;
        const blu = (lerp(cA.b, cB.b, mixT) * (0.75 + 0.25 * n) + ridge * (cB.b * 0.55 + 0.38)) * 255;

        data[idx] = red > 255 ? 255 : red < 0 ? 0 : red | 0;
        data[idx + 1] = grn > 255 ? 255 : grn < 0 ? 0 : grn | 0;
        data[idx + 2] = blu > 255 ? 255 : blu < 0 ? 0 : blu | 0;
        data[idx + 3] = Math.min(255, (cloud * 240) | 0);
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  nebulaTextureCache.set(key, tex);
  return tex;
}

let cachedSkyTex: THREE.CanvasTexture | null = null;
let skyPrewarmPromise: Promise<THREE.CanvasTexture> | null = null;

function fillDeepSpaceSkyRows(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  startY: number,
  endY: number,
  cosT: number,
  sinT: number,
) {
  for (let py = startY; py < endY; py++) {
    const v = py / (height - 1);
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let px = 0; px < width; px++) {
      const u = px / width;
      const theta = u * Math.PI * 2;
      const sx = sinPhi * Math.cos(theta);
      const sy = cosPhi;
      const sz = sinPhi * Math.sin(theta);

      // Rotate into galactic coordinates
      const gy = sy * cosT - sz * sinT;
      const gz = sy * sinT + sz * cosT;
      const gx = sx;

      // Subtle broad domain warp so the Milky Way plane undulates organically
      const warp = fbm3(gx * 2.1, gy * 2.1, gz * 2.1, 13, 3) - 0.5;
      const latDist = Math.abs(gy + warp * 0.14);

      // Galactic plane glow envelope (predominantly dark obsidian away from plane)
      const bandWide = Math.exp(-(latDist * latDist) / 0.085);
      const bandCore = Math.exp(-(latDist * latDist) / 0.022);

      // Multi-scale cosmic dust & cloud structure
      const cloudMacro = fbm3(gx * 3.1 + 1.7, gy * 3.1, gz * 3.1 - 0.9, 37, 4);
      const cloudFine = fbm3(gx * 7.8, gy * 7.8 + warp, gz * 7.8, 89, 3);
      const h2Raw = fbm3(gx * 5.2 + 2.3, gy * 5.2 - 1.1, gz * 5.2, 173, 3);

      // Galactic bulge direction toward (+gx * 0.65 - gz * 0.76)
      const bulgeDot = Math.max(0, gx * 0.62 - gz * 0.78);
      const bulge = Math.pow(bulgeDot, 3.0) * Math.exp(-(latDist * latDist) / 0.048);

      // Dark Great Rift molecular dust lanes carving natural contrast across the band
      const riftNoise = fbm3(gx * 6.4 - 0.8, gy * 9.2, gz * 6.4 + 1.2, 127, 3);
      const rift =
        smoothstep(0.45, 0.72, riftNoise) *
        Math.exp(-(latDist * latDist) / 0.012) *
        0.72;

      // Base deep-space midnight obsidian background with subtle cosmic navy depth
      let r = 2.5 + cloudMacro * 3.8;
      let g = 3.8 + cloudMacro * 5.2;
      let b = 10.0 + cloudMacro * 14.0;

      // Add Milky Way cosmic blue / indigo unresolved starlight
      const armStrength = bandWide * (0.42 + cloudMacro * 0.90) * (0.68 + cloudFine * 0.55);
      r += armStrength * (12.0 + cloudFine * 9.0);
      g += armStrength * (23.0 + cloudFine * 16.0);
      b += armStrength * (54.0 + cloudFine * 30.0);

      // Inner luminous galactic core haze (warm solar-gold & amber tint)
      const coreGlow = bandCore * cloudFine * 0.62 + bulge * 1.25;
      r += coreGlow * 44.0;
      g += coreGlow * 33.0;
      b += coreGlow * 20.0;

      // Subtle distant violet & magenta emission wisps along the galactic plane
      const violetWisp = smoothstep(0.50, 0.82, h2Raw) * bandWide * 0.68;
      r += violetWisp * 36.0;
      g += violetWisp * 14.0;
      b += violetWisp * 58.0;

      const magentaWisp = smoothstep(0.62, 0.88, h2Raw) * bandCore * (0.45 + cloudMacro * 0.55) * 0.52;
      r += magentaWisp * 46.0;
      g += magentaWisp * 12.0;
      b += magentaWisp * 34.0;

      // Whisper-soft cyan & aurora teal interstellar glow opposite the core bulge
      const cyanWisp = smoothstep(0.56, 0.86, cloudFine) * bandCore * (1 - bulgeDot * 0.45) * 0.56;
      r += cyanWisp * 10.0;
      g += cyanWisp * 38.0;
      b += cyanWisp * 52.0;

      // Apply organic Great Rift dark dust extinction
      const extinction = 1.0 - rift;
      r *= extinction;
      g *= extinction;
      b *= extinction;

      // Subtle unresolved faint background dust stars directly on the dome
      const h = fastHash2(px * 3 + 7, py * 5 + 13);
      if (h > 0.9965) {
        const spark = (h - 0.9965) / 0.0035;
        const boost = spark * (18 + bandWide * 36) * extinction;
        r += boost * 0.92;
        g += boost * 0.96;
        b += boost * 1.05;
      }

      const idx = (py * width + px) * 4;
      data[idx] = r > 255 ? 255 : r < 0 ? 0 : r | 0;
      data[idx + 1] = g > 255 ? 255 : g < 0 ? 0 : g | 0;
      data[idx + 2] = b > 255 ? 255 : b < 0 ? 0 : b | 0;
      data[idx + 3] = 255;
    }
  }
}

function finalizeDeepSpaceSkyCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  img: ImageData,
  anisotropy: number,
): THREE.CanvasTexture {
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.UVMapping;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  cachedSkyTex = tex;
  return tex;
}

/**
 * Seamless 360-degree equirectangular deep-space sky dome texture baked ONCE via 3D unit-sphere noise.
 * Eliminates seams, tilted cloud planes, rectangular texture boundaries, and per-frame fragment shader lag.
 * Aligned to the exact 0.48 rad (~27.5 deg) galactic tilt used by Starfield.tsx.
 */
export function getDeepSpaceSkyTexture(anisotropy = 4): THREE.CanvasTexture {
  if (cachedSkyTex) return cachedSkyTex;

  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);

  // Match Starfield.tsx galactic plane tilt (rotation around X by +0.48 rad)
  const cosT = Math.cos(-0.48);
  const sinT = Math.sin(-0.48);
  fillDeepSpaceSkyRows(img.data, width, height, 0, height, cosT, sinT);

  return finalizeDeepSpaceSkyCanvas(canvas, ctx, img, anisotropy);
}

/**
 * Generates the deep-space sky dome texture across small 16-row animation-frame slices
 * so intro animations remain locked at 60 FPS with zero main-thread stalls.
 */
export async function prewarmDeepSpaceSkyAsync(anisotropy = 4): Promise<THREE.CanvasTexture> {
  if (cachedSkyTex) return cachedSkyTex;
  if (skyPrewarmPromise) return skyPrewarmPromise;

  skyPrewarmPromise = (async () => {
    const width = 512;
    const height = 256;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(width, height);
    const cosT = Math.cos(-0.48);
    const sinT = Math.sin(-0.48);

    const rowsPerSlice = 16;
    for (let startY = 0; startY < height; startY += rowsPerSlice) {
      if (cachedSkyTex) return cachedSkyTex;
      fillDeepSpaceSkyRows(
        img.data,
        width,
        height,
        startY,
        Math.min(height, startY + rowsPerSlice),
        cosT,
        sinT,
      );
      if (startY + rowsPerSlice < height) {
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      }
    }

    if (cachedSkyTex) return cachedSkyTex;
    return finalizeDeepSpaceSkyCanvas(canvas, ctx, img, anisotropy);
  })();

  try {
    return await skyPrewarmPromise;
  } finally {
    skyPrewarmPromise = null;
  }
}

let cachedGalaxyTex: THREE.CanvasTexture | null = null;

/**
 * Soft feathered spiral-galaxy sprite texture with guaranteed zero-alpha border
 * for ultra-distant background galaxies.
 */
export function getDistantGalaxyTexture(): THREE.CanvasTexture {
  if (cachedGalaxyTex) return cachedGalaxyTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    const ny = (y / (size - 1)) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;
      const ex = nx;
      const ey = ny * 2.15;
      const r2 = ex * ex + ey * ey;
      const idx = (y * size + x) * 4;
      if (r2 >= 0.85) {
        data[idx] = data[idx + 1] = data[idx + 2] = data[idx + 3] = 0;
        continue;
      }
      const r = Math.sqrt(r2);
      const ang = Math.atan2(ey, ex);
      const spiral = 0.72 + 0.28 * Math.sin(ang * 2.0 + r * 9.5);
      const core = Math.exp(-r2 * 12.0);
      const disk = Math.exp(-r2 * 3.8) * spiral * smoothstep(0.92, 0.25, r);
      const alpha = Math.min(1, core * 0.95 + disk * 0.62);

      const rr = lerp(150, 255, core) * (0.85 + 0.15 * spiral);
      const gg = lerp(175, 240, core) * (0.85 + 0.15 * spiral);
      const bb = lerp(235, 215, core);

      data[idx] = rr > 255 ? 255 : rr | 0;
      data[idx + 1] = gg > 255 ? 255 : gg | 0;
      data[idx + 2] = bb > 255 ? 255 : bb | 0;
      data[idx + 3] = (alpha * 255) | 0;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cachedGalaxyTex = tex;
  return tex;
}

let cachedGlowTex: THREE.CanvasTexture | null = null;
export function getSoftGlowTexture(): THREE.CanvasTexture {
  if (cachedGlowTex) return cachedGlowTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.2, 'rgba(235,244,255,0.68)');
  grad.addColorStop(0.48, 'rgba(130,180,255,0.18)');
  grad.addColorStop(0.92, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cachedGlowTex = tex;
  return tex;
}

export function disposePlanetTextures(): void {
  textureCache.forEach((set) => {
    set.map.dispose();
    set.bumpMap.dispose();
    set.roughnessMap?.dispose();
    set.cloudsMap?.dispose();
    set.lightsMap?.dispose();
    set.ringMap?.dispose();
  });
  textureCache.clear();
  nebulaTextureCache.forEach((t) => t.dispose());
  nebulaTextureCache.clear();
  if (cachedSkyTex) {
    cachedSkyTex.dispose();
    cachedSkyTex = null;
  }
  if (cachedGalaxyTex) {
    cachedGalaxyTex.dispose();
    cachedGalaxyTex = null;
  }
  if (cachedGlowTex) {
    cachedGlowTex.dispose();
    cachedGlowTex = null;
  }
}
