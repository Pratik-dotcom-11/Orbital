/**
 * Earth geographical reference dataset for interactive globe coordinate picking,
 * city lights anchoring, and continent/ocean/mountain identification.
 *
 * Coastlines and country boundaries are loaded from bundled Natural Earth
 * 1:110m public-domain TopoJSON (`world-atlas/countries-110m.json`).
 */

export interface EarthLandmark {
  name: string;
  region: string;
  category: 'Continent' | 'Ocean' | 'Mountain Range' | 'Desert' | 'City' | 'Polar Region' | 'Landmark';
  lat: number;
  lon: number;
  elevationM?: number;
  description: string;
  radiusDeg: number;
}

export interface CityLightHub {
  lat: number;
  lon: number;
  intensity: number;
  spreadDeg: number;
}

export const EARTH_LANDMARKS: EarthLandmark[] = [
  // Oceans
  { name: 'Pacific Ocean', region: 'Global Basin', category: 'Ocean', lat: 0, lon: -155, elevationM: -4280, description: 'Largest and deepest oceanic division, spanning ~165 million km²—larger than all landmasses combined.', radiusDeg: 42 },
  { name: 'Atlantic Ocean', region: 'Global Basin', category: 'Ocean', lat: 15, lon: -38, elevationM: -3646, description: 'Second-largest ocean, bisected longitudinally by the active Mid-Atlantic Ridge.', radiusDeg: 28 },
  { name: 'Indian Ocean', region: 'Global Basin', category: 'Ocean', lat: -20, lon: 78, elevationM: -3741, description: 'Warmest ocean basin, bounded by Africa, Asia, Australia, and the Southern Ocean.', radiusDeg: 24 },
  { name: 'Southern Ocean', region: 'Antarctic Rim', category: 'Ocean', lat: -62, lon: 20, elevationM: -3270, description: 'Circumpolar ocean surrounding Antarctica, driven by the powerful Antarctic Circumpolar Current.', radiusDeg: 14 },
  { name: 'Arctic Ocean', region: 'North Polar Basin', category: 'Ocean', lat: 84, lon: 0, elevationM: -1205, description: 'Smallest and shallowest ocean, partially covered by seasonal and multi-year sea ice.', radiusDeg: 12 },

  // Mountain Ranges
  { name: 'Himalayas & Tibetan Plateau', region: 'South / Central Asia', category: 'Mountain Range', lat: 28.0, lon: 86.9, elevationM: 8849, description: 'Highest mountain range on Earth, uplifted by the ongoing India–Eurasia continental collision; home to Mount Everest (8,849 m).', radiusDeg: 10 },
  { name: 'Andes Mountains', region: 'Western South America', category: 'Mountain Range', lat: -20.0, lon: -68.5, elevationM: 6961, description: 'Longest continental mountain range (~7,000 km), forged along the Nazca–South American subduction zone.', radiusDeg: 12 },
  { name: 'Rocky Mountains', region: 'Western North America', category: 'Mountain Range', lat: 43.0, lon: -110.5, elevationM: 4401, description: 'Major cordillera stretching over 4,800 km from British Columbia to New Mexico.', radiusDeg: 10 },
  { name: 'European Alps', region: 'Central Europe', category: 'Mountain Range', lat: 46.5, lon: 9.8, elevationM: 4808, description: 'Arcuate Alpine chain crowning Europe from France to Slovenia; Mont Blanc reaches 4,808 m.', radiusDeg: 5 },

  // Deserts
  { name: 'Sahara Desert', region: 'Northern Africa', category: 'Desert', lat: 23.4, lon: 13.0, elevationM: 450, description: 'Largest hot desert on Earth (~9.2 million km²), spanning North Africa from the Atlantic to the Red Sea.', radiusDeg: 14 },
  { name: 'Arabian Desert', region: 'Western Asia', category: 'Desert', lat: 22.0, lon: 47.0, elevationM: 520, description: 'Vast subtropical desert occupying much of the Arabian Peninsula, including the Rub’ al Khali sand sea.', radiusDeg: 8 },
  { name: 'Gobi Desert', region: 'East / Central Asia', category: 'Desert', lat: 42.5, lon: 103.5, elevationM: 1050, description: 'Cold rain-shadow desert spanning southern Mongolia and northern China.', radiusDeg: 7 },
  { name: 'Australian Outback', region: 'Central Australia', category: 'Desert', lat: -25.0, lon: 133.5, elevationM: 420, description: 'Arid red-sand heartland characterized by ancient iron-rich plains and monoliths like Uluru.', radiusDeg: 10 },

  // Polar Regions
  { name: 'Antarctica', region: 'South Polar Continent', category: 'Polar Region', lat: -82.0, lon: 0, elevationM: 2500, description: 'Earth’s southernmost continent, locked beneath ~90% of the world’s glacial ice up to 4.8 km thick.', radiusDeg: 18 },
  { name: 'Greenland Ice Sheet', region: 'North Atlantic / Arctic', category: 'Polar Region', lat: 72.0, lon: -42.0, elevationM: 2135, description: 'Largest island on Earth; holds the second-largest ice sheet after Antarctica.', radiusDeg: 9 },

  // Major Cities / Reference Hubs
  { name: 'New York City', region: 'United States', category: 'City', lat: 40.71, lon: -74.01, elevationM: 10, description: 'Major North American Atlantic metropolis situated at the mouth of the Hudson River.', radiusDeg: 4 },
  { name: 'London', region: 'United Kingdom', category: 'City', lat: 51.51, lon: -0.13, elevationM: 11, description: 'Home of the Royal Observatory Greenwich (0° Prime Meridian).', radiusDeg: 4 },
  { name: 'Tokyo', region: 'Japan', category: 'City', lat: 35.68, lon: 139.65, elevationM: 40, description: 'World’s most populous metropolitan area, perched along the western Pacific Ring of Fire.', radiusDeg: 4 },
  { name: 'Cairo', region: 'Egypt', category: 'City', lat: 30.04, lon: 31.24, elevationM: 23, description: 'Historic Nile Delta capital bridging North Africa and the Levant.', radiusDeg: 4 },
  { name: 'São Paulo', region: 'Brazil', category: 'City', lat: -23.55, lon: -46.63, elevationM: 760, description: 'South America’s largest metropolitan hub near the Tropic of Capricorn.', radiusDeg: 4 },
  { name: 'Sydney', region: 'Australia', category: 'City', lat: -33.87, lon: 151.21, elevationM: 19, description: 'Harbor city on Australia’s southeastern Pacific coast.', radiusDeg: 4 },
  { name: 'Mumbai', region: 'India', category: 'City', lat: 19.08, lon: 72.88, elevationM: 14, description: 'Dense coastal metropolis bordering the Arabian Sea.', radiusDeg: 4 },
  { name: 'Cape Town', region: 'South Africa', category: 'City', lat: -33.92, lon: 18.42, elevationM: 25, description: 'Southern African port nestled below Table Mountain where warm and cold currents meet.', radiusDeg: 4 },
  { name: 'Singapore', region: 'Southeast Asia', category: 'City', lat: 1.35, lon: 103.82, elevationM: 15, description: 'Equatorial maritime crossroads at the tip of the Malay Peninsula.', radiusDeg: 3 },
  { name: 'Moscow', region: 'Russia', category: 'City', lat: 55.76, lon: 37.62, elevationM: 156, description: 'Northern Eurasian capital situated on the Moskva River.', radiusDeg: 4 },

  // Major Continents (broad fallbacks)
  { name: 'North America', region: 'Northern Hemisphere', category: 'Continent', lat: 46, lon: -102, elevationM: 720, description: 'Third-largest continent, stretching from Arctic tundra to tropical Central America.', radiusDeg: 32 },
  { name: 'South America', region: 'Southern / Western Hemisphere', category: 'Continent', lat: -14, lon: -58, elevationM: 590, description: 'Home to the Amazon Basin rainforest, the world’s largest river discharge system.', radiusDeg: 28 },
  { name: 'Europe', region: 'Western Eurasia', category: 'Continent', lat: 50, lon: 15, elevationM: 340, description: 'Western peninsula of Eurasia characterized by intricate coastlines, plains, and the Alps.', radiusDeg: 18 },
  { name: 'Africa', region: 'Eastern Hemisphere', category: 'Continent', lat: 4, lon: 21, elevationM: 750, description: 'Second-largest continent, uniquely spanning both northern and southern temperate zones.', radiusDeg: 32 },
  { name: 'Asia', region: 'Eastern Eurasia', category: 'Continent', lat: 42, lon: 92, elevationM: 960, description: 'Earth’s largest and most populous continent, encompassing the Himalayas, Siberia, and monsoon basins.', radiusDeg: 44 },
  { name: 'Australia', region: 'Oceania', category: 'Continent', lat: -25, lon: 134, elevationM: 330, description: 'Smallest continent, geologically ancient and ringed by the Great Barrier Reef.', radiusDeg: 19 },
];

