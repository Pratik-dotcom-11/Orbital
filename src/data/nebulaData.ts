/**
 * Catalog of 8 individually reconstructed 3D Nebula Exploration environments.
 * Every object carries its own morphology, verified NASA/ESA/JPL reference metrics,
 * clickable feature focus targets, and source attribution.
 *
 * Scientific honesty note: Visuals are artistic 3D volumetric-style reconstructions
 * guided by Hubble, JWST, and ground-based astronomical reference imagery — NOT direct
 * measured 3D maps or raw telescope photographs.
 */

export type NebulaFilterMode = 'visible' | 'h-alpha' | 'o-iii' | 'infrared';

export type NebulaArchetype =
  | 'diffuse'
  | 'pillars'
  | 'cosmic-cliffs'
  | 'supernova-web'
  | 'ring-torus'
  | 'eye-helix'
  | 'dark-silhouette'
  | 'lagoon-hourglass';

export interface NebulaFeature {
  id: string;
  label: string;
  position: [number, number, number];
  cameraPosition: [number, number, number];
  hint: string;
}

export interface NebulaSpec {
  id: string;
  name: string;
  designation: string;
  constellation: string;
  classification: string;
  archetype: NebulaArchetype;
  distanceLy: string;
  angularSize: string;
  physicalSpan: string;
  coordinates: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  coreColor: string;
  seed: number;
  description: string;
  physicalCharacteristics: string[];
  discoveryInfo: string;
  imageryDisclaimer: string;
  referenceSources: string[];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  features: NebulaFeature[];
}

