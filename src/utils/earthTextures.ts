import * as THREE from 'three';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, GeoJsonProperties, Geometry } from 'geojson';
import countriesAtlasRaw from 'world-atlas/countries-110m.json';
import { CITY_LIGHT_HUBS, REFERENCE_CIRCLES } from '@/src/data/earthGeographyData';

/**
 * Generates geographically accurate equirectangular Earth textures from the
 * bundled public-domain Natural Earth 1:110m TopoJSON dataset (`world-atlas`).
 * ZERO external network fetches, ZERO CORS issues, 100% genuine continents,
 * islands, and political boundaries aligned to Three.js SphereGeometry UV mapping.
 */

export interface EarthTextureBundle {
  dayMap: THREE.CanvasTexture;
  elevationMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  cloudsMap: THREE.CanvasTexture;
  lightsMap: THREE.CanvasTexture;
  politicalMap: THREE.CanvasTexture;
  gridMap: THREE.CanvasTexture;
}

const earthCache = new Map<number, EarthTextureBundle>();

let cachedCountries: FeatureCollection<Geometry, GeoJsonProperties> | null = null;
function getCountriesGeoJson(): FeatureCollection<Geometry, GeoJsonProperties> {
  if (cachedCountries) return cachedCountries;
  const topo = countriesAtlasRaw as unknown as Topology<{ countries: GeometryCollection }>;
  cachedCountries = feature(topo, topo.objects.countries) as FeatureCollection<Geometry, GeoJsonProperties>;
  return cachedCountries;
}

function projectLonLat(lon: number, lat: number, width: number, height: number): [number, number] {
  // Matches Three.js SphereGeometry default equirectangular UV mapping:
  // u = 0 -> lon = -180°, u = 0.5 -> lon = 0° (Prime Meridian), u = 1 -> lon = +180°
  const x = ((lon + 180) / 360) * width;
  const y = ((90 - lat) / 180) * height;
  return [x, y];
}

function traceRingPath(path: Path2D, ring: number[][], width: number, height: number) {
  if (ring.length === 0) return;
  let prevLon = ring[0][0];
  const [sx, sy] = projectLonLat(prevLon, ring[0][1], width, height);
  path.moveTo(sx, sy);

  for (let i = 1; i < ring.length; i++) {
    const lon = ring[i][0];
    const lat = ring[i][1];
    const [px, py] = projectLonLat(lon, lat, width, height);
    if (Math.abs(lon - prevLon) > 180) {
      path.moveTo(px, py);
    } else {
      path.lineTo(px, py);
    }
    prevLon = lon;
  }
}

