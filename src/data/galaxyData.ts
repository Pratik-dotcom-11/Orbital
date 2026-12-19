/**
 * Milky Way Galactic Structure & Expanded Deep Space Environments.
 *
 * IMPORTANT: No spacecraft has ever exited the Milky Way; the 3D galaxy map
 * is a scientific visualization synthesized from radio (21-cm H I), infrared
 * (Spitzer/2MASS), and Gaia astrometric surveys.
 */

export interface MilkyWayRegion {
  id: string;
  name: string;
  category: string;
  distanceFromCenterLy: string;
  description: string;
  facts: string[];
  position: [number, number, number];
  cameraPosition: [number, number, number];
  accentColor: string;
}

export const MILKY_WAY_REGIONS: MilkyWayRegion[] = [
  {
    id: 'mw-overview',
    name: 'Milky Way Overview',
    category: 'Barred Spiral Galaxy · SBbc',
    distanceFromCenterLy: '~105,700 ly diameter',
    description:
      'Our home galaxy: a barred spiral containing an estimated 100–400 billion stars, vast lanes of dark molecular dust, and a halo of dark matter extending hundreds of thousands of light-years.',
    facts: [
      'Thickness of the thin stellar disk averages ~1,000 light-years.',
      'Central galactic bar measures roughly 27,000 light-years long.',
    ],
    position: [0, 0, 0],
    cameraPosition: [0, 46, 68],
    accentColor: '#75C8FF',
  },
  {
    id: 'galactic-center',
    name: 'Galactic Center & Sgr A*',
    category: 'Supermassive Black Hole · Bulge',
    distanceFromCenterLy: '0 ly (26,670 ly from Earth)',
    description:
      'The luminous, densely packed central core harboring Sagittarius A*—a supermassive black hole of ~4.15 million solar masses imaged directly by the Event Horizon Telescope in 2022.',
    facts: [
      'Stellar density near the core exceeds millions of stars per cubic parsec.',
      'Surrounded by the Central Molecular Zone of warm, turbulent gas clouds.',
    ],
    position: [0, 0, 0],
    cameraPosition: [0, 8, 18],
    accentColor: '#FFD6A0',
  },
  {
    id: 'solar-system-loc',
    name: 'Solar System (Orion Spur)',
    category: 'Our Home Star · Local Arm',
    distanceFromCenterLy: '26,670 ± 1,000 ly',
    description:
      'Nestled along the inner edge of the Orion–Cygnus Spur—a minor spiral arm ~3,500 light-years wide lying between the larger Sagittarius and Perseus Arms.',
    facts: [
      'Orbital velocity around the galactic center: ~230 km/s (~828,000 km/h).',
      'One full cosmic year takes approximately 225–250 million Earth years.',
    ],
    position: [0, 0.35, 19.2],
    cameraPosition: [6, 8, 30],
    accentColor: '#55C7FF',
  },
  {
    id: 'scutum-centaurus',
    name: 'Scutum–Centaurus Arm',
    category: 'Major Spiral Arm',
    distanceFromCenterLy: '13,000 – 45,000 ly',
    description:
      'One of the Milky Way’s two primary logarithmic spiral arms, sweeping outward from the near end of the central bar and rich in young red supergiant clusters.',
    facts: ['Major primary arm balanced symmetrically across the bar by the Perseus Arm.'],
    position: [15.5, 0, 12.0],
    cameraPosition: [26, 15, 25],
    accentColor: '#A78BFA',
  },
  {
    id: 'perseus-arm',
    name: 'Perseus Arm',
    category: 'Major Spiral Arm',
    distanceFromCenterLy: '20,000 – 50,000 ly',
    description:
      'The Milky Way’s other dominant spiral arm, arching just beyond the Solar System’s outer neighborhood and hosting famous objects like the Crab Nebula (M1) and Double Cluster.',
    facts: ['Lies roughly 6,400 light-years outward from the Sun in the direction of Perseus.'],
    position: [-14.0, 0, 24.5],
    cameraPosition: [-24, 16, 40],
    accentColor: '#7CCBFF',
  },
  {
    id: 'sagittarius-arm',
    name: 'Sagittarius Arm',
    category: 'Secondary Spiral Arm',
    distanceFromCenterLy: '18,000 – 32,000 ly',
    description:
      'An inner spiral arm lying between the Sun and the Galactic Center, packed with prolific H II star nurseries including the Eagle (M16), Lagoon (M8), and Carina Nebulae.',
    facts: ['Contains a dramatic 3,000-ly "break" or spur tilted sharply from the arm curve.'],
    position: [-12.0, 0, 10.5],
    cameraPosition: [-24, 14, 24],
    accentColor: '#E07AA8',
  },
  {
    id: 'norma-outer',
    name: 'Norma–Outer Arm',
    category: 'Outer Spiral Arm',
    distanceFromCenterLy: '38,000 – 55,000 ly',
    description:
      'A sparse, sweeping outer spiral arm tracing the distant rim of the Milky Way’s visible stellar disk.',
    facts: ['Marks the outer frontier where star-formation density drops markedly.'],
    position: [28.0, 0, -18.0],
    cameraPosition: [42, 18, -32],
    accentColor: '#6D8BD9',
  },
];

