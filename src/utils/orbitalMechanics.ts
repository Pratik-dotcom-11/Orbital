import * as THREE from 'three';

/**
 * Keplerian orbital mechanics engine & Astronomical unit / scale helpers.
 * Uses J2000.0 epoch (2000-01-01T12:00:00Z, JD 2451545.0).
 *
 * NOTE: This solver computes two-body Keplerian positions from NASA/JPL mean
 * orbital elements. It provides an accurate educational approximation rather
 * than a full N-body perturbation ephemeris (such as JPL Horizons DE440).
 */

export const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
export const MS_PER_DAY = 86_400_000;
export const AU_TO_KM = 149_597_870.7;
export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;

export type VisualizationScaleMode = 'cinematic' | 'scientific';

export interface KeplerianElements {
  /** Semi-major axis in AU (for planets/dwarfs/comets) or km (for moons around parent) */
  semiMajorAxis: number;
  /** Orbital eccentricity (0 = circular, < 1 = elliptical) */
  eccentricity: number;
  /** Orbital inclination to ecliptic (or parent equator for moons) in degrees */
  inclinationDeg: number;
  /** Longitude of ascending node (Ω) in degrees */
  ascendingNodeDeg: number;
  /** Argument of periapsis (ω) in degrees */
  argPeriapsisDeg: number;
  /** Mean anomaly at J2000.0 (M0) in degrees */
  meanAnomalyJ2000Deg: number;
  /** Sidereal orbital period in Earth days (negative = retrograde) */
  orbitalPeriodDays: number;
}

/** Convert JS timestamp (ms) to days since J2000.0 epoch */
export function daysSinceJ2000(timestampMs: number): number {
  return (timestampMs - J2000_MS) / MS_PER_DAY;
}

/** Format JS timestamp as compact UTC ISO date string (YYYY-MM-DD) */
export function formatSimDate(timestampMs: number): string {
  const d = new Date(timestampMs);
  if (Number.isNaN(d.getTime())) return '2000-01-01';
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Format JS timestamp as human-readable astronomical UTC string */
export function formatSimDateDisplay(timestampMs: number): string {
  const d = new Date(timestampMs);
  if (Number.isNaN(d.getTime())) return 'Jan 01, 2000';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    timeZone: 'UTC',
  });
}

/** Compute Julian Date from JS timestamp */
export function toJulianDate(timestampMs: number): number {
  return 2451545.0 + daysSinceJ2000(timestampMs);
}

/**
 * Solve Kepler's Equation M = E - e * sin(E) for eccentric anomaly E (radians)
 * using Newton-Raphson iteration. Handles eccentricities up to 0.99 stably.
 */
export function solveKepler(meanAnomalyRad: number, eccentricity: number): number {
  // Normalize M to [-PI, PI]
  let M = meanAnomalyRad % (Math.PI * 2);
  if (M > Math.PI) M -= Math.PI * 2;
  if (M < -Math.PI) M += Math.PI * 2;

  let E = eccentricity > 0.8 ? (M < 0 ? -Math.PI * 0.85 : Math.PI * 0.85) : M + eccentricity * Math.sin(M);

  const maxIter = eccentricity > 0.8 ? 14 : 7;
  for (let iter = 0; iter < maxIter; iter++) {
    const f = E - eccentricity * Math.sin(E) - M;
    const fp = 1 - eccentricity * Math.cos(E);
    const delta = f / fp;
    E -= delta;
    if (Math.abs(delta) < 1e-7) break;
  }
  return E;
}

/**
 * Compute orbital position in Three.js Y-up ecliptic coordinates:
 * - X: vernal equinox direction
 * - Z: -Y_ecliptic (right-handed Y-up so counter-clockwise prograde orbits look natural from +Y)
 * - Y: ecliptic north (+Z_ecliptic)
 */
