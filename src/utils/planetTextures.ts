import * as THREE from 'three';
import type { BodyTextureKind } from '@/src/data/solarSystemData';
import { getEarthTextures } from './earthTextures';

/**
 * Ultra-fast deterministic procedural surface texture generator covering every
 * planet, dwarf planet, major moon, and comet in the Scientific Solar System.
 * Earth routes straight through `getEarthTextures()` for real Natural Earth geography!
 */

const PERM = new Uint8Array(512);
const VALS = new Float32Array(256);

(function init() {
  let seed = 791923;
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    p[i] = i;
    seed = (seed * 16807) % 2147483647;
    VALS[i] = (seed - 1) / 2147483646;
  }
  for (let i = 255; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    const t = p[i];
    p[i] = p[j];
    p[j] = t;
  }
  for (let i = 0; i < 256; i++) {
    PERM[i] = p[i];
    PERM[i + 256] = p[i];
  }
})();

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = x <= e0 ? 0 : x >= e1 ? 1 : (x - e0) / (e1 - e0);
  return t * t * (3 - 2 * t);
};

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
  const y0 = lerp(lerp(g000, g100, u), lerp(g010, g110, u), v);
  const y1 = lerp(lerp(g001, g101, u), lerp(g011, g111, u), v);
  return lerp(y0, y1, w);
}

function fbm3(x: number, y: number, z: number, seed: number, octaves: number): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise3(x * freq, y * freq, z * freq, (seed + i * 37) & 255);
    norm += amp;
    freq *= 2.04;
    amp *= 0.5;
  }
  return val / norm;
}

export interface ScientificTextureSet {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  cloudsMap?: THREE.CanvasTexture;
  lightsMap?: THREE.CanvasTexture;
  ringMap?: THREE.CanvasTexture;
}

const cache = new Map<string, ScientificTextureSet>();