/** Real-world metropolitan light clusters for the night-side texture layer */
export const CITY_LIGHT_HUBS: CityLightHub[] = [
  // North America
  { lat: 40.7, lon: -74.0, intensity: 1.0, spreadDeg: 5.5 },
  { lat: 42.3, lon: -71.0, intensity: 0.78, spreadDeg: 3.5 },
  { lat: 41.8, lon: -87.6, intensity: 0.9, spreadDeg: 5.0 },
  { lat: 34.0, lon: -118.2, intensity: 0.98, spreadDeg: 4.5 },
  { lat: 37.7, lon: -122.4, intensity: 0.85, spreadDeg: 3.2 },
  { lat: 29.7, lon: -95.4, intensity: 0.85, spreadDeg: 4.5 },
  { lat: 25.8, lon: -80.2, intensity: 0.82, spreadDeg: 3.5 },
  { lat: 19.4, lon: -99.1, intensity: 0.95, spreadDeg: 3.8 },
  { lat: 43.7, lon: -79.4, intensity: 0.82, spreadDeg: 3.8 },
  { lat: 47.6, lon: -122.3, intensity: 0.7, spreadDeg: 3.0 },
  // Europe
  { lat: 51.5, lon: -0.1, intensity: 1.0, spreadDeg: 4.5 },
  { lat: 48.8, lon: 2.3, intensity: 0.96, spreadDeg: 4.8 },
  { lat: 52.5, lon: 13.4, intensity: 0.9, spreadDeg: 5.0 },
  { lat: 50.8, lon: 4.4, intensity: 0.92, spreadDeg: 3.5 },
  { lat: 45.4, lon: 9.2, intensity: 0.9, spreadDeg: 4.2 },
  { lat: 40.4, lon: -3.7, intensity: 0.82, spreadDeg: 3.6 },
  { lat: 55.7, lon: 37.6, intensity: 0.92, spreadDeg: 4.5 },
  { lat: 41.0, lon: 28.9, intensity: 0.88, spreadDeg: 3.6 },
  // Middle East & Africa
  { lat: 30.0, lon: 31.2, intensity: 0.98, spreadDeg: 4.0 },
  { lat: 25.2, lon: 55.3, intensity: 0.88, spreadDeg: 3.2 },
  { lat: 24.7, lon: 46.7, intensity: 0.72, spreadDeg: 3.0 },
  { lat: 6.5, lon: 3.4, intensity: 0.76, spreadDeg: 3.0 },
  { lat: -26.2, lon: 28.0, intensity: 0.78, spreadDeg: 3.2 },
  { lat: 33.9, lon: -6.8, intensity: 0.65, spreadDeg: 2.8 },
  // Asia
  { lat: 28.6, lon: 77.2, intensity: 1.0, spreadDeg: 6.5 },
  { lat: 19.1, lon: 72.9, intensity: 0.96, spreadDeg: 4.5 },
  { lat: 12.9, lon: 77.6, intensity: 0.88, spreadDeg: 4.2 },
  { lat: 22.6, lon: 88.4, intensity: 0.92, spreadDeg: 4.5 },
  { lat: 39.9, lon: 116.4, intensity: 1.0, spreadDeg: 6.2 },
  { lat: 31.2, lon: 121.5, intensity: 1.0, spreadDeg: 6.0 },
  { lat: 23.1, lon: 113.3, intensity: 0.98, spreadDeg: 5.0 },
  { lat: 35.7, lon: 139.7, intensity: 1.0, spreadDeg: 4.8 },
  { lat: 37.5, lon: 127.0, intensity: 0.96, spreadDeg: 3.2 },
  { lat: 13.7, lon: 100.5, intensity: 0.82, spreadDeg: 3.2 },
  { lat: 1.35, lon: 103.8, intensity: 0.88, spreadDeg: 2.8 },
  { lat: -6.2, lon: 106.8, intensity: 0.86, spreadDeg: 3.5 },
  { lat: 14.6, lon: 121.0, intensity: 0.82, spreadDeg: 3.0 },
  { lat: 25.0, lon: 121.5, intensity: 0.82, spreadDeg: 2.6 },
  // South America
  { lat: -23.5, lon: -46.6, intensity: 0.95, spreadDeg: 4.5 },
  { lat: -22.9, lon: -43.2, intensity: 0.85, spreadDeg: 3.0 },
  { lat: -34.6, lon: -58.4, intensity: 0.88, spreadDeg: 3.8 },
  { lat: 4.7, lon: -74.1, intensity: 0.72, spreadDeg: 2.8 },
  { lat: -12.0, lon: -77.0, intensity: 0.68, spreadDeg: 2.6 },
  // Australia / NZ
  { lat: -33.9, lon: 151.2, intensity: 0.86, spreadDeg: 3.2 },
  { lat: -37.8, lon: 145.0, intensity: 0.78, spreadDeg: 2.8 },
  { lat: -31.9, lon: 115.8, intensity: 0.62, spreadDeg: 2.2 },
  { lat: -36.8, lon: 174.8, intensity: 0.6, spreadDeg: 2.0 },
];

