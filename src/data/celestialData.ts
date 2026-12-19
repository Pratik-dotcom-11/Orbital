export type BodyKind = 'earth' | 'mars' | 'gas-giant' | 'ringed' | 'icy' | 'moon';

export interface AstronomicalFact {
  label: string;
  value: string;
  unit?: string;
}

export interface CelestialBodyData {
  id: string;
  name: string;
  designation: string;
  classification: string;
  referenceNote: string;
  kind: BodyKind;
  isRealReference: boolean;
  description: string;
  highlights: string[];
  facts: AstronomicalFact[];
  // 3D Scene coordinates (compressed stylized scale for visual exploration)
  radius: number;
  position: [number, number, number];
  orbitRadius: number;
  orbitSpeed: number;
  rotationSpeed: number;
  axialTiltDeg: number;
  atmosphereColor: string;
  atmosphereIntensity: number;
  hasClouds?: boolean;
  hasCityLights?: boolean;
  hasRings?: boolean;
  parentId?: string;
  cameraDistanceMultiplier: number;
  accentColor: string;
}

export interface DeepSpaceRegion {
  id: string;
  name: string;
  catalog: string;
  category: string;
  description: string;
  referenceNote: string;
  distance: string;
  scale: string;
  coordinates: string;
  composition: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  accentColor: string;
}