function cfgTex(canvas: HTMLCanvasElement, isColor: boolean, anisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function getScientificBodyTextures(
  kind: BodyTextureKind,
  anisotropy = 4,
): ScientificTextureSet {
  if (kind === 'earth') {
    const earth = getEarthTextures(512, anisotropy);
    return {
      map: earth.dayMap,
      bumpMap: earth.bumpMap,
      roughnessMap: earth.roughnessMap,
      cloudsMap: earth.cloudsMap,
      lightsMap: earth.lightsMap,
    };
  }

  const existing = cache.get(kind);
  if (existing) return existing;

  // Compact high-speed resolution: planets 512x256, moons/dwarfs/comets 256x128
  const isMajor =
    kind === 'mercury' ||
    kind === 'venus' ||
    kind === 'venus-surface' ||
    kind === 'mars' ||
    kind === 'jupiter' ||
    kind === 'saturn' ||
    kind === 'uranus' ||
    kind === 'neptune' ||
    kind === 'pluto';

  const w = isMajor ? 512 : 256;
  const h = w >> 1;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d')!;
  const cImg = cCtx.createImageData(w, h);
  const cData = cImg.data;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(w, h);
  const bData = bImg.data;

  const cosT = new Float32Array(w);
  const sinT = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const th = (x / w) * Math.PI * 2;
    cosT[x] = Math.cos(th);
    sinT[x] = Math.sin(th);
  }

  for (let py = 0; py < h; py++) {
    const phi = (py / (h - 1)) * Math.PI;
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);
    const absLat = Math.abs(cosP);
    const sy = cosP;

    for (let px = 0; px < w; px++) {
      const u = px / w;
      const sx = sinP * cosT[px];
      const sz = sinP * sinT[px];
      const idx = (py * w + px) * 4;

      let r = 140;
      let g = 140;
      let b = 140;
      let bump = 128;

      switch (kind) {
        case 'mercury': {
          const base = fbm3(sx * 3.0, sy * 3.0, sz * 3.0, 12, 3);
          const crater = fbm3(sx * 11.0, sy * 11.0, sz * 11.0, 44, 2);
          const basin = Math.exp(-((sx - 0.55) ** 2 + (sy - 0.25) ** 2 + (sz + 0.4) ** 2) * 9);
          const shade = lerp(82, 178, base) + (crater - 0.5) * 46 - basin * 28;
          r = shade * 1.03;
          g = shade * 0.99;
          b = shade * 0.93;
          bump = 110 + crater * 96 - basin * 45;
          break;
        }
        case 'venus': {
          const swirl = fbm3(sx * 2.5, sy * 4.2, sz * 2.5, 22, 3);
          const chev = Math.sin(sy * 10 + u * Math.PI * 2 + swirl * 3.2) * 0.5 + 0.5;
          const t = swirl * 0.6 + chev * 0.4;
          r = lerp(194, 240, t);
          g = lerp(164, 218, t);
          b = lerp(112, 166, t);
          bump = 124 + chev * 14;
          break;
        }
        case 'venus-surface': {
          const lava = fbm3(sx * 3.2, sy * 3.2, sz * 3.2, 61, 4);
          const crack = fbm3(sx * 9.0, sy * 9.0, sz * 9.0, 91, 2);
          r = lerp(92, 206, lava);
          g = lerp(52, 132, lava);
          b = lerp(24, 62, lava);
          bump = 90 + lava * 100 + crack * 50;
          break;
        }
        case 'mars': {
          const macro = fbm3(sx * 2.3, sy * 2.3, sz * 2.3, 29, 4);
          const micro = fbm3(sx * 9.0, sy * 9.0, sz * 9.0, 67, 2);
          const elev = macro * 0.78 + micro * 0.22;
          const canyon = Math.exp(-(((sy + 0.14) * 14) ** 2)) * Math.exp(-(((u - 0.36) * 8) ** 2));
          const olympus = Math.exp(-(((u - 0.18) * 18) ** 2)) * Math.exp(-(((sy - 0.31) * 18) ** 2));
          r = lerp(108, 208, elev) - canyon * 65 + olympus * 22;
          g = lerp(48, 112, elev) - canyon * 38;
          b = lerp(34, 72, elev) - canyon * 26;
          const cap = smoothstep(0.84, 0.94, absLat + (micro - 0.5) * 0.08);
          r = lerp(r, 232, cap);
          g = lerp(g, 226, cap);
          b = lerp(b, 218, cap);
          bump = 112 + elev * 100 - canyon * 80 + olympus * 95;
          break;
        }
        case 'jupiter': {
          const turb = fbm3(sx * 4.2, sy * 9.0, sz * 4.2, 53, 3);
          const fine = fbm3(sx * 10.0, sy * 22.0, sz * 10.0, 97, 2);
          const latW = sy + (turb - 0.5) * 0.13 + (fine - 0.5) * 0.04;
          const band = (Math.sin(latW * 24) * 0.5 + 0.5) * 0.65 + (Math.cos(latW * 11 + 1.1) * 0.5 + 0.5) * 0.35;
          r = lerp(142, 230, band);
          g = lerp(102, 204, band);
          b = lerp(74, 170, band);
          const belt = smoothstep(0.68, 0.9, Math.sin(latW * 18 + 0.6) * 0.5 + 0.5);
          r = lerp(r, 128, belt * 0.52);
          g = lerp(g, 76, belt * 0.52);
          b = lerp(b, 54, belt * 0.52);
          let du = Math.abs(u - 0.28);
          if (du > 0.5) du = 1 - du;
          const dy = sy + 0.34;
          const sd = Math.sqrt((du / 0.068) ** 2 + (dy / 0.095) ** 2);
          if (sd < 1.35) {
            const sm = smoothstep(1.32, 0.28, sd);
            r = lerp(r, 192, sm * 0.88);
            g = lerp(g, 84, sm * 0.88);
            b = lerp(b, 58, sm * 0.88);
          }
          bump = 122 + (turb - 0.5) * 24;
          break;
        }
        case 'saturn': {
          const turb = fbm3(sx * 3.0, sy * 10.0, sz * 3.0, 127, 3);
          const lat = sy + (turb - 0.5) * 0.045;
          const t = (Math.sin(lat * 20) * 0.5 + 0.5) * 0.5 + (Math.cos(lat * 9 + 0.4) * 0.5 + 0.5) * 0.5;
          r = lerp(176, 228, t);
          g = lerp(156, 208, t);
          b = lerp(122, 168, t);
          const pole = smoothstep(0.68, 0.96, absLat);
          r = lerp(r, 122, pole * 0.52);
          g = lerp(g, 134, pole * 0.52);
          b = lerp(b, 128, pole * 0.52);
          bump = 126 + (t - 0.5) * 14;
          break;
        }
        case 'uranus': {
          const haze = fbm3(sx * 2.0, sy * 6.0, sz * 2.0, 149, 2);
          const lat = sy + (haze - 0.5) * 0.05;
          const band = Math.sin(lat * 10) * 0.5 + 0.5;
          r = lerp(146, 178, band);
          g = lerp(214, 232, band);
          b = lerp(224, 240, band);
          const pole = smoothstep(0.58, 0.96, absLat);
          r = lerp(r, 196, pole * 0.35);
          g = lerp(g, 234, pole * 0.25);
          b = lerp(b, 242, pole * 0.22);
          bump = 128;
          break;
        }
        case 'neptune': {
          const turb = fbm3(sx * 3.5, sy * 8.0, sz * 3.5, 173, 3);
          const lat = sy + (turb - 0.5) * 0.08;
          const band = Math.sin(lat * 16) * 0.5 + 0.5;
          r = lerp(42, 74, band);
          g = lerp(84, 126, band);
          b = lerp(188, 232, band);
          let du = Math.abs(u - 0.62);
          if (du > 0.5) du = 1 - du;
          const sd = Math.sqrt((du / 0.06) ** 2 + ((sy + 0.24) / 0.08) ** 2);
          if (sd < 1.2) {
            const sm = smoothstep(1.2, 0.25, sd);
            r = lerp(r, 24, sm * 0.65);
            g = lerp(g, 48, sm * 0.65);
            b = lerp(b, 132, sm * 0.65);
          }
          // Bright methane cirrus wisps
          const cirrus = smoothstep(0.68, 0.85, fbm3(sx * 8.0, sy * 20.0, sz * 8.0, 211, 2));
          r = lerp(r, 210, cirrus * 0.55);
          g = lerp(g, 230, cirrus * 0.55);
          b = lerp(b, 255, cirrus * 0.55);
          bump = 126 + cirrus * 14;
          break;
        }
        case 'pluto': {
          const base = fbm3(sx * 2.6, sy * 2.6, sz * 2.6, 83, 3);
          const heart = Math.exp(-(((u - 0.45) * 8) ** 2)) * Math.exp(-(((sy - 0.08) * 6) ** 2));
          r = lerp(108, 198, base);
          g = lerp(74, 166, base);
          b = lerp(58, 140, base);
          r = lerp(r, 234, heart * 0.88);
          g = lerp(g, 224, heart * 0.88);
          b = lerp(b, 212, heart * 0.88);
          bump = 115 + base * 70 - heart * 30;
          break;
        }
        case 'io': {
          const sulf = fbm3(sx * 4.5, sy * 4.5, sz * 4.5, 19, 3);
          const spots = fbm3(sx * 10.0, sy * 10.0, sz * 10.0, 41, 2);
          r = lerp(212, 240, sulf);
          g = lerp(164, 216, sulf);
          b = lerp(52, 92, sulf);
          const caldera = smoothstep(0.68, 0.84, spots);
          r = lerp(r, 64, caldera * 0.8);
          g = lerp(g, 42, caldera * 0.8);
          b = lerp(b, 28, caldera * 0.8);
          bump = 120 + sulf * 55 - caldera * 60;
          break;
        }
        case 'europa':
        case 'enceladus': {
          const ice = fbm3(sx * 3.5, sy * 3.5, sz * 3.5, 17, 3);
          const ridge = Math.abs(Math.sin((sx * 6.5 + sy * 4.2 + ice * 2.2) * Math.PI));
          const cracks = smoothstep(0.08, 0.0, ridge);
          if (kind === 'enceladus') {
            r = lerp(212, 245, ice);
            g = lerp(224, 249, ice);
            b = lerp(236, 255, ice);
            const stripe = sy < -0.55 ? smoothstep(0.12, 0.0, Math.abs(Math.sin(sx * 14 + ice * 2))) : 0;
            r = lerp(r, 128, stripe * 0.7);
            g = lerp(g, 198, stripe * 0.7);
            b = lerp(b, 238, stripe * 0.7);
            bump = 138 - stripe * 60;
          } else {
            r = lerp(188, 228, ice);
            g = lerp(198, 234, ice);
            b = lerp(212, 242, ice);
            r = lerp(r, 138, cracks * 0.68);
            g = lerp(g, 102, cracks * 0.68);
            b = lerp(b, 84, cracks * 0.68);
            bump = 148 - cracks * 64;
          }
          break;
        }
        case 'titan': {
          const haze = fbm3(sx * 2.2, sy * 3.8, sz * 2.2, 71, 3);
          r = lerp(194, 232, haze);
          g = lerp(136, 178, haze);
          b = lerp(62, 98, haze);
          bump = 128;
          break;
        }
        case 'triton': {
          const cant = fbm3(sx * 6.0, sy * 6.0, sz * 6.0, 99, 3);
          r = lerp(176, 222, cant);
          g = lerp(164, 204, cant);
          b = lerp(162, 208, cant);
          bump = 110 + cant * 85;
          break;
        }
        case 'makemake': {
          const frost = fbm3(sx * 3.5, sy * 3.5, sz * 3.5, 131, 3);
          r = lerp(156, 212, frost);
          g = lerp(108, 162, frost);
          b = lerp(84, 132, frost);
          bump = 116 + frost * 60;
          break;
        }
        case 'eris':
        case 'haumea': {
          const frost = fbm3(sx * 4.0, sy * 4.0, sz * 4.0, 141, 2);
          r = lerp(192, 236, frost);
          g = lerp(200, 240, frost);
          b = lerp(212, 246, frost);
          bump = 120 + frost * 45;
          break;
        }
        case 'ceres':
        case 'moon':
        case 'ganymede':
        case 'callisto':
        case 'rhea':
        case 'titania':
        case 'oberon':
        case 'phobos':
        case 'deimos':
        case 'comet':
        default: {
          const seedMap: Record<string, number> = {
            moon: 7, ceres: 13, ganymede: 23, callisto: 33, rhea: 43,
            titania: 53, oberon: 63, phobos: 73, deimos: 83, comet: 93,
          };
          const s = seedMap[kind] ?? 15;
          const m = fbm3(sx * 2.5, sy * 2.5, sz * 2.5, s, 3);
          const cr = fbm3(sx * 10.0, sy * 10.0, sz * 10.0, s + 29, 2);
          const dark = kind === 'callisto' || kind === 'phobos' || kind === 'deimos' || kind === 'comet';
          const baseLo = dark ? 58 : kind === 'rhea' ? 148 : 96;
          const baseHi = dark ? 118 : kind === 'rhea' ? 216 : 182;
          const v = lerp(baseLo, baseHi, m) + (cr - 0.5) * 44;
          r = v * (kind === 'phobos' || kind === 'deimos' ? 1.06 : 1.0);
          g = v * (kind === 'ganymede' ? 0.96 : 0.99);
          b = v * (kind === 'oberon' ? 0.98 : kind === 'phobos' ? 0.9 : 1.0);
          bump = 96 + cr * 116;
          break;
        }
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

  const result: ScientificTextureSet = {
    map: cfgTex(cCanvas, true, anisotropy),
    bumpMap: cfgTex(bCanvas, false, anisotropy),
  };

  if (kind === 'saturn') {
    result.ringMap = buildRingTexture('saturn', anisotropy);
  } else if (kind === 'uranus') {
    result.ringMap = buildRingTexture('uranus', anisotropy);
  }

  cache.set(kind, result);
  return result;
}

function buildRingTexture(type: 'saturn' | 'uranus', anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = 8;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, 8);

  for (let x = 0; x < size; x++) {
    const t = x / (size - 1);
    let r = 212;
    let g = 196;
    let b = 166;
    let a = 0;

    if (type === 'uranus') {
      r = 162;
      g = 212;
      b = 228;
      // 13 delicate narrow dark/icy rings
      const bands = [0.16, 0.24, 0.31, 0.39, 0.48, 0.56, 0.64, 0.72, 0.84, 0.91];
      for (const bp of bands) {
        const d = Math.abs(t - bp);
        if (d < 0.012) a = Math.max(a, (1 - d / 0.012) * 0.44);
      }
      if (t > 0.88 && t < 0.92) a = Math.max(a, 0.55); // bright epsilon ring
    } else {
      const rip = Math.sin(t * 140) * 0.14 + Math.sin(t * 62 + 1.4) * 0.1 + Math.cos(t * 280) * 0.08;
      if (t >= 0.05 && t < 0.24) {
        a = smoothstep(0.05, 0.16, t) * (0.28 + rip * 0.25);
        r = 165; g = 152; b = 132;
      } else if (t >= 0.24 && t < 0.6) {
        a = 0.88 + rip * 0.26;
        r = 228 + rip * 24; g = 212 + rip * 20; b = 180 + rip * 16;
      } else if (t >= 0.6 && t < 0.675) {
        a = 0.05; // Cassini Division
      } else if (t >= 0.675 && t < 0.92) {
        const encke = t > 0.84 && t < 0.858 ? 0.06 : 1;
        a = (0.62 + rip * 0.2) * encke * (1 - smoothstep(0.88, 0.92, t) * 0.35);
        r = 202; g = 192; b = 172;
      } else if (t >= 0.94 && t < 0.96) {
        a = 0.22; // F ring
      }
    }

    const ai = Math.max(0, Math.min(255, (a * 255) | 0));
    const ri = Math.max(0, Math.min(255, r | 0));
    const gi = Math.max(0, Math.min(255, g | 0));
    const bi = Math.max(0, Math.min(255, b | 0));
    for (let y = 0; y < 8; y++) {
      const idx = (y * size + x) * 4;
      img.data[idx] = ri;
      img.data[idx + 1] = gi;
      img.data[idx + 2] = bi;
      img.data[idx + 3] = ai;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function disposeScientificTextures(): void {
  cache.forEach((s) => {
    s.map.dispose();
    s.bumpMap?.dispose();
    s.roughnessMap?.dispose();
    s.cloudsMap?.dispose();
    s.lightsMap?.dispose();
    s.ringMap?.dispose();
  });
  cache.clear();
}