export const NEBULA_CATALOG: NebulaSpec[] = [
  {
    id: 'orion-m42',
    name: 'Orion Nebula',
    designation: 'M42 · NGC 1976',
    constellation: 'Orion',
    classification: 'Diffuse Emission / Reflection Nebula',
    archetype: 'diffuse',
    distanceLy: '~1,344 ± 20 ly',
    angularSize: '85′ × 60′',
    physicalSpan: '~24 ly diameter',
    coordinates: 'RA 05h 35m 17s · Dec −05° 23′ 28″',
    primaryColor: '#7A359E',
    secondaryColor: '#D94C84',
    accentColor: '#56B8FF',
    coreColor: '#E4F3FF',
    seed: 1.7,
    description:
      'The closest massive star-forming region to Earth. Intense ultraviolet radiation from the four blazing OB stars of the Trapezium Cluster carves an asymmetric glowing blister cavity out of the Orion Molecular Cloud.',
    physicalCharacteristics: [
      'Hosts ~700 young stars and over 150 protoplanetary disks ("proplyds").',
      'Blue-violet regions show reflected starlight off fine interstellar dust; magenta-red glows from H-alpha emission.',
      'Crossed by the dark "Fishmouth" molecular dust bay obscuring light northeast of the Trapezium.',
    ],
    discoveryInfo: 'Recorded by Nicolas-Claude Fabri de Peiresc in 1610; catalogued by Charles Messier in 1769.',
    imageryDisclaimer:
      'Artistic 3D reconstruction guided by Hubble & JWST Orion Nebula (M42) imagery. 3D depth is inferred, not directly measured.',
    referenceSources: ['NASA Science (M42)', 'ESA/Hubble Heritage', 'JWST NIRCam (ESA/NASA/CSA)'],
    cameraPosition: [0.5, 2.0, 26],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'trapezium',
        label: 'Trapezium Cluster',
        position: [0.4, 0.3, 0.8],
        cameraPosition: [1.5, 1.0, 10.5],
        hint: 'Young central OB star quartet sculpting the glowing cavity',
      },
      {
        id: 'fishmouth',
        label: 'Dark Dust Bay',
        position: [-3.8, 1.4, 2.2],
        cameraPosition: [-7.5, 2.6, 14.5],
        hint: 'Dense obscuring molecular cloud encroaching across the bright core',
      },
    ],
  },
  {
    id: 'eagle-m16',
    name: 'Eagle Nebula',
    designation: 'M16 · NGC 6611',
    constellation: 'Serpens',
    classification: 'Emission Nebula & H II Region',
    archetype: 'pillars',
    distanceLy: '~5,700 ± 400 ly',
    angularSize: '7′ (pillars ~4–5 ly tall)',
    physicalSpan: '70 × 55 ly',
    coordinates: 'RA 18h 18m 48s · Dec −13° 49′ 00″',
    primaryColor: '#1C5B78',
    secondaryColor: '#D17D3B',
    accentColor: '#5CCEFF',
    coreColor: '#FFE5B4',
    seed: 4.3,
    description:
      'Iconic for the "Pillars of Creation"—three towering trunks of dense molecular hydrogen and cold cosmic dust gradually eroded by intense ultraviolet winds pouring down from the young open cluster NGC 6611.',
    physicalCharacteristics: [
      'Tallest left pillar stretches roughly 4 to 5 light-years from base to evaporating tip.',
      'Evaporating gaseous globules (EGGs) at pillar crowns harbor newly forming stars.',
      'Golden-amber glowing rims trace ionization fronts against a deep cyan [O III] cavity.',
    ],
    discoveryInfo: 'Discovered by Jean-Philippe de Chéseaux in 1745; Pillars made famous by Hubble (1995, 2014) and JWST (2022).',
    imageryDisclaimer:
      'Artistic 3D reconstruction inspired by M16 Hubble/JWST Pillar imagery. Depth is an illustrative scientific approximation.',
    referenceSources: ['NASA/ESA Hubble (M16)', 'JWST NIRCam & MIRI', 'NASA Science'],
    cameraPosition: [1.5, 1.6, 23],
    cameraTarget: [-0.2, 0.2, 0],
    features: [
      {
        id: 'pillar-tall',
        label: 'Left Pillar Crown',
        position: [-3.4, 3.6, 0.9],
        cameraPosition: [-5.5, 4.4, 10.5],
        hint: 'Dense star-forming globules eroding in harsh UV starlight',
      },
      {
        id: 'pillars-wide',
        label: 'Pillars Overview',
        position: [-0.2, 0.2, 0],
        cameraPosition: [1.5, 1.6, 23],
        hint: 'Full three-pillar silhouette sculpted from molecular dust',
      },
    ],
  },
  {
    id: 'carina-ngc3372',
    name: 'Carina Nebula',
    designation: 'NGC 3372 · Caldwell 92',
    constellation: 'Carina',
    classification: 'Giant H II Complex & Emission Nebula',
    archetype: 'cosmic-cliffs',
    distanceLy: '~8,500 ly (approx.)',
    angularSize: '120′ × 120′',
    physicalSpan: '~300 ly across',
    coordinates: 'RA 10h 45m 08s · Dec −59° 52′ 04″',
    primaryColor: '#194D7A',
    secondaryColor: '#D97736',
    accentColor: '#6CD4F8',
    coreColor: '#FFE1B5',
    seed: 7.9,
    description:
      'One of the largest diffuse star-forming complexes in the Milky Way—over four times larger than Orion. Dominated by the immense sculpted dust wall known as the Cosmic Cliffs and the luminous hypergiant Eta Carinae.',
    physicalCharacteristics: [
      'Contains more than 14,000 stars, including several of our galaxy’s most massive O-type stars.',
      'Sweeping dust cliffs rise up to 7 light-years high along the edge of NGC 3324.',
      'Bright upper blue ionized gas contrasts sharply against hot golden-orange dust ridges below.',
    ],
    discoveryInfo: 'First catalogued by Nicolas-Louis de Lacaille from South Africa in 1752.',
    imageryDisclaimer:
      'Artistic 3D reconstruction inspired by JWST Cosmic Cliffs (NGC 3324) and Hubble Carina imagery.',
    referenceSources: ['JWST Early Release (Cosmic Cliffs)', 'NASA/ESA Hubble', 'NASA Science'],
    cameraPosition: [0, 2.2, 29],
    cameraTarget: [0, -0.4, 0],
    features: [
      {
        id: 'cosmic-cliffs',
        label: 'Cosmic Cliffs Ridge',
        position: [0.5, -1.5, 1.2],
        cameraPosition: [1.5, 1.2, 13.5],
        hint: 'Towering golden-amber gas wall carved by blazing UV radiation',
      },
      {
        id: 'eta-carinae',
        label: 'Eta Carinae Glow',
        position: [7.8, 4.8, -1.5],
        cameraPosition: [9.5, 5.4, 11.5],
        hint: 'Bi-lobed luminous outflow around the volatile hypergiant star system',
      },
    ],
  },
  {
    id: 'crab-m1',
    name: 'Crab Nebula',
    designation: 'M1 · NGC 1952',
    constellation: 'Taurus',
    classification: 'Pulsar Wind Supernova Remnant',
    archetype: 'supernova-web',
    distanceLy: '~6,500 ± 1,600 ly',
    angularSize: '6′ × 4′',
    physicalSpan: '~11 ly diameter',
    coordinates: 'RA 05h 34m 32s · Dec +22° 00′ 52″',
    primaryColor: '#2E72C4',
    secondaryColor: '#E85A3C',
    accentColor: '#7BD8FF',
    coreColor: '#F0F9FF',
    seed: 11.2,
    description:
      'Tangled expanding debris shell left by the historic supernova of 1054 CE. At its heart spins the Crab Pulsar—a city-sized neutron star rotating 30.2 times every second, powering an eerie blue synchrotron wind nebula.',
    physicalCharacteristics: [
      'Expands outward at roughly 1,500 km/s (~0.5% the speed of light).',
      'Reddish-orange web consists of hydrogen, sulfur, and nitrogen filaments.',
      'Central electric-blue haze originates from relativistic electrons spiraling in magnetic fields.',
    ],
    discoveryInfo: 'Recorded as a bright "guest star" in 1054 CE; rediscovered telescopically by John Bevis in 1731.',
    imageryDisclaimer:
      'Artistic 3D supernova filament model inspired by Hubble/Chandra/JWST composite views of M1.',
    referenceSources: ['NASA/ESA Hubble (M1)', 'Chandra X-ray Observatory', 'JWST NIRCam (2023)'],
    cameraPosition: [0, 1.5, 22],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'pulsar',
        label: 'Crab Pulsar Core',
        position: [0, 0, 0],
        cameraPosition: [1.8, 1.2, 8.8],
        hint: 'Fast-spinning neutron star driving polar jets and synchrotron glow',
      },
      {
        id: 'filaments',
        label: 'Outer Filament Web',
        position: [4.2, 2.5, 2.0],
        cameraPosition: [8.8, 4.2, 14.2],
        hint: 'Tangled supernova ejecta enriched with heavy elements',
      },
    ],
  },
  {
    id: 'ring-m57',
    name: 'Ring Nebula',
    designation: 'M57 · NGC 6720',
    constellation: 'Lyra',
    classification: 'Planetary Nebula',
    archetype: 'ring-torus',
    distanceLy: '~2,567 ± 120 ly',
    angularSize: '2.5′ × 2.0′',
    physicalSpan: '~2.6 ly diameter',
    coordinates: 'RA 18h 53m 35s · Dec +33° 01′ 45″',
    primaryColor: '#28A8B8',
    secondaryColor: '#D95742',
    accentColor: '#7BE8F5',
    coreColor: '#F5FBFF',
    seed: 15.6,
    description:
      'An incandescent barrel-shaped shell of gas shed by a dying Sun-like star. Viewed almost down the polar axis, it presents an iconic hollow elliptical ring framing a sizzling central white dwarf.',
    physicalCharacteristics: [
      'Central white dwarf reaches surface temperatures near 120,000 K.',
      'Hollow blue-green interior traces doubly ionized oxygen and helium.',
      'Crimson-amber outer rim glows with nitrogen, sulfur, and hydrogen emission.',
    ],
    discoveryInfo: 'Discovered in 1779 by Charles Messier and Antoine Darquier de Pellepoix.',
    imageryDisclaimer:
      'Artistic 3D barrel-torus reconstruction modeled after M57 Hubble & JWST NIRCam observations.',
    referenceSources: ['ESA/Hubble Heritage', 'JWST NIRCam & MIRI (2023)', 'NASA Science'],
    cameraPosition: [0.5, 4.8, 19.5],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'white-dwarf',
        label: 'Central White Dwarf',
        position: [0, 0, 0],
        cameraPosition: [0.4, 2.2, 8.8],
        hint: 'Ultra-hot stellar remnant illuminating the hollow cavity',
      },
      {
        id: 'outer-rim',
        label: 'Ionized Barrel Rim',
        position: [4.8, 0.2, 0.5],
        cameraPosition: [9.5, 5.2, 13.5],
        hint: 'Layered elliptical shells of expanding stellar ejecta',
      },
    ],
  },
  {
    id: 'helix-ngc7293',
    name: 'Helix Nebula',
    designation: 'NGC 7293 · Caldwell 63',
    constellation: 'Aquarius',
    classification: 'Planetary Nebula',
    archetype: 'eye-helix',
    distanceLy: '~655 ± 13 ly',
    angularSize: '25′ (outer halo)',
    physicalSpan: '~5.7 ly across',
    coordinates: 'RA 22h 29m 38s · Dec −20° 50′ 14″',
    primaryColor: '#258EB0',
    secondaryColor: '#D95D3A',
    accentColor: '#66DCF5',
    coreColor: '#EAF6FF',
    seed: 19.4,
    description:
      'One of the nearest bright planetary nebulae to Earth, famed for its concentric eye-like double shells and roughly 40,000 dense radial cometary knots pointing away from its central white dwarf.',
    physicalCharacteristics: [
      'Expansion age estimated around 10,600 years.',
      'Cometary knots each have heads larger than our entire Solar System’s planetary zone.',
      'Outer crimson-orange shell frames a luminous blue-green oxygen interior.',
    ],
    discoveryInfo: 'Discovered by Karl Ludwig Harding prior to 1824.',
    imageryDisclaimer:
      'Artistic 3D multi-shell reconstruction incorporating radial cometary knots guided by Hubble/Spitzer/VISTA imagery.',
    referenceSources: ['NASA/ESA Hubble (NGC 7293)', 'NASA Spitzer Space Telescope', 'ESO/VISTA'],
    cameraPosition: [0, 1.8, 22],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'cometary-knots',
        label: 'Cometary Knots',
        position: [4.8, 1.2, 0.6],
        cameraPosition: [6.8, 2.2, 11.2],
        hint: 'Dense gas globules with radial wind-swept tails',
      },
      {
        id: 'helix-core',
        label: 'White Dwarf Cavity',
        position: [0, 0, 0],
        cameraPosition: [0, 1.2, 9.5],
        hint: 'Central ionizing stellar remnant inside the blue-green core',
      },
    ],
  },
  {
    id: 'horsehead-ic434',
    name: 'Horsehead Nebula',
    designation: 'Barnard 33 · IC 434',
    constellation: 'Orion',
    classification: 'Dark Molecular Cloud',
    archetype: 'dark-silhouette',
    distanceLy: '~1,375 ± 70 ly',
    angularSize: '8′ × 6′',
    physicalSpan: '~3.5 ly tall',
    coordinates: 'RA 05h 40m 59s · Dec −02° 27′ 30″',
    primaryColor: '#8F2132',
    secondaryColor: '#D94356',
    accentColor: '#FF858C',
    coreColor: '#FFE5E0',
    seed: 23.1,
    description:
      'An unmistakable dark horse-head-shaped pillar of cold molecular hydrogen and thick interstellar dust, dramatically silhouetted against the glowing crimson H-alpha emission curtain of IC 434 illuminated from above by Sigma Orionis.',
    physicalCharacteristics: [
      'Contains roughly 27 solar masses of cold dense dust and gas blocking background starlight.',
      'Thin bright rim traces intense ultraviolet erosion from nearby Sigma Orionis.',
      'Anchored in the dense dark molecular wall below with warm reflection wisps nearby.',
    ],
    discoveryInfo: 'First recorded in 1888 by Williamina Fleming on a Harvard College Observatory plate.',
    imageryDisclaimer:
      'Artistic layered 3D silhouette reconstruction guided by Hubble, Euclid, and JWST views of Barnard 33 & IC 434.',
    referenceSources: ['ESA/Hubble (Barnard 33)', 'JWST NIRCam (2024)', 'ESA Euclid / NASA'],
    cameraPosition: [0.4, 0.8, 22],
    cameraTarget: [0, -0.2, 0],
    features: [
      {
        id: 'head-crest',
        label: 'Barnard 33 Crest',
        position: [0.4, 1.8, 1.0],
        cameraPosition: [2.2, 2.6, 11.2],
        hint: 'UV-eroded ridge silhouette glowing against IC 434',
      },
      {
        id: 'ic434-wall',
        label: 'IC 434 Curtain',
        position: [-4.8, 3.2, -4.5],
        cameraPosition: [-2.5, 2.2, 20.5],
        hint: 'Glowing hydrogen-alpha emission backdrop lit by Sigma Orionis',
      },
    ],
  },
  {
    id: 'lagoon-m8',
    name: 'Lagoon Nebula',
    designation: 'M8 · NGC 6523',
    constellation: 'Sagittarius',
    classification: 'Giant Interstellar Cloud / H II Region',
    archetype: 'lagoon-hourglass',
    distanceLy: '~4,100 ± 400 ly',
    angularSize: '90′ × 40′',
    physicalSpan: '110 × 50 ly',
    coordinates: 'RA 18h 03m 37s · Dec −24° 23′ 12″',
    primaryColor: '#8F2D63',
    secondaryColor: '#EB6D58',
    accentColor: '#75C8FF',
    coreColor: '#FFF2E0',
    seed: 27.8,
    description:
      'A vast glowing pink-magenta star-forming complex divided by a sweeping dark molecular dust channel resembling a cosmic lagoon. Energized on the east by open cluster NGC 6530 and on the west by the brilliant Hourglass region around Herschel 36.',
    physicalCharacteristics: [
      'Home to the twisted, blistering Hourglass core lit by young O-star Herschel 36.',
      'Contains numerous compact dark Bok globules collapsing into new stars.',
      'One of only two star-forming nebulae faintly visible to the unaided eye from mid-northern latitudes.',
    ],
    discoveryInfo: 'Discovered by Giovanni Battista Hodierna before 1654.',
    imageryDisclaimer:
      'Artistic 3D reconstruction guided by Hubble 28th Anniversary M8 / Hourglass imagery and ESO views.',
    referenceSources: ['NASA/ESA Hubble (Lagoon)', 'ESO/VLT Survey', 'NASA Science'],
    cameraPosition: [1.5, 1.5, 25],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'hourglass',
        label: 'Hourglass Core',
        position: [-3.4, -0.4, 0.8],
        cameraPosition: [-4.6, 0.4, 10.2],
        hint: 'Intensely luminous twisted core powered by Herschel 36',
      },
      {
        id: 'ngc6530',
        label: 'Cluster NGC 6530',
        position: [5.4, 0.8, 1.2],
        cameraPosition: [8.2, 2.0, 12.8],
        hint: 'Hot young open star cluster illuminating the eastern cloud bank',
      },
    ],
  },
];

export const NEBULA_FILTER_MODES: Array<{ id: NebulaFilterMode; label: string; tint: string; hint: string }> = [
  { id: 'visible', label: 'Visible', tint: '#FFFFFF', hint: 'Illustrative broadband optical palette' },
  { id: 'h-alpha', label: 'H-Alpha (656 nm)', tint: '#FF5E6C', hint: 'Illustrative ionized hydrogen view' },
  { id: 'o-iii', label: 'O-III (501 nm)', tint: '#42E0F5', hint: 'Illustrative doubly ionized oxygen view' },
  { id: 'infrared', label: 'Infrared', tint: '#FFAA5C', hint: 'Illustrative dust-penetrating IR palette' },
];

export function getNebulaById(id: string): NebulaSpec {
  return NEBULA_CATALOG.find((n) => n.id === id) ?? NEBULA_CATALOG[0];
}