export const REFERENCE_CIRCLES = [
  { name: 'Equator', lat: 0, color: '#55C7FF' },
  { name: 'Tropic of Cancer', lat: 23.439, color: '#E2CB9E' },
  { name: 'Tropic of Capricorn', lat: -23.439, color: '#E2CB9E' },
  { name: 'Arctic Circle', lat: 66.561, color: '#9CC4FF' },
  { name: 'Antarctic Circle', lat: -66.561, color: '#9CC4FF' },
];

/**
 * Convert a unit local sphere point (matching Three.js SphereGeometry UV mapping)
 * into geographic latitude [-90, 90] and longitude [-180, 180].
 *
 * Three.js SphereGeometry places:
 * - u = 0.0 -> phi = 0 -> (-x, 0, 0) (lon = -180°)
 * - u = 0.5 -> phi = π -> (+x, 0, 0) (lon = 0°, Prime Meridian!)
 * - u = 0.75 -> (+z) -> lon = +90°E
 * - North Pole (+y) -> lat = +90°
 */
export function localSpherePointToLatLon(x: number, y: number, z: number): { lat: number; lon: number } {
  const len = Math.sqrt(x * x + y * y + z * z) || 1;
  const nx = x / len;
  const ny = Math.max(-1, Math.min(1, y / len));
  const nz = z / len;

  const lat = Math.asin(ny) * (180 / Math.PI);
  // Matches Three.js SphereGeometry UV: u = 0.5 + atan2(-nz, nx) / (2π) -> lon = (u - 0.5) * 360
  const lon = Math.atan2(-nz, nx) * (180 / Math.PI);
  return { lat, lon };
}