export function computeKeplerPosition(
  el: KeplerianElements,
  daysJ2000: number,
  out: THREE.Vector3,
  radiusScale = 1,
): THREE.Vector3 {
  const n = (Math.PI * 2) / el.orbitalPeriodDays;
  const M = el.meanAnomalyJ2000Deg * DEG_TO_RAD + n * daysJ2000;
  const E = solveKepler(M, el.eccentricity);

  const a = el.semiMajorAxis * radiusScale;
  const e = el.eccentricity;

  // Position in orbital plane (periapsis along +x')
  const xOrb = a * (Math.cos(E) - e);
  const yOrb = a * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(E);

  return rotateOrbitalPlane(xOrb, yOrb, el.argPeriapsisDeg, el.inclinationDeg, el.ascendingNodeDeg, out);
}

/**
 * Compute position along an orbit for a given true/eccentric anomaly E in [0, 2π].
 */
export function computeOrbitPointByE(
  el: KeplerianElements,
  eccentricAnomalyRad: number,
  out: THREE.Vector3,
  radiusScale = 1,
): THREE.Vector3 {
  const a = el.semiMajorAxis * radiusScale;
  const e = el.eccentricity;
  const xOrb = a * (Math.cos(eccentricAnomalyRad) - e);
  const yOrb = a * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(eccentricAnomalyRad);
  return rotateOrbitalPlane(xOrb, yOrb, el.argPeriapsisDeg, el.inclinationDeg, el.ascendingNodeDeg, out);
}

function rotateOrbitalPlane(
  xOrb: number,
  yOrb: number,
  argPeriDeg: number,
  incDeg: number,
  ascNodeDeg: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const w = argPeriDeg * DEG_TO_RAD;
  const i = incDeg * DEG_TO_RAD;
  const O = ascNodeDeg * DEG_TO_RAD;

  const cosO = Math.cos(O);
  const sinO = Math.sin(O);
  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cosI = Math.cos(i);
  const sinI = Math.sin(i);

  // Standard 3D heliocentric ecliptic coordinates (xE, yE, zE)
  const xE = (cosO * cosW - sinO * sinW * cosI) * xOrb + (-cosO * sinW - sinO * cosW * cosI) * yOrb;
  const yE = (sinO * cosW + cosO * sinW * cosI) * xOrb + (-sinO * sinW + cosO * cosW * cosI) * yOrb;
  const zE = sinW * sinI * xOrb + cosW * sinI * yOrb;

  // Map to Three.js Y-up right-handed frame
  out.set(xE, zE, -yE);
  return out;
}

/**
 * Compute true physical distance from Sun in AU at a given time.
 */
export function computeHeliocentricDistanceAU(el: KeplerianElements, daysJ2000: number): number {
  const n = (Math.PI * 2) / el.orbitalPeriodDays;
  const M = el.meanAnomalyJ2000Deg * DEG_TO_RAD + n * daysJ2000;
  const E = solveKepler(M, el.eccentricity);
  return el.semiMajorAxis * (1 - el.eccentricity * Math.cos(E));
}

/**
 * Map a real heliocentric distance (in AU) to a 3D scene distance (scene units).
 * - cinematic: smooth compressed spacing so all 8 planets & outer dwarfs are visible & navigable.
 * - scientific (compressed): proportional spacing with slight compression so outer giants aren't invisible specks.
 * - scientific (true scale): linear AU scale where 1 AU = 42 scene units (Neptune at 1,260 units!).
 */
export function mapAUtoSceneRadius(
  au: number,
  mode: VisualizationScaleMode,
  trueScaleDistances: boolean,
): number {
  if (mode === 'scientific' && trueScaleDistances) {
    return au * 42;
  }
  if (mode === 'scientific') {
    // Power-compressed scientific layout preserving clear relative order & spacing
    return 11 + Math.pow(au, 0.72) * 18.5;
  }
  // Cinematic compressed overview layout
  if (au <= 0) return 0;
  return 9.5 + Math.pow(au, 0.56) * 15.8;
}

