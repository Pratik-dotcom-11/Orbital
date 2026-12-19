import * as THREE from 'three';
import type { BodyKind } from '@/src/data/celestialData';

/**
 * Deterministic 3D spherical procedural texture generator.
 * Sampling noise in 3D Cartesian space (sin/cos lat-lon) eliminates
 * longitudinal seams and minimizes polar pinching on spheres.
 */

function hash3(x: number, y: number, z: number, seed: number): number {
  let n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.19) * 43758.5453123;
  return n - Math.floor(n);
}

function fade(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function noise3(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const fz = fade(z - iz);

  const c000 = hash3(ix, iy, iz, seed);
  const c100 = hash3(ix + 1, iy, iz, seed);
  const c010 = hash3(ix, iy + 1, iz, seed);
  const c110 = hash3(ix + 1, iy + 1, iz, seed);
  const c001 = hash3(ix, iy, iz + 1, seed);
  const c101 = hash3(ix + 1, iy, iz + 1, seed);
  const c011 = hash3(ix, iy + 1, iz + 1, seed);
  const c111 = hash3(ix + 1, iy + 1, iz + 1, seed);

  const x00 = lerp(c000, c100, fx);
  const x10 = lerp(c010, c110, fx);
  const x01 = lerp(c001, c101, fx);
  const x11 = lerp(c011, c111, fx);

  return lerp(lerp(x00, x10, fy), lerp(x01, x11, fy), fz);
}

function fbm3(x: number, y: number, z: number, seed: number, octaves = 5): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise3(x * freq, y * freq, z * freq, seed + i * 7.3);
    freq *= 2.04;
    amp *= 0.5;
  }
  return value;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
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
  const key = `${kind}_${baseWidth}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const width = baseWidth;
  const height = Math.floor(baseWidth / 2);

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

  // Pre-generate deterministic crater list for Mars / Moon
  const craters: Array<{ x: number; y: number; z: number; r: number; depth: number }> = [];
  if (kind === 'moon' || kind === 'mars') {
    const count = kind === 'moon' ? 68 : 28;
    for (let i = 0; i < count; i++) {
      const u = hash3(i, 1, 2, kind === 'moon' ? 42 : 91);
      const v = hash3(i, 3, 4, kind === 'moon' ? 42 : 91);
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      craters.push({
        x: Math.sin(phi) * Math.cos(theta),
        y: Math.cos(phi),
        z: Math.sin(phi) * Math.sin(theta),
        r: kind === 'moon' ? 0.045 + hash3(i, 5, 6, 42) * 0.19 : 0.04 + hash3(i, 5, 6, 91) * 0.14,
        depth: 0.4 + hash3(i, 7, 8, 42) * 0.5,
      });
    }
  }

  const cData = cImg.data;
  const bData = bImg.data;
  const rData = rImg?.data;
  const lData = lImg?.data;
  const clData = clImg?.data;

  for (let py = 0; py < height; py++) {
    const v = py / (height - 1);
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const absLat = Math.abs(cosPhi);

    for (let px = 0; px < width; px++) {
      const u = px / width;
      const theta = u * Math.PI * 2;
      const sx = sinPhi * Math.cos(theta);
      const sy = cosPhi;
      const sz = sinPhi * Math.sin(theta);
      const idx = (py * width + px) * 4;

      let r = 0;
      let g = 0;
      let b = 0;
      let bump = 128;

      if (kind === 'earth') {
        const warp = fbm3(sx * 1.4, sy * 1.4, sz * 1.4, 3.1, 3) * 0.65;
        const cont = fbm3(sx * 2.1 + warp, sy * 2.1 - warp * 0.5, sz * 2.1 + warp * 0.3, 11.4, 5);
        const detail = fbm3(sx * 8.0, sy * 8.0, sz * 8.0, 29.7, 3);
        const elev = cont * 0.85 + detail * 0.15;
        const seaLevel = 0.505;
        const polarIce = smoothstep(0.76, 0.91, absLat + (detail - 0.5) * 0.12);

        if (elev < seaLevel) {
          // Deep to shallow ocean gradient
          const depthT = smoothstep(seaLevel - 0.24, seaLevel, elev);
          r = lerp(5, 19, depthT);
          g = lerp(18, 66, depthT);
          b = lerp(52, 118, depthT);
          bump = 112 + depthT * 8;
          if (rData) {
            rData[idx] = rData[idx + 1] = rData[idx + 2] = 68; // glossy ocean
            rData[idx + 3] = 255;
          }
          if (lData) {
            lData[idx] = lData[idx + 1] = lData[idx + 2] = 0;
            lData[idx + 3] = 255;
          }
        } else {
          // Continental land biomes: forest, arid desert belt, alpine peaks
          const landH = smoothstep(seaLevel, 0.82, elev);
          const moisture = fbm3(sx * 3.1 + 4.0, sy * 3.1, sz * 3.1 - 2.0, 61.2, 4);
          const aridBelt = smoothstep(0.08, 0.28, absLat) * (1 - smoothstep(0.45, 0.65, absLat));
          const desert = smoothstep(0.42, 0.72, aridBelt + (0.5 - moisture) * 0.6);

          // Lush dark forest base
          let lr = lerp(24, 58, moisture * 0.5 + landH * 0.4);
          let lg = lerp(58, 92, moisture * 0.65);
          let lb = lerp(34, 48, landH * 0.35);

          // Blend warm desert ochre
          lr = lerp(lr, 168, desert * 0.82);
          lg = lerp(lg, 144, desert * 0.82);
          lb = lerp(lb, 102, desert * 0.82);

          // Mountain rock & snow crests
          const mountain = smoothstep(0.56, 0.88, landH);
          lr = lerp(lr, 128, mountain);
          lg = lerp(lg, 122, mountain);
          lb = lerp(lb, 118, mountain);

          const snowPeak = smoothstep(0.82, 0.96, landH);
          lr = lerp(lr, 224, snowPeak);
          lg = lerp(lg, 232, snowPeak);
          lb = lerp(lb, 240, snowPeak);

          r = lr;
          g = lg;
          b = lb;
          bump = 128 + landH * 110;

          if (rData) {
            rData[idx] = rData[idx + 1] = rData[idx + 2] = 212; // matte land
            rData[idx + 3] = 255;
          }

          // Subtle coastal & temperate night-side city lights
          if (lData) {
            const coastProx = 1 - smoothstep(0.0, 0.26, landH);
            const popBand = 1 - smoothstep(0.55, 0.82, absLat);
            const cluster = fbm3(sx * 16.0, sy * 16.0, sz * 16.0, 105.4, 3);
            const spark = hash3(px, py, 1, 77);
            const cityVal =
              smoothstep(0.56, 0.78, cluster + coastProx * 0.16) *
              popBand *
              (0.45 + 0.55 * spark);
            const intensity = Math.max(0, Math.min(255, Math.floor(cityVal * 255)));
            lData[idx] = intensity;
            lData[idx + 1] = Math.floor(intensity * 0.84);
            lData[idx + 2] = Math.floor(intensity * 0.56);
            lData[idx + 3] = 255;
          }
        }

        // Polar ice caps
        r = lerp(r, 222, polarIce);
        g = lerp(g, 232, polarIce);
        b = lerp(b, 244, polarIce);
        if (polarIce > 0.5 && rData) {
          rData[idx] = rData[idx + 1] = rData[idx + 2] = 175;
        }

        // Cloud layer
        if (clData) {
          const cWarp = fbm3(sx * 2.2, sy * 2.6, sz * 2.2, 88.1, 3) * 0.85;
          const swirl = fbm3(
            sx * 3.8 + cWarp,
            sy * 5.2 - cWarp * 0.35,
            sz * 3.8 + cWarp * 0.6,
            41.9,
            5,
          );
          const alpha = smoothstep(0.48, 0.78, swirl) * 0.88;
          clData[idx] = 232;
          clData[idx + 1] = 240;
          clData[idx + 2] = 250;
          clData[idx + 3] = Math.floor(alpha * 255);
        }
      } else if (kind === 'mars') {
        const macro = fbm3(sx * 2.2, sy * 2.2, sz * 2.2, 17.5, 5);
        const micro = fbm3(sx * 9.0, sy * 9.0, sz * 9.0, 53.2, 3);
        const elev = macro * 0.78 + micro * 0.22;

        // Valles Marineris equatorial scar
        const canyonBand =
          Math.exp(-Math.pow((sy + 0.14) * 14, 2)) *
          Math.exp(-Math.pow((u - 0.36) * 8, 2));
        const canyon = canyonBand * (0.65 + 0.35 * micro);

        // Basalt plains vs oxidized iron dust
        let mr = lerp(110, 198, elev);
        let mg = lerp(52, 108, elev);
        let mb = lerp(36, 70, elev);

        // Dark basaltic maria
        const basalt = smoothstep(0.48, 0.28, elev);
        mr = lerp(mr, 86, basalt * 0.65);
        mg = lerp(mg, 46, basalt * 0.65);
        mb = lerp(mb, 36, basalt * 0.65);

        // Darken canyon floor
        mr = lerp(mr, 64, canyon * 0.72);
        mg = lerp(mg, 32, canyon * 0.72);
        mb = lerp(mb, 26, canyon * 0.72);

        let craterOffset = 0;
        for (let i = 0; i < craters.length; i++) {
          const c = craters[i];
          const dx = sx - c.x;
          const dy = sy - c.y;
          const dz = sz - c.z;
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (d < c.r) {
            const t = d / c.r;
            if (t < 0.78) {
              craterOffset -= (1 - t / 0.78) * 35 * c.depth;
              mr *= 0.94;
              mg *= 0.92;
            } else {
              craterOffset += Math.sin(((t - 0.78) / 0.22) * Math.PI) * 22 * c.depth;
            }
          }
        }

        // Polar ice caps
        const cap = smoothstep(0.84, 0.94, absLat + (micro - 0.5) * 0.08);
        r = lerp(mr, 228, cap);
        g = lerp(mg, 222, cap);
        b = lerp(mb, 214, cap);
        bump = Math.max(0, Math.min(255, 118 + elev * 105 - canyon * 75 + craterOffset));
      } else if (kind === 'gas-giant') {
        const turb = fbm3(sx * 4.2, sy * 9.0, sz * 4.2, 22.8, 4);
        const fine = fbm3(sx * 10.0, sy * 22.0, sz * 10.0, 71.3, 3);
        const latWarp = sy + (turb - 0.5) * 0.14 + (fine - 0.5) * 0.04;

        const bandA = Math.sin(latWarp * 24.0) * 0.5 + 0.5;
        const bandB = Math.cos(latWarp * 11.5 + 1.1) * 0.5 + 0.5;
        const mixVal = bandA * 0.62 + bandB * 0.38;

        // Creamy belts, ochre zones, rust-umber bands
        let jr = lerp(142, 226, mixVal);
        let jg = lerp(104, 202, mixVal);
        let jb = lerp(76, 170, mixVal);

        const darkBelt = smoothstep(0.68, 0.9, Math.sin(latWarp * 18.0 + 0.6) * 0.5 + 0.5);
        jr = lerp(jr, 128, darkBelt * 0.55);
        jg = lerp(jg, 78, darkBelt * 0.55);
        jb = lerp(jb, 56, darkBelt * 0.55);

        // Cool muted polar haze
        const poleHaze = smoothstep(0.68, 0.96, absLat);
        jr = lerp(jr, 112, poleHaze * 0.6);
        jg = lerp(jg, 108, poleHaze * 0.6);
        jb = lerp(jb, 114, poleHaze * 0.6);

        // Great Red Spot anticyclonic oval
        const spotLat = -0.34;
        const spotLon = 0.28;
        let du = Math.abs(u - spotLon);
        if (du > 0.5) du = 1 - du;
        const dy = sy - spotLat;
        const spotDist = Math.sqrt(Math.pow(du / 0.068, 2) + Math.pow(dy / 0.095, 2));
        if (spotDist < 1.35) {
          const spotMask = smoothstep(1.32, 0.28, spotDist);
          const swirlRing = Math.sin(spotDist * 9.5 + fine * 3.0) * 0.5 + 0.5;
          jr = lerp(jr, lerp(188, 152, swirlRing), spotMask * 0.88);
          jg = lerp(jg, lerp(84, 58, swirlRing), spotMask * 0.88);
          jb = lerp(jb, lerp(62, 42, swirlRing), spotMask * 0.88);
        }

        r = jr;
        g = jg;
        b = jb;
        bump = 122 + (turb - 0.5) * 28 + (bandA - 0.5) * 18;
      } else if (kind === 'ringed') {
        // Saturn: silky pale champagne, ochre, and subtle slate polar bands
        const turb = fbm3(sx * 3.2, sy * 10.0, sz * 3.2, 64.1, 4);
        const fine = fbm3(sx * 8.0, sy * 18.0, sz * 8.0, 91.6, 2);
        const lat = sy + (turb - 0.5) * 0.045 + (fine - 0.5) * 0.015;
        const wave1 = Math.sin(lat * 20.0) * 0.5 + 0.5;
        const wave2 = Math.cos(lat * 9.0 + 0.4) * 0.5 + 0.5;
        const t = wave1 * 0.5 + wave2 * 0.5;

        let sr = lerp(176, 226, t);
        let sg = lerp(156, 206, t);
        let sb = lerp(122, 166, t);

        const polarCool = smoothstep(0.66, 0.96, absLat);
        sr = lerp(sr, 128, polarCool * 0.5);
        sg = lerp(sg, 134, polarCool * 0.5);
        sb = lerp(sb, 126, polarCool * 0.5);

        r = sr;
        g = sg;
        b = sb;
        bump = 126 + (wave1 - 0.5) * 12;
      } else if (kind === 'icy') {
        // Europa: luminous fractured ice crust with reddish-brown tectonic lineae
        const base = fbm3(sx * 3.2, sy * 3.2, sz * 3.2, 13.7, 4);
        const ridge1 = Math.abs(Math.sin((sx * 6.5 + sy * 4.2 + base * 2.2) * Math.PI));
        const ridge2 = Math.abs(Math.sin((sz * 7.1 - sy * 5.8 + base * 2.8) * Math.PI));
        const crack1 = smoothstep(0.085, 0.0, ridge1);
        const crack2 = smoothstep(0.065, 0.0, ridge2);
        const cracks = Math.min(1, crack1 + crack2 * 0.78);

        let ir = lerp(178, 222, base);
        let ig = lerp(196, 232, base);
        let ib = lerp(212, 244, base);

        // Hydrated salt / rust-amber tectonic streaks
        ir = lerp(ir, 138, cracks * 0.68);
        ig = lerp(ig, 102, cracks * 0.68);
        ib = lerp(ib, 86, cracks * 0.68);

        // Slight icy azure polar tint
        const icyTint = smoothstep(0.55, 0.96, absLat);
        ir = lerp(ir, 164, icyTint * 0.35);
        ig = lerp(ig, 206, icyTint * 0.35);
        ib = lerp(ib, 232, icyTint * 0.35);

        r = ir;
        g = ig;
        b = ib;
        bump = 148 - cracks * 64 + (base - 0.5) * 28;
      } else if (kind === 'moon') {
        // Luna: basaltic maria plains + bright highland regolith + crisp craters
        const maria = fbm3(sx * 2.1, sy * 2.1, sz * 2.1, 7.2, 5);
        const regolith = fbm3(sx * 11.0, sy * 11.0, sz * 11.0, 31.4, 4);
        const isMaria = smoothstep(0.46, 0.34, maria);

        let lr = lerp(172, 92, isMaria) + (regolith - 0.5) * 32;
        let lg = lerp(174, 94, isMaria) + (regolith - 0.5) * 32;
        let lb = lerp(178, 98, isMaria) + (regolith - 0.5) * 30;

        let craterOffset = 0;
        for (let i = 0; i < craters.length; i++) {
          const c = craters[i];
          const dx = sx - c.x;
          const dy = sy - c.y;
          const dz = sz - c.z;
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (d < c.r) {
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
        bump = Math.max(0, Math.min(255, 130 + (regolith - 0.5) * 45 + craterOffset));
      }

      cData[idx] = Math.max(0, Math.min(255, Math.floor(r)));
      cData[idx + 1] = Math.max(0, Math.min(255, Math.floor(g)));
      cData[idx + 2] = Math.max(0, Math.min(255, Math.floor(b)));
      cData[idx + 3] = 255;

      const bv = Math.max(0, Math.min(255, Math.floor(bump)));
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
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, 32);

  for (let x = 0; x < size; x++) {
    const t = x / (size - 1); // 0 inner, 1 outer
    let alpha = 0;
    let r = 212;
    let g = 196;
    let b = 166;

    const ripple =
      Math.sin(t * 140) * 0.14 +
      Math.sin(t * 62 + 1.4) * 0.1 +
      Math.cos(t * 280) * 0.08;

    // C Ring (inner faint translucent ring)
    if (t >= 0.05 && t < 0.24) {
      const f = smoothstep(0.05, 0.16, t);
      alpha = f * (0.28 + ripple * 0.25);
      r = 165;
      g = 152;
      b = 132;
    }
    // B Ring (bright dense main ring)
    else if (t >= 0.24 && t < 0.6) {
      alpha = 0.86 + ripple * 0.28;
      r = 226 + ripple * 28;
      g = 210 + ripple * 24;
      b = 178 + ripple * 20;
    }
    // Cassini Division (sharp dark gap)
    else if (t >= 0.6 && t < 0.675) {
      alpha = 0.06;
    }
    // A Ring (outer medium ring with Encke gap)
    else if (t >= 0.675 && t < 0.92) {
      const encke = t > 0.84 && t < 0.858 ? 0.08 : 1;
      alpha = (0.58 + ripple * 0.2) * encke * (1 - smoothstep(0.88, 0.92, t) * 0.35);
      r = 200;
      g = 190;
      b = 170;
    }
    // Faint F Ring
    else if (t >= 0.94 && t < 0.96) {
      alpha = 0.22;
    }

    alpha = Math.max(0, Math.min(1, alpha));
    for (let y = 0; y < 32; y++) {
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.max(0, Math.min(255, Math.floor(r)));
      img.data[idx + 1] = Math.max(0, Math.min(255, Math.floor(g)));
      img.data[idx + 2] = Math.max(0, Math.min(255, Math.floor(b)));
      img.data[idx + 3] = Math.floor(alpha * 255);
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

let cachedGlowTex: THREE.CanvasTexture | null = null;
export function getSoftGlowTexture(): THREE.CanvasTexture {
  if (cachedGlowTex) return cachedGlowTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(235,244,255,0.68)');
  grad.addColorStop(0.45, 'rgba(130,180,255,0.2)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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
  if (cachedGlowTex) {
    cachedGlowTex.dispose();
    cachedGlowTex = null;
  }
}
