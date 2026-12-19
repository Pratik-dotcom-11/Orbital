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

function traceRing(ctx: CanvasRenderingContext2D, ring: number[][], width: number, height: number) {
  if (ring.length === 0) return;
  let prevLon = ring[0][0];
  const [sx, sy] = projectLonLat(prevLon, ring[0][1], width, height);
  ctx.moveTo(sx, sy);

  for (let i = 1; i < ring.length; i++) {
    const lon = ring[i][0];
    const lat = ring[i][1];
    const [px, py] = projectLonLat(lon, lat, width, height);
    // Avoid diagonal antimeridian wrap strokes across the entire map
    if (Math.abs(lon - prevLon) > 180) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
    prevLon = lon;
  }
}

function drawGeometry(
  ctx: CanvasRenderingContext2D,
  geom: Geometry | null | undefined,
  width: number,
  height: number,
) {
  if (!geom) return;
  if (geom.type === 'Polygon') {
    for (const ring of geom.coordinates) {
      traceRing(ctx, ring, width, height);
    }
  } else if (geom.type === 'MultiPolygon') {
    for (const poly of geom.coordinates) {
      for (const ring of poly) {
        traceRing(ctx, ring, width, height);
      }
    }
  }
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

export function getEarthTextures(width = 1024, anisotropy = 4): EarthTextureBundle {
  const w = width >= 1024 ? 1024 : 512;
  const cached = earthCache.get(w);
  if (cached) return cached;

  const h = Math.floor(w / 2);
  const countries = getCountriesGeoJson();

  // ---- 1. Natural Satellite Day Map ----
  const [dayCanvas, dCtx] = makeCanvas(w, h);
  // Deep ocean latitude/bathymetry base gradient
  const oceanGrad = dCtx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0.0, '#102849');
  oceanGrad.addColorStop(0.18, '#0B2447');
  oceanGrad.addColorStop(0.5, '#092B5A');
  oceanGrad.addColorStop(0.82, '#0B2447');
  oceanGrad.addColorStop(1.0, '#173255');
  dCtx.fillStyle = oceanGrad;
  dCtx.fillRect(0, 0, w, h);

  // Subtle continental shelf glow beneath coastlines
  dCtx.save();
  dCtx.beginPath();
  for (const f of countries.features) drawGeometry(dCtx, f.geometry, w, h);
  dCtx.strokeStyle = 'rgba(46, 134, 186, 0.42)';
  dCtx.lineWidth = w >= 1024 ? 6 : 4;
  dCtx.stroke();
  dCtx.strokeStyle = 'rgba(72, 168, 214, 0.25)';
  dCtx.lineWidth = w >= 1024 ? 13 : 8;
  dCtx.stroke();
  dCtx.restore();

  // Land base fill with realistic biome latitude gradient
  const landGrad = dCtx.createLinearGradient(0, 0, 0, h);
  landGrad.addColorStop(0.0, '#DCE6F2'); // Arctic ice
  landGrad.addColorStop(0.11, '#B8C9CE'); // High Arctic / Greenland
  landGrad.addColorStop(0.22, '#3C5F47'); // Boreal forests
  landGrad.addColorStop(0.32, '#536E48'); // Temperate zones
  landGrad.addColorStop(0.41, '#A48D64'); // Northern arid/desert belt
  landGrad.addColorStop(0.5, '#2A5B36');  // Equatorial rainforests
  landGrad.addColorStop(0.61, '#8D7B55'); // Southern savanna/desert belt
  landGrad.addColorStop(0.73, '#4B6746'); // Southern temperate
  landGrad.addColorStop(0.84, '#BAC8D4'); // Sub-Antarctic
  landGrad.addColorStop(0.89, '#E2EAF2'); // Antarctica
  landGrad.addColorStop(1.0, '#EEF4FA');

  dCtx.save();
  dCtx.beginPath();
  for (const f of countries.features) drawGeometry(dCtx, f.geometry, w, h);
  dCtx.fillStyle = landGrad;
  dCtx.fill('evenodd');

  // Clip inside land polygons to stamp realistic major deserts, rainforests & mountain belts
  dCtx.clip('evenodd');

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

  // Arid deserts
  stampBiome(13, 23, 30, 11, 'rgba(196, 165, 115, 0.88)'); // Sahara
  stampBiome(46, 23, 14, 9, 'rgba(192, 160, 110, 0.86)'); // Arabia
  stampBiome(104, 42, 18, 7, 'rgba(176, 152, 112, 0.72)'); // Gobi
  stampBiome(133, -25, 18, 9, 'rgba(182, 118, 78, 0.78)'); // Australian Outback
  stampBiome(-112, 34, 12, 8, 'rgba(172, 142, 102, 0.65)'); // US Southwest
  stampBiome(18, -24, 9, 8, 'rgba(178, 146, 104, 0.65)'); // Kalahari/Namib

  // Lush tropical rainforests
  stampBiome(-62, -4, 18, 11, 'rgba(26, 78, 42, 0.82)'); // Amazon
  stampBiome(22, 0, 14, 9, 'rgba(28, 78, 44, 0.78)'); // Congo Basin
  stampBiome(112, 2, 22, 9, 'rgba(28, 76, 44, 0.7)'); // SE Asia / Maritime Continent

  // High mountain snow/rock belts
  stampBiome(88, 32, 18, 7, 'rgba(168, 164, 160, 0.78)'); // Tibetan Plateau / Himalayas
  stampBiome(-70, -22, 6, 24, 'rgba(156, 148, 140, 0.72)'); // Andes
  stampBiome(-111, 45, 8, 16, 'rgba(152, 148, 142, 0.65)'); // Rockies
  stampBiome(10, 46.5, 8, 3.5, 'rgba(198, 204, 212, 0.75)'); // Alps

  // Polar Ice Sheets
  stampBiome(-42, 73, 18, 12, 'rgba(232, 240, 248, 0.94)'); // Greenland
  dCtx.fillStyle = 'rgba(228, 238, 248, 0.92)';
  dCtx.fillRect(0, h * 0.88, w, h * 0.12);

  dCtx.restore();

  // Crisp subtle shoreline edge
  dCtx.beginPath();
  for (const f of countries.features) drawGeometry(dCtx, f.geometry, w, h);
  dCtx.strokeStyle = 'rgba(14, 34, 58, 0.42)';
  dCtx.lineWidth = w >= 1024 ? 0.9 : 0.7;
  dCtx.stroke();

  // ---- 2. Elevation / Bathymetry Layer ----
  const [elevCanvas, eCtx] = makeCanvas(w, h);
  eCtx.fillStyle = '#071B3D';
  eCtx.fillRect(0, 0, w, h);

  // Mid-ocean ridges hint
  eCtx.strokeStyle = 'rgba(54, 130, 198, 0.35)';
  eCtx.lineWidth = w >= 1024 ? 8 : 5;
  eCtx.beginPath();
  const [mar1x, mar1y] = projectLonLat(-30, 62, w, h);
  const [mar2x, mar2y] = projectLonLat(-40, 12, w, h);
  const [mar3x, mar3y] = projectLonLat(-14, -42, w, h);
  eCtx.moveTo(mar1x, mar1y);
  eCtx.quadraticCurveTo(mar2x, mar2y, mar3x, mar3y);
  eCtx.stroke();

  // Shallow continental shelves
  eCtx.beginPath();
  for (const f of countries.features) drawGeometry(eCtx, f.geometry, w, h);
  eCtx.strokeStyle = 'rgba(56, 178, 218, 0.55)';
  eCtx.lineWidth = w >= 1024 ? 9 : 6;
  eCtx.stroke();

  // Hypsometric green->tan->brown->white land elevation
  eCtx.save();
  eCtx.beginPath();
  for (const f of countries.features) drawGeometry(eCtx, f.geometry, w, h);
  eCtx.fillStyle = '#2B7D56';
  eCtx.fill('evenodd');
  eCtx.clip('evenodd');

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

  // ---- 3. Bump Map ----
  const [bumpCanvas, bCtx] = makeCanvas(w, h);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, w, h);
  bCtx.beginPath();
  for (const f of countries.features) drawGeometry(bCtx, f.geometry, w, h);
  bCtx.fillStyle = '#909090';
  bCtx.fill('evenodd');
  bCtx.save();
  bCtx.clip('evenodd');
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

  // ---- 4. Roughness Map (Oceans glossy ~0.28, Land matte ~0.88) ----
  const [roughCanvas, rCtx] = makeCanvas(w, h);
  rCtx.fillStyle = '#4A4A4A';
  rCtx.fillRect(0, 0, w, h);
  rCtx.beginPath();
  for (const f of countries.features) drawGeometry(rCtx, f.geometry, w, h);
  rCtx.fillStyle = '#DEDEDE';
  rCtx.fill('evenodd');

  // ---- 5. Nighttime City Lights (Real Metropolitan Hubs!) ----
  const [lightsCanvas, lCtx] = makeCanvas(w, h);
  lCtx.fillStyle = '#000000';
  lCtx.fillRect(0, 0, w, h);

  // Subtle deterministic scatter inside city light hubs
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

    // Fine satellite sparkle dots around hub
    const dots = Math.floor(hub.intensity * 10);
    for (let i = 0; i < dots; i++) {
      const dx = (rand() - 0.5) * rad * 2.1;
      const dy = (rand() - 0.5) * rad * 1.6;
      lCtx.fillStyle = `rgba(255, 232, 185, ${0.4 + rand() * 0.5})`;
      lCtx.fillRect(cx + dx, cy + dy, w >= 1024 ? 1.5 : 1, w >= 1024 ? 1.5 : 1);
    }
  }

  // ---- 6. Political Geography Borders Overlay (Transparent Canvas) ----
  const [polCanvas, pCtx] = makeCanvas(w, h);
  pCtx.clearRect(0, 0, w, h);
  pCtx.beginPath();
  for (const f of countries.features) drawGeometry(pCtx, f.geometry, w, h);
  pCtx.strokeStyle = 'rgba(130, 220, 255, 0.72)';
  pCtx.lineWidth = w >= 1024 ? 1.05 : 0.85;
  pCtx.stroke();

  // ---- 7. Latitude / Longitude Coordinate Grid & Reference Circles ----
  const [gridCanvas, gCtx] = makeCanvas(w, h);
  gCtx.clearRect(0, 0, w, h);
  gCtx.strokeStyle = 'rgba(135, 200, 255, 0.28)';
  gCtx.lineWidth = 0.85;
  // Meridians every 30°
  for (let lon = -180; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * w;
    gCtx.beginPath();
    gCtx.strokeStyle = lon === 0 ? 'rgba(85, 199, 255, 0.72)' : 'rgba(135, 200, 255, 0.26)';
    gCtx.lineWidth = lon === 0 ? 1.5 : 0.8;
    gCtx.moveTo(x, 0);
    gCtx.lineTo(x, h);
    gCtx.stroke();
  }
  // Parallels every 30°
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * h;
    gCtx.beginPath();
    gCtx.strokeStyle = 'rgba(135, 200, 255, 0.24)';
    gCtx.lineWidth = 0.8;
    gCtx.moveTo(0, y);
    gCtx.lineTo(w, y);
    gCtx.stroke();
  }
  // Reference circles (Equator, Tropics, Arctic/Antarctic Circles)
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

  // ---- 8. Procedural Global Cloud Layer (Lightweight soft ellipses/swirls) ----
  const [cloudCanvas, clCtx] = makeCanvas(w, h);
  clCtx.clearRect(0, 0, w, h);
  let clSeed = 918273;
  const cr = () => {
    clSeed = (clSeed * 16807) % 2147483647;
    return (clSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 190; i++) {
    const cx = cr() * w;
    // Slight ITCZ & mid-latitude storm track clustering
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