const landPathCache = new Map<number, Path2D>();
function getCountriesLandPath(w: number, h: number): Path2D {
  const existing = landPathCache.get(w);
  if (existing) return existing;
  const path = new Path2D();
  const countries = getCountriesGeoJson();
  for (const f of countries.features) {
    const geom = f.geometry;
    if (!geom) continue;
    if (geom.type === 'Polygon') {
      for (const ring of geom.coordinates) traceRingPath(path, ring, w, h);
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates) {
        for (const ring of poly) traceRingPath(path, ring, w, h);
      }
    }
  }
  landPathCache.set(w, path);
  return path;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function toTexture(canvas: HTMLCanvasElement, isColor: boolean, anisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function buildDayCanvas(w: number, h: number, landPath: Path2D): HTMLCanvasElement {
  const [dayCanvas, dCtx] = makeCanvas(w, h);
  const oceanGrad = dCtx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0.0, '#102849');
  oceanGrad.addColorStop(0.18, '#0B2447');
  oceanGrad.addColorStop(0.5, '#092B5A');
  oceanGrad.addColorStop(0.82, '#0B2447');
  oceanGrad.addColorStop(1.0, '#173255');
  dCtx.fillStyle = oceanGrad;
  dCtx.fillRect(0, 0, w, h);

  dCtx.save();
  dCtx.strokeStyle = 'rgba(46, 134, 186, 0.42)';
  dCtx.lineWidth = w >= 1024 ? 6 : 4;
  dCtx.stroke(landPath);
  dCtx.strokeStyle = 'rgba(72, 168, 214, 0.25)';
  dCtx.lineWidth = w >= 1024 ? 13 : 8;
  dCtx.stroke(landPath);
  dCtx.restore();

  const landGrad = dCtx.createLinearGradient(0, 0, 0, h);
  landGrad.addColorStop(0.0, '#DCE6F2');
  landGrad.addColorStop(0.11, '#B8C9CE');
  landGrad.addColorStop(0.22, '#3C5F47');
  landGrad.addColorStop(0.32, '#536E48');
  landGrad.addColorStop(0.41, '#A48D64');
  landGrad.addColorStop(0.5, '#2A5B36');
  landGrad.addColorStop(0.61, '#8D7B55');
  landGrad.addColorStop(0.73, '#4B6746');
  landGrad.addColorStop(0.84, '#BAC8D4');
  landGrad.addColorStop(0.89, '#E2EAF2');
  landGrad.addColorStop(1.0, '#EEF4FA');

  dCtx.save();
  dCtx.fillStyle = landGrad;
  dCtx.fill(landPath, 'evenodd');
  dCtx.clip(landPath, 'evenodd');

  const stampBiome = (lon: number, lat: number, rxDeg: number, ryDeg: number, color: string) => {
    const [cx, cy] = projectLonLat(lon, lat, w, h);
    const rx = (rxDeg / 360) * w;
    const ry = (ryDeg / 180) * h;
    const rg = dCtx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    dCtx.save();
    dCtx.translate(cx, cy);
    dCtx.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
    dCtx.fillStyle = rg;
    dCtx.beginPath();
    dCtx.arc(0, 0, Math.max(rx, ry), 0, Math.PI * 2);
    dCtx.fill();
    dCtx.restore();
  };

  stampBiome(13, 23, 30, 11, 'rgba(196, 165, 115, 0.88)');
  stampBiome(46, 23, 14, 9, 'rgba(192, 160, 110, 0.86)');
  stampBiome(104, 42, 18, 7, 'rgba(176, 152, 112, 0.72)');
  stampBiome(133, -25, 18, 9, 'rgba(182, 118, 78, 0.78)');
  stampBiome(-112, 34, 12, 8, 'rgba(172, 142, 102, 0.65)');
  stampBiome(18, -24, 9, 8, 'rgba(178, 146, 104, 0.65)');
  stampBiome(-62, -4, 18, 11, 'rgba(26, 78, 42, 0.82)');
  stampBiome(22, 0, 14, 9, 'rgba(28, 78, 44, 0.78)');
  stampBiome(112, 2, 22, 9, 'rgba(28, 76, 44, 0.7)');
  stampBiome(88, 32, 18, 7, 'rgba(168, 164, 160, 0.78)');
  stampBiome(-70, -22, 6, 24, 'rgba(156, 148, 140, 0.72)');
  stampBiome(-111, 45, 8, 16, 'rgba(152, 148, 142, 0.65)');
  stampBiome(10, 46.5, 8, 3.5, 'rgba(198, 204, 212, 0.75)');
  stampBiome(-42, 73, 18, 12, 'rgba(232, 240, 248, 0.94)');
  dCtx.fillStyle = 'rgba(228, 238, 248, 0.92)';
  dCtx.fillRect(0, h * 0.88, w, h * 0.12);
  dCtx.restore();

  dCtx.strokeStyle = 'rgba(14, 34, 58, 0.42)';
  dCtx.lineWidth = w >= 1024 ? 0.9 : 0.7;
  dCtx.stroke(landPath);
  return dayCanvas;
}

