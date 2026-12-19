/**
 * Catalog of 8 individually reconstructed 3D/2.5D Nebula Exploration environments.
 * Every object loads its genuine NASA/ESA/Hubble, JWST, or ESO/VLT reference photograph
 * stored locally in /public/nebulae/ with accurate aspect ratio, verified metadata,
 * pixel-aligned feature focus targets, and full source attribution.
 *
 * Scientific honesty note: Photographs are real observatory releases. The 2.5D relief
 * depth and layered atmospheric veils are artistic, scientifically informed approximations
 * — NOT direct measured 3D volumetric scans.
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
  imageUrl: string;
  imageAspect: number;
  irImageUrl?: string;
  sourceCredit: string;
  irSourceCredit?: string;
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
    imageUrl: '/nebulae/orion-m42.jpg',
    imageAspect: 1.0,
    sourceCredit: 'NASA, ESA, M. Robberto (STScI/ESA) and the Hubble Space Telescope Orion Treasury Project Team (heic0601a)',
    distanceLy: '~1,344 ± 20 ly',
    angularSize: '85′ × 60′',
    physicalSpan: '~24 ly diameter',
    coordinates: 'RA 05h 35m 17s · Dec −05° 23′ 28″',
    primaryColor: '#7A359E',
    secondaryColor: '#D94C84',
    accentColor: '#56B8FF',
    coreColor: '#FFF3E4',
    seed: 1.7,
    description:
      'The closest massive star-forming region to Earth. Intense ultraviolet radiation from the four blazing OB stars of the Trapezium Cluster carves an asymmetric glowing blister cavern out of the Orion Molecular Cloud.',
    physicalCharacteristics: [
      'Hosts ~700 young stars and over 150 protoplanetary disks ("proplyds").',
      'Red-orange hydrogen emission frames luminous pink and blue-violet reflected dust.',
      'Dark molecular ridges curve inward around the radiant central Trapezium cavern.',
    ],
    discoveryInfo: 'Recorded by Nicolas-Claude Fabri de Peiresc in 1610; catalogued by Charles Messier in 1769.',
    imageryDisclaimer:
      'Based on genuine NASA/ESA Hubble mosaic (heic0601a). Depth relief and parallax veils are an artistic 2.5D visualization, not a measured 3D scan.',
    referenceSources: ['NASA/ESA Hubble (heic0601a)', 'NASA Science (M42)', 'STScI Orion Treasury'],
    cameraPosition: [0.4, 0.8, 22.5],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'trapezium',
        label: 'Trapezium Cluster',
        position: [-0.3, -0.8, -0.6],
        cameraPosition: [0.6, -0.2, 9.8],
        hint: 'Young central OB star quartet sculpting the luminous blister cavern',
      },
      {
        id: 'fishmouth',
        label: 'Dark Dust Bay',
        position: [-3.8, 3.6, 0.9],
        cameraPosition: [-5.6, 4.2, 12.2],
        hint: 'Dense dark dust lanes and adjacent glowing cavity of De Mairan’s Nebula (M43)',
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
    imageUrl: '/nebulae/eagle-m16.jpg',
    imageAspect: 0.9588,
    irImageUrl: '/nebulae/eagle-m16-ir.jpg',
    sourceCredit: 'NASA, ESA, and the Hubble Heritage Team (STScI/AURA) — heic1501a',
    irSourceCredit: 'NASA, ESA, CSA, STScI — JWST NIRCam (weic2216a)',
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
      'Iconic for the "Pillars of Creation"—three towering columns of dense molecular hydrogen and cosmic dust gradually sculpted by intense ultraviolet winds pouring down from the young open cluster NGC 6611.',
    physicalCharacteristics: [
      'Tallest left pillar stretches roughly 4 to 5 light-years from base to evaporating tip.',
      'Evaporating gaseous globules (EGGs) at pillar crowns harbor newly forming stars.',
      'Switch to Infrared to cross-fade from Hubble optical directly to JWST NIRCam imagery.',
    ],
    discoveryInfo: 'Discovered by Jean-Philippe de Chéseaux in 1745; Pillars made famous by Hubble (1995, 2014) and JWST (2022).',
    imageryDisclaimer:
      'Uses real Hubble (heic1501a) & JWST NIRCam (weic2216a) imagery. 2.5D pillar depth extrusion is an illustrative reconstruction.',
    referenceSources: ['NASA/ESA Hubble (heic1501a)', 'JWST NIRCam (weic2216a)', 'NASA Science'],
    cameraPosition: [0.8, 0.9, 22.8],
    cameraTarget: [0, 0.2, 0],
    features: [
      {
        id: 'pillar-tall',
        label: 'Left Pillar Crown',
        position: [-1.8, 4.4, 1.2],
        cameraPosition: [-3.2, 4.9, 10.2],
        hint: 'Dense star-forming globules eroding in harsh ultraviolet starlight',
      },
      {
        id: 'pillars-wide',
        label: 'Pillars Overview',
        position: [0, 0.2, 0],
        cameraPosition: [0.8, 0.9, 22.8],
        hint: 'Full three-pillar silhouette rising from the dark molecular shelf',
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
    imageUrl: '/nebulae/carina-ngc3372.jpg',
    imageAspect: 1.7274,
    sourceCredit: 'NASA, ESA, CSA, and STScI — JWST NIRCam Cosmic Cliffs (weic2205a)',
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
      'One of the largest diffuse star-forming complexes in the Milky Way. This sweeping view showcases the "Cosmic Cliffs"—a colossal wall of dust and gas along the rim of star cluster NGC 3324 carved by intense stellar winds.',
    physicalCharacteristics: [
      'Contains more than 14,000 stars, including several of our galaxy’s most massive O-type stars.',
      'Tallest gaseous ridges climb roughly 7 light-years high from valley floor to ionized crest.',
      'Bright upper blue-white ionized cavity contrasts sharply against golden-orange cliffs.',
    ],
    discoveryInfo: 'First catalogued by Nicolas-Louis de Lacaille from South Africa in 1752; Cosmic Cliffs unveiled by JWST in 2022.',
    imageryDisclaimer:
      'Uses real JWST NIRCam Cosmic Cliffs release (weic2205a). Depth relief and parallax layers are an illustrative 2.5D visualization.',
    referenceSources: ['JWST NIRCam (weic2205a)', 'STScI / NASA / ESA / CSA', 'NASA Science'],
    cameraPosition: [0, 0.8, 22.8],
    cameraTarget: [0, -0.2, 0],
    features: [
      {
        id: 'cosmic-cliffs',
        label: 'Cosmic Cliffs Ridge',
        position: [0.0, 0.3, 0.9],
        cameraPosition: [0.8, 1.4, 11.4],
        hint: 'Towering golden-amber gas wall carved by blazing UV radiation',
      },
      {
        id: 'eta-carinae',
        label: 'Western Peak Spire',
        position: [-7.2, 2.0, 1.1],
        cameraPosition: [-8.6, 2.8, 11.8],
        hint: 'Dramatic towering mountain-like dust pinnacle on the western rim',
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
    imageUrl: '/nebulae/crab-m1.jpg',
    imageAspect: 1.0,
    irImageUrl: '/nebulae/crab-m1-ir.jpg',
    sourceCredit: 'NASA, ESA, J. Hester and A. Loll (ASU) — Hubble (heic0515a)',
    irSourceCredit: 'NASA, ESA, CSA, STScI, T. Temim (Princeton) — JWST (weic2326a)',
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
      'Tangled expanding debris cage left by the historic supernova of 1054 CE. At its heart spins the Crab Pulsar—a city-sized neutron star rotating 30.2 times every second, powering an eerie blue synchrotron wind nebula.',
    physicalCharacteristics: [
      'Expands outward at roughly 1,500 km/s (~0.5% the speed of light).',
      'Reddish-orange filament web consists of ionized hydrogen, sulfur, and oxygen ejecta.',
      'Switch to Infrared to cross-fade directly to JWST NIRCam filament imagery.',
    ],
    discoveryInfo: 'Recorded as a bright "guest star" in 1054 CE; rediscovered telescopically by John Bevis in 1731.',
    imageryDisclaimer:
      'Uses real Hubble (heic0515a) & JWST NIRCam (weic2326a) imagery. Ellipsoidal shell depth is an artistic 2.5D approximation.',
    referenceSources: ['NASA/ESA Hubble (heic0515a)', 'JWST NIRCam (weic2326a)', 'Chandra X-ray Observatory'],
    cameraPosition: [0.4, 0.5, 22.0],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'pulsar',
        label: 'Crab Pulsar Core',
        position: [0.2, 0.0, -0.3],
        cameraPosition: [0.9, 0.6, 9.2],
        hint: 'Fast-spinning neutron star driving the glowing blue synchrotron wind',
      },
      {
        id: 'filaments',
        label: 'Outer Filament Web',
        position: [3.8, -2.1, 0.7],
        cameraPosition: [6.0, -2.5, 11.4],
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
    imageUrl: '/nebulae/ring-m57.jpg',
    imageAspect: 1.0,
    irImageUrl: '/nebulae/ring-m57-ir.jpg',
    sourceCredit: 'NASA, ESA, and the Hubble Heritage Team (STScI/AURA) — heic1310a',
    irSourceCredit: 'NASA, ESA, CSA, STScI — JWST NIRCam (weic2320b)',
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
      'Switch to Infrared to cross-fade directly to JWST NIRCam radial filament detail.',
    ],
    discoveryInfo: 'Discovered in 1779 by Charles Messier and Antoine Darquier de Pellepoix.',
    imageryDisclaimer:
      'Uses real Hubble (heic1310a) & JWST NIRCam (weic2320b) imagery. Barrel-torus relief depth is an artistic 2.5D visualization.',
    referenceSources: ['NASA/ESA Hubble (heic1310a)', 'JWST NIRCam (weic2320b)', 'NASA Science'],
    cameraPosition: [0.6, 1.4, 21.5],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'white-dwarf',
        label: 'Central White Dwarf',
        position: [0.0, -0.1, -0.7],
        cameraPosition: [0.4, 0.7, 9.2],
        hint: 'Ultra-hot stellar remnant illuminating the hollow blue-green cavity',
      },
      {
        id: 'outer-rim',
        label: 'Ionized Barrel Rim',
        position: [4.2, 0.5, 0.9],
        cameraPosition: [6.4, 1.4, 11.4],
        hint: 'Dense clumpy shell of expanding nitrogen, sulfur, and hydrogen gas',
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
    imageUrl: '/nebulae/helix-ngc7293.jpg',
    imageAspect: 0.9275,
    sourceCredit: 'NASA, ESA, C. R. O’Dell (Vanderbilt University), M. Meixner & P. McCullough (STScI) — opo0432d',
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
      'Cometary knots along the inner rim each span wider than our Solar System’s planetary zone.',
      'Outer crimson-orange shell frames a luminous blue-green oxygen interior.',
    ],
    discoveryInfo: 'Discovered by Karl Ludwig Harding prior to 1824.',
    imageryDisclaimer:
      'Uses real NASA/ESA Hubble mosaic (opo0432d). Concentric cavity depth is an artistic 2.5D visualization.',
    referenceSources: ['NASA/ESA Hubble (opo0432d)', 'STScI / NASA Science', 'ESO/VISTA'],
    cameraPosition: [0.3, 0.8, 22.8],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'cometary-knots',
        label: 'Cometary Knots',
        position: [2.2, -1.9, 0.6],
        cameraPosition: [3.2, -2.1, 10.6],
        hint: 'Dense gas globules with radial wind-swept tails carved into the inner rim',
      },
      {
        id: 'helix-core',
        label: 'White Dwarf Cavity',
        position: [0.1, -0.3, -0.8],
        cameraPosition: [0.3, 0.2, 9.6],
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
    imageUrl: '/nebulae/horsehead-ic434.jpg',
    imageAspect: 0.9719,
    irImageUrl: '/nebulae/horsehead-ic434-ir.jpg',
    sourceCredit: 'ESO / Very Large Telescope (FORS2) — eso0202a',
    irSourceCredit: 'NASA, ESA, and the Hubble Heritage Team (STScI/AURA) — heic1307a',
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
      'An unmistakable dark horse-head-shaped pillar of cold molecular hydrogen and thick interstellar dust, silhouetted against the glowing crimson H-alpha emission curtain of IC 434 illuminated from above by Sigma Orionis.',
    physicalCharacteristics: [
      'Contains roughly 27 solar masses of cold dense dust and gas blocking background starlight.',
      'Thin bright rim traces intense ultraviolet erosion from nearby Sigma Orionis.',
      'Switch to Infrared to cross-fade from ESO optical directly to Hubble WFC3 infrared.',
    ],
    discoveryInfo: 'First recorded in 1888 by Williamina Fleming on a Harvard College Observatory plate.',
    imageryDisclaimer:
      'Uses real ESO/VLT optical (eso0202a) & Hubble WFC3 IR (heic1307a) imagery. Foreground silhouette extrusion is an artistic 2.5D visualization.',
    referenceSources: ['ESO / VLT (eso0202a)', 'NASA/ESA Hubble (heic1307a)', 'NASA Science'],
    cameraPosition: [0.3, 0.5, 22.8],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'head-crest',
        label: 'Barnard 33 Crest',
        position: [0.1, 2.2, 1.2],
        cameraPosition: [1.1, 2.8, 10.6],
        hint: 'UV-eroded upper silhouette glowing softly against IC 434',
      },
      {
        id: 'ic434-wall',
        label: 'IC 434 Curtain',
        position: [-4.2, 4.0, -0.8],
        cameraPosition: [-2.8, 3.0, 17.5],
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
    imageUrl: '/nebulae/lagoon-m8.jpg',
    imageAspect: 0.7931,
    sourceCredit: 'NASA, ESA, STScI — Hubble 28th Anniversary Release (heic1808a)',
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
      'A turbulent star-forming heart of the Lagoon Nebula, where monster young star Herschel 36 blasts through thick pink-magenta, blue, and rust-gold molecular dust ridges carving luminous caverns and billowing gas walls.',
    physicalCharacteristics: [
      'Central super-luminous star Herschel 36 shines roughly 200,000 times brighter than our Sun.',
      'Towering dark dust ridges separate ionized cyan cavities from magenta-orange clouds.',
      'One of only two star-forming nebulae faintly visible to the unaided eye from mid-northern latitudes.',
    ],
    discoveryInfo: 'Discovered by Giovanni Battista Hodierna before 1654; heart detailed by Hubble for its 28th Anniversary (2018).',
    imageryDisclaimer:
      'Uses real NASA/ESA Hubble 28th Anniversary release (heic1808a). Canyon depth and gas layers are an illustrative 2.5D visualization.',
    referenceSources: ['NASA/ESA Hubble (heic1808a)', 'STScI / NASA Science', 'ESO/VLT'],
    cameraPosition: [0.5, 0.5, 24.5],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'hourglass',
        label: 'Herschel 36 Core',
        position: [-0.6, 0.6, -0.5],
        cameraPosition: [-1.2, 1.0, 10.6],
        hint: 'Intensely luminous cavity sculpted by the blazing O-type star Herschel 36',
      },
      {
        id: 'ngc6530',
        label: 'Sculpted Dust Wall',
        position: [2.8, -1.6, 0.9],
        cameraPosition: [4.2, -1.2, 12.6],
        hint: 'Sweeping dark and golden-lit dust ridges carved by stellar radiation',
      },
    ],
  },
];

export const NEBULA_FILTER_MODES: Array<{ id: NebulaFilterMode; label: string; tint: string; hint: string }> = [
  { id: 'visible', label: 'Visible', tint: '#FFFFFF', hint: 'Genuine optical / reference release view' },
  { id: 'h-alpha', label: 'H-Alpha (656 nm)', tint: '#FF5E6C', hint: 'Illustrative ionized hydrogen visualization' },
  { id: 'o-iii', label: 'O-III (501 nm)', tint: '#42E0F5', hint: 'Illustrative doubly ionized oxygen visualization' },
  { id: 'infrared', label: 'Infrared', tint: '#FFAA5C', hint: 'Real JWST/Hubble IR where available, illustrative elsewhere' },
];

export function getNebulaById(id: string): NebulaSpec {
  return NEBULA_CATALOG.find((n) => n.id === id) ?? NEBULA_CATALOG[0];
}