export const CELESTIAL_BODIES: CelestialBodyData[] = [
  {
    id: 'earth',
    name: 'Earth',
    designation: 'Sol III',
    classification: 'Terrestrial Planet',
    referenceNote: 'Real astronomical data · Stylized visual scale',
    kind: 'earth',
    isRealReference: true,
    description:
      'The largest of the inner rocky planets and the only known world harboring liquid surface oceans and an oxygen-rich biosphere. Its nitrogen-oxygen atmosphere scatters blue sunlight along the planetary limb while magnetic fields shield the surface from solar wind.',
    highlights: [
      'Active plate tectonics continually reshape continents and deep ocean basins.',
      'Approximately 71% of the crust is covered by liquid water oceans.',
      'An axial tilt of 23.44° drives seasonal climate cycles across both hemispheres.',
    ],
    facts: [
      { label: 'Mean Diameter', value: '12,742', unit: 'km' },
      { label: 'Orbital Period', value: '365.256', unit: 'days' },
      { label: 'Distance from Sun', value: '149.6M', unit: 'km' },
      { label: 'Surface Gravity', value: '9.807', unit: 'm/s²' },
      { label: 'Mean Temperature', value: '15', unit: '°C' },
      { label: 'Rotation Period', value: '23h 56m', unit: '' },
    ],
    radius: 3.4,
    position: [0, 0, 0],
    orbitRadius: 0,
    orbitSpeed: 0,
    rotationSpeed: 0.045,
    axialTiltDeg: 23.44,
    atmosphereColor: '#55C7FF',
    atmosphereIntensity: 1.0,
    hasClouds: true,
    hasCityLights: true,
    cameraDistanceMultiplier: 2.75,
    accentColor: '#55C7FF',
  },
  {
    id: 'moon',
    name: 'Moon',
    designation: 'Luna · Earth I',
    classification: 'Natural Satellite',
    referenceNote: 'Real astronomical data · Orbiting Earth',
    kind: 'moon',
    isRealReference: true,
    description:
      'Earth’s sole natural satellite, formed roughly 4.5 billion years ago after a giant impact with the young proto-Earth. Its ancient basaltic maria and densely cratered highlands preserve a clear record of early Solar System bombardment.',
    highlights: [
      'Tidally locked to Earth, rotating once per orbital revolution.',
      'Stabilizes Earth’s axial tilt and drives global oceanic tides.',
      'Virtually airless surface experiences extreme day-to-night thermal swings.',
    ],
    facts: [
      { label: 'Mean Diameter', value: '3,474.8', unit: 'km' },
      { label: 'Orbital Period', value: '27.32', unit: 'days' },
      { label: 'Distance from Earth', value: '384,400', unit: 'km' },
      { label: 'Surface Gravity', value: '1.62', unit: 'm/s²' },
      { label: 'Temp Range', value: '-173 to 117', unit: '°C' },
      { label: 'Orbital Speed', value: '1.022', unit: 'km/s' },
    ],
    radius: 0.92,
    position: [8.4, 1.4, -2.5],
    orbitRadius: 8.6,
    orbitSpeed: 0.14,
    rotationSpeed: 0.028,
    axialTiltDeg: 6.68,
    atmosphereColor: '#8FB4E8',
    atmosphereIntensity: 0.12,
    parentId: 'earth',
    cameraDistanceMultiplier: 3.1,
    accentColor: '#A9BFE0',
  },
  {
    id: 'mars',
    name: 'Mars',
    designation: 'Sol IV',
    classification: 'Terrestrial Planet',
    referenceNote: 'Real astronomical data · Stylized visual scale',
    kind: 'mars',
    isRealReference: true,
    description:
      'A cold desert world tinted rust-red by iron oxide dust blanketing basaltic plains and towering shield volcanoes. Ancient river deltas and polar ice caps preserve evidence of a warmer, wetter past billions of years ago.',
    highlights: [
      'Home to Olympus Mons, the tallest known volcano in the Solar System (21.9 km).',
      'Valles Marineris stretches over 4,000 km along the equatorial canyon system.',
      'Thin carbon dioxide atmosphere creates amber twilight skies and planet-wide dust storms.',
    ],
    facts: [
      { label: 'Mean Diameter', value: '6,779', unit: 'km' },
      { label: 'Orbital Period', value: '687.0', unit: 'days' },
      { label: 'Distance from Sun', value: '227.9M', unit: 'km' },
      { label: 'Surface Gravity', value: '3.721', unit: 'm/s²' },
      { label: 'Mean Temperature', value: '-65', unit: '°C' },
      { label: 'Rotation Period', value: '24h 37m', unit: '' },
    ],
    radius: 2.15,
    position: [-15.5, 2.2, -10.5],
    orbitRadius: 18.8,
    orbitSpeed: 0.018,
    rotationSpeed: 0.04,
    axialTiltDeg: 25.19,
    atmosphereColor: '#E38D61',
    atmosphereIntensity: 0.65,
    cameraDistanceMultiplier: 2.9,
    accentColor: '#D97B54',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    designation: 'Sol V',
    classification: 'Gas Giant',
    referenceNote: 'Real astronomical data · Stylized visual scale',
    kind: 'gas-giant',
    isRealReference: true,
    description:
      'The most massive planet in the Solar System, composed predominantly of hydrogen and helium swirling in counter-flowing jet streams. Its dynamic banded clouds host centuries-old anticyclonic storms including the iconic Great Red Spot.',
    highlights: [
      'Contains more than twice the combined mass of all other planets orbiting the Sun.',
      'Completes one full rotation in under ten hours, creating pronounced equatorial flattening.',
      'Surrounded by a vast magnetosphere and 95 known natural satellites.',
    ],
    facts: [
      { label: 'Mean Diameter', value: '139,820', unit: 'km' },
      { label: 'Orbital Period', value: '11.86', unit: 'years' },
      { label: 'Distance from Sun', value: '778.5M', unit: 'km' },
      { label: 'Cloud-Top Gravity', value: '24.79', unit: 'm/s²' },
      { label: 'Cloud Temp', value: '-110', unit: '°C' },
      { label: 'Rotation Period', value: '9h 55m', unit: '' },
    ],
    radius: 5.4,
    position: [26.0, -3.0, -24.0],
    orbitRadius: 35.4,
    orbitSpeed: 0.008,
    rotationSpeed: 0.085,
    axialTiltDeg: 3.13,
    atmosphereColor: '#D9B89C',
    atmosphereIntensity: 0.55,
    cameraDistanceMultiplier: 2.7,
    accentColor: '#D4A882',
  },
  {
    id: 'saturn',
    name: 'Saturn',
    designation: 'Sol VI',
    classification: 'Ringed Gas Giant',
    referenceNote: 'Real astronomical data · Stylized visual scale',
    kind: 'ringed',
    isRealReference: true,
    description:
      'Distinguished by the most extensive and reflective ring system in the Solar System, spanning over 282,000 kilometers across yet averaging only tens of meters thick. The rings consist of billions of water-ice and rocky particles sculpted by orbital resonances.',
    highlights: [
      'Average bulk density (0.687 g/cm³) is lower than that of liquid water.',
      'Features a persistent hexagonal jet stream circling its north polar region.',
      'The Cassini Division carves a dark 4,800 km gap between the A and B rings.',
    ],
    facts: [
      { label: 'Mean Diameter', value: '116,460', unit: 'km' },
      { label: 'Orbital Period', value: '29.45', unit: 'years' },
      { label: 'Distance from Sun', value: '1.43B', unit: 'km' },
      { label: 'Ring Span', value: '282,000', unit: 'km' },
      { label: 'Cloud Temp', value: '-140', unit: '°C' },
      { label: 'Rotation Period', value: '10h 33m', unit: '' },
    ],
    radius: 4.5,
    position: [-30.0, 5.5, -36.0],
    orbitRadius: 47.0,
    orbitSpeed: 0.005,
    rotationSpeed: 0.072,
    axialTiltDeg: 26.73,
    atmosphereColor: '#E5CFA3',
    atmosphereIntensity: 0.5,
    hasRings: true,
    cameraDistanceMultiplier: 3.15,
    accentColor: '#E2CB9E',
  },
  {
    id: 'europa',
    name: 'Europa',
    designation: 'Jupiter II · Icy World',
    classification: 'Icy Ocean Moon',
    referenceNote: 'Real astronomical data · Presented standalone for study',
    kind: 'icy',
    isRealReference: true,
    description:
      'One of Jupiter’s four Galilean moons, wrapped in a fractured crust of water ice streaked with reddish-brown hydrated salts. Magnetic measurements strongly indicate a global salty liquid ocean hidden beneath the frozen shell.',
    highlights: [
      'Subsurface ocean may hold more than twice the liquid water of all Earth’s oceans.',
      'One of the smoothest solid surfaces known, resurfaced by tidal flexing and cryovolcanism.',
      'Primary astrobiology target for future outer Solar System exploration missions.',
    ],
    facts: [
      { label: 'Mean Diameter', value: '3,121.6', unit: 'km' },
      { label: 'Orbital Period', value: '3.55', unit: 'days' },
      { label: 'Distance from Jupiter', value: '671,034', unit: 'km' },
      { label: 'Surface Gravity', value: '1.315', unit: 'm/s²' },
      { label: 'Surface Temp', value: '-171', unit: '°C' },
      { label: 'Ice Shell Est.', value: '15–25', unit: 'km' },
    ],
    radius: 1.9,
    position: [14.5, 6.2, 13.0],
    orbitRadius: 19.5,
    orbitSpeed: 0.012,
    rotationSpeed: 0.036,
    axialTiltDeg: 0.1,
    atmosphereColor: '#8ADFFF',
    atmosphereIntensity: 0.45,
    cameraDistanceMultiplier: 2.9,
    accentColor: '#7BD8F8',
  },
];