function buildElevCanvas(w: number, h: number, landPath: Path2D): HTMLCanvasElement {
  const [elevCanvas, eCtx] = makeCanvas(w, h);
  eCtx.fillStyle = '#071B3D';
  eCtx.fillRect(0, 0, w, h);

  eCtx.strokeStyle = 'rgba(54, 130, 198, 0.35)';
  eCtx.lineWidth = w >= 1024 ? 8 : 5;
  eCtx.beginPath();
  const [mar1x, mar1y] = projectLonLat(-30, 62, w, h);
  const [mar2x, mar2y] = projectLonLat(-40, 12, w, h);
  const [mar3x, mar3y] = projectLonLat(-14, -42, w, h);
  eCtx.moveTo(mar1x, mar1y);
  eCtx.quadraticCurveTo(mar2x, mar2y, mar3x, mar3y);
  eCtx.stroke();

  eCtx.strokeStyle = 'rgba(56, 178, 218, 0.55)';
  eCtx.lineWidth = w >= 1024 ? 9 : 6;
  eCtx.stroke(landPath);

  eCtx.save();
  eCtx.fillStyle = '#2B7D56';
  eCtx.fill(landPath, 'evenodd');
  eCtx.clip(landPath, 'evenodd');

  const stampElev = (lon: number, lat: number, rxDeg: number, ryDeg: number, color: string) => {
    const [cx, cy] = projectLonLat(lon, lat, w, h);
    const rx = (rxDeg / 360) * w;
    const ry = (ryDeg / 180) * h;
    const rg = eCtx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    eCtx.save();
    eCtx.translate(cx, cy);
    eCtx.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
    eCtx.fillStyle = rg;
    eCtx.beginPath();
    eCtx.arc(0, 0, Math.max(rx, ry), 0, Math.PI * 2);
    eCtx.fill();
    eCtx.restore();
  };
  stampElev(88, 32, 16, 7, 'rgba(242, 245, 250, 0.95)');
  stampElev(88, 32, 24, 12, 'rgba(176, 114, 62, 0.85)');
  stampElev(-70, -22, 5, 25, 'rgba(218, 170, 120, 0.9)');
  stampElev(-111, 45, 9, 18, 'rgba(182, 128, 72, 0.85)');
  stampElev(10, 46.5, 9, 4, 'rgba(220, 210, 195, 0.85)');
  stampElev(20, 20, 32, 16, 'rgba(148, 166, 86, 0.55)');
  stampElev(134, -25, 18, 10, 'rgba(154, 168, 88, 0.5)');
  eCtx.fillStyle = 'rgba(225, 238, 248, 0.85)';
  eCtx.fillRect(0, h * 0.89, w, h * 0.11);
  eCtx.restore();
  return elevCanvas;
}