/**
 * Inverse conversion: geographic (lat, lon) in degrees -> unit local Three.js sphere point
 * matching SphereGeometry equirectangular UV mapping.
 */
export function latLonToLocalSpherePoint(latDeg: number, lonDeg: number, radius = 1): [number, number, number] {
  const lat = latDeg * (Math.PI / 180);
  const lon = lonDeg * (Math.PI / 180);
  const cosLat = Math.cos(lat);
  const x = radius * cosLat * Math.cos(lon);
  const y = radius * Math.sin(lat);
  const z = -radius * cosLat * Math.sin(lon);
  return [x, y, z];
}

export function formatLatLon(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}° ${latDir}, ${Math.abs(lon).toFixed(2)}° ${lonDir}`;
}

/** Spherical great-circle distance in degrees between two lat/lon pairs */
function angularDistDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r;
  const dLon = (lon2 - lon1) * r;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * (180 / Math.PI);
}

export interface IdentifiedGeoPoint {
  name: string;
  region: string;
  category: string;
  lat: number;
  lon: number;
  elevationLabel: string;
  description: string;
}

/** Match a clicked (lat, lon) to the most specific geographic landmark/region */
export function identifyGeoPoint(lat: number, lon: number): IdentifiedGeoPoint {
  // Prioritize specific landmarks (City, Mountain Range, Desert, Polar) over broad Continents/Oceans
  const priority: Record<EarthLandmark['category'], number> = {
    City: 1,
    'Mountain Range': 2,
    Desert: 3,
    Landmark: 3,
    'Polar Region': 4,
    Continent: 5,
    Ocean: 6,
  };

  let best: EarthLandmark | null = null;
  let bestScore = Infinity;

  for (const lm of EARTH_LANDMARKS) {
    const dist = angularDistDeg(lat, lon, lm.lat, lm.lon);
    if (dist <= lm.radiusDeg) {
      const score = priority[lm.category] * 100 + dist;
      if (score < bestScore) {
        bestScore = score;
        best = lm;
      }
    }
  }

  if (best) {
    return {
      name: best.name,
      region: best.region,
      category: best.category,
      lat,
      lon,
      elevationLabel:
        best.elevationM !== undefined
          ? best.elevationM < 0
            ? `~${Math.abs(best.elevationM).toLocaleString()} m avg depth`
            : `~${best.elevationM.toLocaleString()} m`
          : 'Not specified',
      description: best.description,
    };
  }

  const hemisphere = `${lat >= 0 ? 'Northern' : 'Southern'} / ${lon >= 0 ? 'Eastern' : 'Western'} Hemisphere`;
  return {
    name: Math.abs(lat) > 66.5 ? 'Polar Region' : 'Open Ocean / Surface Sector',
    region: hemisphere,
    category: 'Coordinate',
    lat,
    lon,
    elevationLabel: 'Variable',
    description:
      'Selected geographic coordinate on the WGS84-style spherical Earth model. Coastline polygons sourced from Natural Earth 1:110m public domain data.',
  };
}
