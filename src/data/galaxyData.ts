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
  classification?: string;
  locationInGalaxy?: string;
  distanceFromCenterLy: string;
  physicalCharacteristics?: string[];
  description: string;
  facts: string[];
  uncertaintyNote?: string;
  position: [number, number, number];
  cameraPosition: [number, number, number];
  accentColor: string;
}

export const MILKY_WAY_REGIONS: MilkyWayRegion[] = [
  {
    id: 'mw-overview',
    name: 'Milky Way Overview',
    category: 'Barred Spiral Galaxy · SBbc',
    classification: 'Barred Spiral Galaxy (Hubble type SBbc)',
    locationInGalaxy: 'Local Group · Second-largest galaxy after Andromeda',
    distanceFromCenterLy: '~105,700 ly diameter (estimated)',
    physicalCharacteristics: [
      'Estimated 100–400 billion stars plus extensive dark matter halo.',
      'Thin stellar disk thickness averages ~1,000 ly; thick disk ~3,000 ly.',
      'Central elongated galactic bar spans roughly 27,000 ly tilted ~27° to Sun–Core line.',
    ],
    description:
      'Our home galaxy: a barred spiral reconstructed from radio (21-cm H I), infrared (Spitzer/2MASS), and Gaia astrometric surveys. Four major logarithmic spiral arms are modeled as a widely adopted scientific reconstruction rather than a directly photographed map.',
    facts: [
      'Dark molecular dust lanes thread along the inner leading edges of spiral arms.',
      'Stars orbit under the combined gravity of the entire galactic disk, bulge, and dark matter halo.',
    ],
    uncertaintyNote:
      'Exact spiral arm count and far-side geometry remain active research topics; this 3D view is a scientifically informed reconstruction.',
    position: [0, 0, 0],
    cameraPosition: [0, 44, 72],
    accentColor: '#75C8FF',
  },
  {
    id: 'sgr-a-star',
    name: 'Sagittarius A*',
    category: 'Supermassive Black Hole · Galactic Centre',
    classification: 'Supermassive Black Hole (Sgr A*)',
    locationInGalaxy: 'Exact dynamical centre of the Milky Way',
    distanceFromCenterLy: '0 ly (~26,700 ly from Earth)',
    physicalCharacteristics: [
      'Mass: approximately 4.3 million solar masses (stellar orbit & EHT estimates).',
      'Event horizon diameter: ~24 million km (~0.16 AU).',
      'Surrounded by the fast-moving S-star cluster (e.g., S2 peaking near 7,650 km/s).',
    ],
    description:
      'The supermassive black hole anchoring the Galactic Centre. First directly imaged at radio wavelengths by the Event Horizon Telescope (2022), its compact shadow is surrounded by superheated, gravitationally lensed plasma shown here as an illustrative scientific visualization.',
    facts: [
      'Rendered with a magnified local exploration camera; true relative size is far smaller than the galactic bulge.',
      'Does not control distant spiral-arm orbits alone—the galaxy’s bulk mass drives the outer rotation curve.',
    ],
    uncertaintyNote:
      'Accretion disk glow and lensing arches are an illustrative relativistic visualization inspired by EHT (2022), not a direct photograph.',
    position: [0, 0, 0],
    cameraPosition: [0, 1.35, 5.2],
    accentColor: '#FFB86B',
  },
  {
    id: 'galactic-center',
    name: 'Galactic Centre & Bar',
    category: 'Central Bulge · Elongated Bar',
    classification: 'Triaxial Bulge, Galactic Bar & Central Molecular Zone',
    locationInGalaxy: 'Inner ~13,500 ly radius around Sgr A*',
    distanceFromCenterLy: '0 – 13,500 ly (~26,700 ly from Earth)',
    physicalCharacteristics: [
      'Central bar stretches ~27,000 ly long, tilted ~27° relative to Earth’s line of sight.',
      'Contains dense older golden-amber Population II stars and red giants.',
      'Harbors the Central Molecular Zone—millions of solar masses of dense turbulent gas.',
    ],
    description:
      'The blazing, densely populated heart of the Milky Way. Gravity inside the elongated central bar funnels cold interstellar gas inward along dusty lanes, fueling bursts of star formation around the luminous nuclear bulge.',
    facts: [
      'Stellar density near the inner core exceeds millions of stars per cubic parsec.',
      'Thick foreground dust blocks visible light from Earth; infrared & radio pierce through.',
    ],
    uncertaintyNote:
      'Bar angle (~25°–30°) and vertical boxy/peanut bulge thickness are constrained by infrared star-count surveys.',
    position: [0, 0, 0],
    cameraPosition: [6.5, 9.5, 21.5],
    accentColor: '#FFD6A0',
  },
  {
    id: 'solar-system-loc',
    name: 'Orion Spur (Solar System)',
    category: 'Local Minor Arm · Our Home',
    classification: 'Minor Spiral Arm / Local Spur',
    locationInGalaxy: 'Between the Sagittarius and Perseus Arms',
    distanceFromCenterLy: '~26,700 ± 1,000 ly from Galactic Centre',
    physicalCharacteristics: [
      'Approximate width: ~3,500 ly; length: ~10,000–20,000 ly.',
      'Solar orbital velocity: ~230 km/s (~828,000 km/h) around the Milky Way.',
      'Full galactic year: approximately 225–250 million Earth years.',
    ],
    description:
      'Our cosmic neighborhood nestled along the inner edge of the Orion–Cygnus Spur. Rich in bright young blue stars, reflection nebulae, and nearby star nurseries such as the Orion Nebula (M42).',
    facts: [
      'Positioned roughly 55–65 light-years north of the galactic mid-plane.',
      'Moving slightly inward and upward as it oscillates gently through the disk.',
    ],
    uncertaintyNote:
      'Distance to Galactic Centre is measured around 26,670–26,700 ly by VLBI parallax and GRAVITY interferometry.',
    position: [0, 0.25, 19.2],
    cameraPosition: [7.5, 8.5, 31.0],
    accentColor: '#55C7FF',
  },
  {
    id: 'scutum-centaurus',
    name: 'Scutum–Centaurus Arm',
    category: 'Major Spiral Arm',
    classification: 'Primary Logarithmic Spiral Arm',
    locationInGalaxy: 'Sweeping from near end of the central bar',
    distanceFromCenterLy: '~13,000 – 45,000 ly',
    physicalCharacteristics: [
      'One of two dominant primary arms alongside Perseus in the two-arm infrared backbone.',
      'Hosts massive young red supergiant clusters and dense molecular cloud complexes.',
      'Broadens gradually as it wraps outward toward the far side of the disk.',
    ],
    description:
      'A colossal river of stars, dark dust filaments, and star-forming nebulae arching out from the near tip of the Milky Way’s central bar.',
    facts: [
      'Balanced roughly opposite the galactic bar by the sweeping Perseus Arm.',
      'Rich in energetic supernova remnants and massive OB star associations.',
    ],
    uncertaintyNote:
      'Far-side arm tracing beyond the Galactic Centre relies primarily on radio H I and CO gas velocity models.',
    position: [15.5, 0, 12.0],
    cameraPosition: [27.0, 15.0, 26.0],
    accentColor: '#A78BFA',
  },
  {
    id: 'perseus-arm',
    name: 'Perseus Arm',
    category: 'Major Spiral Arm',
    classification: 'Primary Logarithmic Spiral Arm',
    locationInGalaxy: 'Outer spiral arm arching past the Solar System',
    distanceFromCenterLy: '~20,000 – 50,000 ly',
    physicalCharacteristics: [
      'Lies roughly 6,400 ly outward from Earth toward the constellation Perseus.',
      'Contains iconic astronomical objects including the Crab Nebula (M1) and Double Cluster.',
      'Traced by young open clusters, luminous H II regions, and molecular dust arcs.',
    ],
    description:
      'The Milky Way’s other major spiral arm, wrapping dramatically around our outer celestial sky and showcasing abundant blue reflection nebulosity and young OB associations.',
    facts: [
      'Primary outer anchor of the galactic disk’s spiral density wave structure.',
      'Visible from Earth as the rich winter Milky Way arc stretching through Cassiopeia and Perseus.',
    ],
    uncertaintyNote:
      'Individual cloud distances along the arm are measured via maser trigonometric parallaxes.',
    position: [-14.0, 0, 24.5],
    cameraPosition: [-25.0, 16.0, 42.0],
    accentColor: '#7CCBFF',
  },
  {
    id: 'sagittarius-arm',
    name: 'Sagittarius Arm',
    category: 'Secondary Spiral Arm',
    classification: 'Inner Spiral Arm (Carina–Sagittarius)',
    locationInGalaxy: 'Between the Solar System and Galactic Centre',
    distanceFromCenterLy: '~18,000 – 32,000 ly',
    physicalCharacteristics: [
      'Packed with prolific H II emission nurseries: Eagle (M16), Lagoon (M8), Trifid (M20), and Carina (NGC 3372).',
      'Displays a prominent ~3,000-ly spur/break tilted sharply from the main spiral pitch angle.',
    ],
    description:
      'An inner spiral arm shining brightly between Earth and the Galactic Centre, laced with glowing magenta hydrogen regions and dark star-forming dust lanes.',
    facts: [
      'Appears denser in gas and young blue stars than older infrared red-giant counts.',
      'Many of the brightest nebulae in Earth’s summer sky reside along this arm.',
    ],
    uncertaintyNote:
      'Spitzer infrared counts suggest Sagittarius is slightly weaker in old-star mass density than Scutum–Centaurus.',
    position: [-12.0, 0, 10.5],
    cameraPosition: [-24.0, 14.0, 25.0],
    accentColor: '#E07AA8',
  },
  {
    id: 'norma-outer',
    name: 'Norma–Outer Arm',
    category: 'Outer Spiral Arm',
    classification: 'Secondary Outer Spiral Arm',
    locationInGalaxy: 'Distant outer rim of the stellar disk',
    distanceFromCenterLy: '~38,000 – 55,000 ly',
    physicalCharacteristics: [
      'Lower stellar density than inner arms with diffuse violet-blue interstellar gas.',
      'Traces the outer transition where active star formation gradually tapers off.',
    ],
    description:
      'A sweeping, tenuous outer spiral arm extending from the inner Norma segment outward along the faint perimeter of the Milky Way’s visible stellar disk.',
    facts: [
      'Marks the frontier before the diffuse galactic halo dominates stellar populations.',
      'Outer disk gas displays a subtle gentle S-shaped warp above and below the plane.',
    ],
    uncertaintyNote:
      'Least precisely mapped major arm due to interstellar dust extinction across the galactic plane.',
    position: [28.0, 0, -18.0],
    cameraPosition: [42.0, 18.0, -32.0],
    accentColor: '#6D8BD9',
  },
  {
    id: 'star-forming-complex',
    name: 'W51 Star-Forming Complex',
    category: 'Giant H II Region · Nursery',
    classification: 'Massive Giant Molecular Cloud & H II Complex',
    locationInGalaxy: 'Inner tangent of the Sagittarius Arm',
    distanceFromCenterLy: '~21,000 ly (~17,000 ly from Earth)',
    physicalCharacteristics: [
      'Spans roughly 300 ly across with over a million solar masses of molecular gas.',
      'Shines intensely in radio and infrared due to hundreds of newborn massive OB stars.',
    ],
    description:
      'One of the largest and most luminous star-forming factories in the Milky Way, buried behind thick interstellar dust clouds along the Sagittarius Arm tangent.',
    facts: [
      'Representative marker highlighting ionized H II emission pockets distributed along all four arms.',
      'Forms stars at rates far higher than nearby Orion or Taurus nurseries.',
    ],
    uncertaintyNote:
      'Position shown is plotted schematically along the model Sagittarius Arm curve.',
    position: [12.5, 0.2, -9.5],
    cameraPosition: [21.5, 9.5, -18.5],
    accentColor: '#F472B6',
  },
  {
    id: 'halo-globulars',
    name: 'Galactic Halo & Globulars',
    category: 'Ancient Spherical Halo',
    classification: 'Population II Stellar Halo & Globular Cluster System',
    locationInGalaxy: 'Spherical envelope extending >100,000 ly above/below disk',
    distanceFromCenterLy: '~16,000 – 120,000+ ly',
    physicalCharacteristics: [
      'Hosts ~150–180 tightly bound ancient globular clusters aged 10–13+ billion years.',
      'Contains metal-poor older stars moving on tilted, highly eccentric 3D orbits.',
    ],
    description:
      'A vast translucent sphere of ancient stars and dense globular clusters enveloping the flattened spiral disk—preserving fossil clues to the Milky Way’s earliest formation epochs.',
    facts: [
      'Omega Centauri (NGC 5139), the largest halo cluster, contains ~10 million stars.',
      'Halo orbits tilt at every inclination instead of following the flat spiral plane.',
    ],
    uncertaintyNote:
      'Cluster positions in the 3D scene represent an illustrative distribution of the Milky Way’s halo population.',
    position: [-19.0, 9.5, -13.0],
    cameraPosition: [-34.0, 22.0, -27.0],
    accentColor: '#FCD34D',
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