function buildBumpAndRoughCanvases(
  w: number,
  h: number,
  landPath: Path2D,
): [HTMLCanvasElement, HTMLCanvasElement] {
  const [bumpCanvas, bCtx] = makeCanvas(w, h);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#909090';
  bCtx.fill(landPath, 'evenodd');
  bCtx.save();
  bCtx.clip(landPath, 'evenodd');
  const stampBump = (lon: number, lat: number, rxDeg: number, ryDeg: number) => {
    const [cx, cy] = projectLonLat(lon, lat, w, h);
    const rx = (rxDeg / 360) * w;
    const ry = (ryDeg / 180) * h;
    const rg = bCtx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
    rg.addColorStop(0, 'rgba(255,255,255,0.92)');
    rg.addColorStop(1, 'rgba(144,144,144,0)');
    bCtx.save();
    bCtx.translate(cx, cy);
    bCtx.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
    bCtx.fillStyle = rg;
    bCtx.beginPath();
    bCtx.arc(0, 0, Math.max(rx, ry), 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  };
  stampBump(88, 32, 16, 7);
  stampBump(-70, -22, 6, 26);
  stampBump(-111, 45, 8, 17);
  stampBump(10, 46.5, 8, 4);
  bCtx.restore();

  const [roughCanvas, rCtx] = makeCanvas(w, h);
  rCtx.fillStyle = '#4A4A4A';
  rCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#DEDEDE';
  rCtx.fill(landPath, 'evenodd');
  return [bumpCanvas, roughCanvas];
}

function buildLightsAndOverlaysCanvases(
  w: number,
  h: number,
  landPath: Path2D,
): [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement] {
  const [lightsCanvas, lCtx] = makeCanvas(w, h);
  lCtx.fillStyle = '#000000';
  lCtx.fillRect(0, 0, w, h);

  let lcg = 48271;
  const rand = () => {
    lcg = (lcg * 16807) % 2147483647;
    return (lcg - 1) / 2147483646;
  };
  for (const hub of CITY_LIGHT_HUBS) {
    const [cx, cy] = projectLonLat(hub.lon, hub.lat, w, h);
    const rad = Math.max(2.5, (hub.spreadDeg / 360) * w * 1.15);
    const rg = lCtx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    rg.addColorStop(0, `rgba(255, 226, 168, ${Math.min(1, hub.intensity)})`);
    rg.addColorStop(0.35, `rgba(255, 190, 112, ${hub.intensity * 0.55})`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    lCtx.fillStyle = rg;
    lCtx.beginPath();
    lCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    lCtx.fill();

    const dots = Math.floor(hub.intensity * 10);
    for (let i = 0; i < dots; i++) {
      const dx = (rand() - 0.5) * rad * 2.1;
      const dy = (rand() - 0.5) * rad * 1.6;
      lCtx.fillStyle = `rgba(255, 232, 185, ${0.4 + rand() * 0.5})`;
      lCtx.fillRect(cx + dx, cy + dy, w >= 1024 ? 1.5 : 1, w >= 1024 ? 1.5 : 1);
    }
  }

  const [polCanvas, pCtx] = makeCanvas(w, h);
  pCtx.clearRect(0, 0, w, h);
  pCtx.strokeStyle = 'rgba(130, 220, 255, 0.72)';
  pCtx.lineWidth = w >= 1024 ? 1.05 : 0.85;
  pCtx.stroke(landPath);

  const [gridCanvas, gCtx] = makeCanvas(w, h);
  gCtx.clearRect(0, 0, w, h);
  for (let lon = -180; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * w;
    gCtx.beginPath();
    gCtx.strokeStyle = lon === 0 ? 'rgba(85, 199, 255, 0.72)' : 'rgba(135, 200, 255, 0.26)';
    gCtx.lineWidth = lon === 0 ? 1.5 : 0.8;
    gCtx.moveTo(x, 0);
    gCtx.lineTo(x, h);
    gCtx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * h;
    gCtx.beginPath();
    gCtx.strokeStyle = 'rgba(135, 200, 255, 0.24)';
    gCtx.lineWidth = 0.8;
    gCtx.moveTo(0, y);
    gCtx.lineTo(w, y);
    gCtx.stroke();
  }
  for (const rc of REFERENCE_CIRCLES) {
    const y = ((90 - rc.lat) / 180) * h;
    gCtx.beginPath();
    gCtx.strokeStyle = rc.color;
    gCtx.globalAlpha = rc.lat === 0 ? 0.8 : 0.55;
    gCtx.lineWidth = rc.lat === 0 ? 1.6 : 1.05;
    if (rc.lat !== 0) gCtx.setLineDash([6, 4]);
    gCtx.moveTo(0, y);
    gCtx.lineTo(w, y);
    gCtx.stroke();
    gCtx.setLineDash([]);
    gCtx.globalAlpha = 1;
  }

  const [cloudCanvas, clCtx] = makeCanvas(w, h);
  clCtx.clearRect(0, 0, w, h);
  let clSeed = 918273;
  const cr = () => {
    clSeed = (clSeed * 16807) % 2147483647;
    return (clSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 190; i++) {
    const cx = cr() * w;
    const latBand = cr() < 0.35 ? 0.5 + (cr() - 0.5) * 0.16 : cr();
    const cy = latBand * h;
    const rx = (22 + cr() * 68) * (w / 1024);
    const ry = (7 + cr() * 19) * (w / 1024);
    const rg = clCtx.createRadialGradient(0, 0, 0, 0, 0, rx);
    const op = 0.12 + cr() * 0.28;
    rg.addColorStop(0, `rgba(240, 246, 255, ${op})`);
    rg.addColorStop(0.55, `rgba(225, 236, 250, ${op * 0.5})`);
    rg.addColorStop(1, 'rgba(225, 236, 250, 0)');

    clCtx.save();
    clCtx.translate(cx, cy);
    clCtx.rotate((cr() - 0.5) * 0.35);
    clCtx.scale(1, ry / rx);
    clCtx.fillStyle = rg;
    clCtx.beginPath();
    clCtx.arc(0, 0, rx, 0, Math.PI * 2);
    clCtx.fill();
    clCtx.restore();
  }
  return [lightsCanvas, polCanvas, gridCanvas, cloudCanvas];
}

export function getEarthTextures(width = 1024, anisotropy = 4): EarthTextureBundle {
  const w = width >= 1024 ? 1024 : 512;
  const cached = earthCache.get(w);
  if (cached) return cached;

  const h = Math.floor(w / 2);
  const landPath = getCountriesLandPath(w, h);
  const dayCanvas = buildDayCanvas(w, h, landPath);
  const elevCanvas = buildElevCanvas(w, h, landPath);
  const [bumpCanvas, roughCanvas] = buildBumpAndRoughCanvases(w, h, landPath);
  const [lightsCanvas, polCanvas, gridCanvas, cloudCanvas] = buildLightsAndOverlaysCanvases(w, h, landPath);

  const bundle: EarthTextureBundle = {
    dayMap: toTexture(dayCanvas, true, anisotropy),
    elevationMap: toTexture(elevCanvas, true, anisotropy),
    bumpMap: toTexture(bumpCanvas, false, anisotropy),
    roughnessMap: toTexture(roughCanvas, false, anisotropy),
    cloudsMap: toTexture(cloudCanvas, true, anisotropy),
    lightsMap: toTexture(lightsCanvas, true, anisotropy),
    politicalMap: toTexture(polCanvas, true, anisotropy),
    gridMap: toTexture(gridCanvas, true, anisotropy),
  };

  earthCache.set(w, bundle);
  return bundle;
}

const nextAnimationFrame = () =>
  new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

/** Builds & caches Earth textures across tiny per-frame yields so animation stays locked at 60 FPS. */
export async function prewarmEarthTexturesAsync(width = 512, anisotropy = 1): Promise<EarthTextureBundle> {
  const w = width >= 1024 ? 1024 : 512;
  const cached = earthCache.get(w);
  if (cached) return cached;

  const h = Math.floor(w / 2);
  const landPath = getCountriesLandPath(w, h);
  await nextAnimationFrame();
  if (earthCache.has(w)) return earthCache.get(w)!;

  const dayCanvas = buildDayCanvas(w, h, landPath);
  await nextAnimationFrame();
  if (earthCache.has(w)) return earthCache.get(w)!;

  const elevCanvas = buildElevCanvas(w, h, landPath);
  await nextAnimationFrame();
  if (earthCache.has(w)) return earthCache.get(w)!;

  const [bumpCanvas, roughCanvas] = buildBumpAndRoughCanvases(w, h, landPath);
  await nextAnimationFrame();
  if (earthCache.has(w)) return earthCache.get(w)!;

  const [lightsCanvas, polCanvas, gridCanvas, cloudCanvas] = buildLightsAndOverlaysCanvases(w, h, landPath);
  if (earthCache.has(w)) return earthCache.get(w)!;

  const bundle: EarthTextureBundle = {
    dayMap: toTexture(dayCanvas, true, anisotropy),
    elevationMap: toTexture(elevCanvas, true, anisotropy),
    bumpMap: toTexture(bumpCanvas, false, anisotropy),
    roughnessMap: toTexture(roughCanvas, false, anisotropy),
    cloudsMap: toTexture(cloudCanvas, true, anisotropy),
    lightsMap: toTexture(lightsCanvas, true, anisotropy),
    politicalMap: toTexture(polCanvas, true, anisotropy),
    gridMap: toTexture(gridCanvas, true, anisotropy),
  };

  earthCache.set(w, bundle);
  return bundle;
}

export function disposeEarthTextures(): void {
  earthCache.forEach((b) => {
    b.dayMap.dispose();
    b.elevationMap.dispose();
    b.bumpMap.dispose();
    b.roughnessMap.dispose();
    b.cloudsMap.dispose();
    b.lightsMap.dispose();
    b.politicalMap.dispose();
    b.gridMap.dispose();
  });
  earthCache.clear();
}