export interface DeepSpaceEnvironmentSpec {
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

export const DEEP_SPACE_REGIONS: DeepSpaceEnvironmentSpec[] = [
  {
    id: 'black-hole',
    name: 'Sagittarius A* Black Hole',
    catalog: 'Sgr A* · Relativistic Simulation',
    category: 'Supermassive Black Hole',
    description:
      'A relativistic visual simulation of a supermassive black hole surrounded by a superheated, Doppler-shifted accretion disk. Extreme spacetime curvature bends light from behind the disk into luminous upper and lower lensed arches framing the dark event horizon shadow.',
    referenceNote: 'Scientific visual simulation — Event Horizon shadow inspired by EHT (2022) & relativistic lensing',
    distance: '26,670 ly (Milky Way core)',
    scale: '~24 million km event horizon',
    coordinates: 'RA 17h 45m 40s · Dec −29° 00′ 28″',
    composition: 'Spacetime singularity, ionized accretion plasma, relativistic jets/halo',
    cameraPosition: [0, 3.6, 22],
    cameraTarget: [0, 0, 0],
    accentColor: '#FFAC63',
  },
  {
    id: 'andromeda',
    name: 'Andromeda Spiral',
    catalog: 'Messier 31 · Spiral Galaxy',
    category: 'Distant Galaxy',
    description:
      'The nearest major spiral galaxy to the Milky Way, spanning ~152,000 light-years and hosting roughly one trillion stars. Warm amber bulge starlight yields outward to sweeping blue-violet arms and young star clusters.',
    referenceNote: 'Artistic 3D reconstruction grounded in M31 morphology',
    distance: '2.537 million ly',
    scale: '152,000 ly diameter',
    coordinates: 'RA 00h 42m 44s · Dec +41° 16′ 09″',
    composition: 'Population I/II stars, molecular dust lanes, dark matter halo',
    cameraPosition: [0, 22, 48],
    cameraTarget: [0, 0, 0],
    accentColor: '#55C7FF',
  },
  {
    id: 'trappist-1',
    name: 'TRAPPIST-1 System',
    catalog: 'Ultra-Cool M-Dwarf Exoplanet System',
    category: 'Exoplanet System',
    description:
      'A remarkable compact planetary system orbiting an ultra-cool red dwarf star only slightly larger than Jupiter. Seven Earth-sized rocky worlds orbit snugly inside Mercury’s distance, with three (e, f, g) residing inside the temperate habitable zone.',
    referenceNote: 'Scientific schematic scale — real orbital periods (1.51 to 18.77 days)',
    distance: '40.66 ly',
    scale: '0.011 – 0.062 AU orbits',
    coordinates: 'RA 23h 06m 29s · Dec −05° 02′ 29″',
    composition: 'M8V red dwarf star, 7 terrestrial exoplanets',
    cameraPosition: [0, 11, 22],
    cameraTarget: [0, 0, 0],
    accentColor: '#FF7C63',
  },
  {
    id: 'globular-cluster',
    name: 'Hercules Globular Cluster',
    catalog: 'Messier 13 · NGC 6205',
    category: 'Globular Cluster',
    description:
      'A dense spherical swarm of roughly 300,000 ancient stars bound together by mutual gravity for over 11.6 billion years. Core stellar separations shrink to less than 0.1 light-year—creating skies crowded with blazing suns.',
    referenceNote: 'Artistic 3D particle simulation inspired by M13 density profile',
    distance: '22,200 ly',
    scale: '145 ly diameter',
    coordinates: 'RA 16h 41m 41s · Dec +36° 27′ 37″',
    composition: 'Ancient Population II stars, blue stragglers, red giants',
    cameraPosition: [0, 6, 26],
    cameraTarget: [0, 0, 0],
    accentColor: '#FFE0A6',
  },
  {
    id: 'supernova-remnant',
    name: 'Veil Supernova Remnant',
    catalog: 'NGC 6960 / 6992 · Shock Shell',
    category: 'Supernova Remnant',
    description:
      'Filamentary shock waves expanding outward from a massive star that exploded in Cygnus roughly 10,000–20,000 years ago. Colliding gas fronts ionize hydrogen and oxygen into sweeping luminous arcs.',
    referenceNote: 'Artistic 3D shell visualization grounded in Cygnus Loop morphology',
    distance: '~2,400 ly',
    scale: '~130 ly diameter',
    coordinates: 'RA 20h 45m 38s · Dec +30° 42′ 30″',
    composition: 'Shock-heated ionized hydrogen, oxygen, and sulfur plasma',
    cameraPosition: [4, 6, 28],
    cameraTarget: [0, 0, 0],
    accentColor: '#56D8F5',
  },
  {
    id: 'pleiades',
    name: 'Pleiades Open Cluster',
    catalog: 'Messier 45 · Seven Sisters',
    category: 'Open Star Cluster',
    description:
      'A young open cluster dominated by hot luminous B-type blue stars formed within the last 100 million years, passing through an interstellar dust cloud that scatters sapphire reflection light.',
    referenceNote: 'Artistic 3D reconstruction inspired by M45 blue reflection veil',
    distance: '444 ly',
    scale: '17.5 ly core',
    coordinates: 'RA 03h 47m 24s · Dec +24° 07′ 00″',
    composition: 'Hot B-type stars, reflective silicate dust filaments',
    cameraPosition: [0, 8, 28],
    cameraTarget: [0, 0, 0],
    accentColor: '#7CCBFF',
  },
  {
    id: 'cosmic-veil',
    name: 'Intergalactic Deep Field',
    catalog: 'High-Latitude Survey · Deep Field',
    category: 'Intergalactic Environment',
    description:
      'A macroscopic vantage far beyond the galactic plane looking across sparse dust strata toward faint distant spiral and elliptical galaxies suspended across millions of light-years.',
    referenceNote: 'Artistic deep-field visualization',
    distance: 'Millions to billions of ly',
    scale: 'Macroscopic cosmic vantage',
    coordinates: 'Galactic North +68°',
    composition: 'Distant unresolved galaxies, intergalactic void',
    cameraPosition: [0, 14, 42],
    cameraTarget: [0, 0, 0],
    accentColor: '#9FB6D9',
  },
];

export function getMilkyWayRegionById(id: string): MilkyWayRegion {
  return MILKY_WAY_REGIONS.find((r) => r.id === id) ?? MILKY_WAY_REGIONS[0];
}

export function getDeepSpaceRegionById(id: string): DeepSpaceEnvironmentSpec {
  return DEEP_SPACE_REGIONS.find((r) => r.id === id) ?? DEEP_SPACE_REGIONS[0];
}