export const DEEP_SPACE_REGIONS: DeepSpaceRegion[] = [
  {
    id: 'andromeda',
    name: 'Andromeda Spiral',
    catalog: 'Messier 31 · Spiral Galaxy',
    category: 'Distant Galaxy',
    description:
      'A vast barred spiral galaxy spanning roughly 152,000 light-years, containing an estimated one trillion stars. Its luminous galactic core radiates warm amber starlight surrounded by sweeping violet-blue dust lanes and star-forming arms.',
    referenceNote: 'Artistic 3D simulation grounded in M31 morphology',
    distance: '2.537 million ly',
    scale: '152,000 ly diameter',
    coordinates: 'RA 00h 42m 44s · Dec +41° 16′ 09″',
    composition: 'Population I/II stars, molecular gas, dark matter halo',
    cameraPosition: [0, 22, 46],
    cameraTarget: [0, 0, 0],
    accentColor: '#55C7FF',
  },
  {
    id: 'orion-nebula',
    name: 'Orion Emission Cloud',
    catalog: 'Messier 42 · Diffuse Nebula',
    category: 'Nebula Region',
    description:
      'A turbulent stellar nursery where ultraviolet radiation from newborn massive stars excites surrounding hydrogen, oxygen, and sulfur clouds into layered curtains of cobalt blue and deep magenta-violet light.',
    referenceNote: 'Artistic 3D simulation inspired by M42 emission spectra',
    distance: '1,344 ly',
    scale: '24 ly diameter',
    coordinates: 'RA 05h 35m 17s · Dec -05° 23′ 28″',
    composition: 'Ionized hydrogen (H II), oxygen, interstellar dust',
    cameraPosition: [-36, 10, 24],
    cameraTarget: [-44, 6, -18],
    accentColor: '#A78BFA',
  },
  {
    id: 'pleiades',
    name: 'Pleiades Open Cluster',
    catalog: 'Messier 45 · Star Cluster',
    category: 'Star Cluster',
    description:
      'A young open cluster dominated by hot B-type blue stars formed within the last 100 million years. Delicate filaments of interstellar dust scatter their intense sapphire light into a ghostly reflection nebula.',
    referenceNote: 'Artistic 3D simulation inspired by M45 blue reflection dust',
    distance: '444 ly',
    scale: '17.5 ly core',
    coordinates: 'RA 03h 47m 24s · Dec +24° 07′ 00″',
    composition: 'Hot B-type stars, reflective silicate dust veil',
    cameraPosition: [44, 14, 14],
    cameraTarget: [42, 8, -22],
    accentColor: '#7CCBFF',
  },
  {
    id: 'cosmic-veil',
    name: 'Outer Dust Veil',
    catalog: 'High-Latitude Filament · Deep Field',
    category: 'Cosmic Dust & Sparse Void',
    description:
      'A wide-angle vantage through sparse intergalactic dust lanes revealing distant field galaxies and faint star strata suspended against the near-black expanse beyond the galactic plane.',
    referenceNote: 'Artistic deep-field visualization',
    distance: 'Variable deep field',
    scale: 'Macroscopic vantage',
    coordinates: 'Galactic North +68°',
    composition: 'Cold molecular dust, distant unresolved starfields',
    cameraPosition: [6, 36, -42],
    cameraTarget: [0, 2, -6],
    accentColor: '#9FB6D9',
  },
];

export const DEFAULT_UNIVERSE_CAMERA = {
  position: [-5.5, 4.2, 13.5] as [number, number, number],
  target: [0.5, 0, -2.5] as [number, number, number],
};

export function getBodyById(id: string | null): CelestialBodyData | undefined {
  if (!id) return undefined;
  return CELESTIAL_BODIES.find((b) => b.id === id);
}

export function getDeepSpaceRegionById(id: string): DeepSpaceRegion {
  return DEEP_SPACE_REGIONS.find((r) => r.id === id) ?? DEEP_SPACE_REGIONS[0];
}