/**
 * Generate a closed orbital ellipse polyline in scene coordinates.
 * Scales radius per point so both eccentricity and visual compression stay faithful.
 */
export function buildOrbitCurvePoints(
  el: KeplerianElements,
  mode: VisualizationScaleMode,
  trueScaleDistances: boolean,
  steps = 128,
): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const raw = new THREE.Vector3();
  const baseA = el.semiMajorAxis;
  if (baseA <= 0) return pts;

  for (let s = 0; s <= steps; s++) {
    const E = (s / steps) * Math.PI * 2;
    computeOrbitPointByE(el, E, raw, 1);
    const rAU = raw.length();
    if (rAU > 0) {
      const targetR = mapAUtoSceneRadius(rAU, mode, trueScaleDistances);
      raw.multiplyScalar(targetR / rAU);
    }
    pts.push(raw.clone());
  }
  return pts;
}

/**
 * Generate a moon's local orbital path around its parent planet.
 */
export function buildMoonOrbitPoints(
  el: KeplerianElements,
  sceneOrbitRadius: number,
  steps = 72,
): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const raw = new THREE.Vector3();
  const scale = el.semiMajorAxis > 0 ? sceneOrbitRadius / el.semiMajorAxis : 1;
  for (let s = 0; s <= steps; s++) {
    const E = (s / steps) * Math.PI * 2;
    computeOrbitPointByE(el, E, raw, scale);
    pts.push(raw.clone());
  }
  return pts;
}

/** Format orbital distance in AU or million km depending on unit preference */
export function formatDistanceFromAU(au: number, unit: 'metric' | 'imperial' | 'au'): string {
  if (unit === 'au') return `${au.toFixed(au < 10 ? 3 : 2)} AU`;
  if (unit === 'imperial') {
    const mi = au * 92_955_807.3;
    if (mi >= 1e9) return `${(mi / 1e9).toFixed(2)}B mi`;
    return `${(mi / 1e6).toFixed(1)}M mi`;
  }
  const km = au * AU_TO_KM;
  if (km >= 1e9) return `${(km / 1e9).toFixed(2)}B km`;
  return `${(km / 1e6).toFixed(1)}M km`;
}

export function formatDiameterKm(km: number, unit: 'metric' | 'imperial' | 'au'): string {
  if (unit === 'imperial') {
    return `${Math.round(km * 0.621371).toLocaleString()} mi`;
  }
  return `${km.toLocaleString()} km`;
}

export function formatTempC(tempC: number, unit: 'metric' | 'imperial' | 'au'): string {
  if (unit === 'imperial') {
    return `${Math.round((tempC * 9) / 5 + 32)} °F`;
  }
  return `${tempC} °C`;
}

export const TERMINOLOGY_TOOLTIPS: Record<string, string> = {
  'Semi-Major Axis': 'Half of the longest diameter of an elliptical orbit; represents the average orbital distance from the primary body.',
  'Eccentricity': 'Measure of how elliptical an orbit is: 0 is a perfect circle, while values closer to 1 are highly elongated ellipses.',
  'Inclination': 'Angle between an object’s orbital plane and the ecliptic plane (Earth’s orbital plane around the Sun).',
  'Axial Tilt': 'Angle between a planet’s rotational axis and a line perpendicular to its orbital plane (obliquity).',
  'Retrograde': 'Rotation or orbital motion opposite to the Sun’s spin and most planets (counter-clockwise from north).',
  'Perihelion': 'Point in an orbit where the body passes closest to the Sun.',
  'Aphelion': 'Point in an orbit where the body reaches its farthest distance from the Sun.',
  'Albedo': 'Fraction of incoming sunlight reflected by a planetary surface or cloud deck (0 = dark, 1 = mirror).',
  'AU': 'Astronomical Unit — the mean Earth–Sun distance, defined as exactly 149,597,870.7 km.',
  'Sidereal Period': 'Time required for one complete orbit or rotation relative to distant background stars.',
};
