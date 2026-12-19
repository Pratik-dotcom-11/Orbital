/**
 * Catalog of 8 individually reconstructed 3D/2.5D Nebula Exploration environments.
 * Every object loads its genuine NASA/ESA/Hubble, JWST, or ESO/VLT reference photograph
 * stored locally in /public/nebulae/ with accurate aspect ratio, verified metadata,
 * pixel-aligned interactive astronomical features, 6-stage progressive exploration
 * journeys, and full source attribution.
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

export type NebulaFeatureKind =
  | 'star'
  | 'cloud'
  | 'pillar'
  | 'filament'
  | 'core'
  | 'cavity'
  | 'dust'
  | 'rim';

export interface NebulaFeature {
  id: string;
  label: string;
  kind: NebulaFeatureKind;
  position: [number, number, number];
  cameraPosition: [number, number, number];
  hint: string;
  description: string;
  significance: string;
  radius: number;
  revealRange: [number, number];
  stage: number;
}

export interface NebulaExplorationStage {
  id: number;
  label: string;
  summary: string;
  progressStart: number;
  progressEnd: number;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  focusFeatureId?: string;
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
  explorationStages: NebulaExplorationStage[];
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
    sourceCredit:
      'NASA, ESA, M. Robberto (STScI/ESA) and the Hubble Space Telescope Orion Treasury Project Team (heic0601a)',
    distanceLy: '~1,344 ± 20 ly',
    angularSize: '85′ × 60′',
    physicalSpan: '~24 ly diameter',
    coordinates: 'RA 05h 35m 17s · Dec −05° 23′ 28″',
    primaryColor: '#8057FF',
    secondaryColor: '#EC4899',
    accentColor: '#C084FC',
    coreColor: '#FFF1DA',
    seed: 1.7,
    description:
      'The closest massive star-forming region to Earth. Intense ultraviolet radiation from the four blazing OB stars of the Trapezium Cluster carves an asymmetric glowing blister cavern out of the Orion Molecular Cloud.',
    physicalCharacteristics: [
      'Hosts ~700 young stars and over 150 protoplanetary disks ("proplyds").',
      'Red-orange hydrogen emission frames luminous pink and blue-violet reflected dust.',
      'Dark molecular ridges curve inward around the radiant central Trapezium cavern.',
    ],
    discoveryInfo:
      'Recorded by Nicolas-Claude Fabri de Peiresc in 1610; catalogued by Charles Messier in 1769.',
    imageryDisclaimer:
      'Based on genuine NASA/ESA Hubble mosaic (heic0601a). Depth relief and parallax veils are an artistic 2.5D visualization, not a measured 3D scan.',
    referenceSources: ['NASA/ESA Hubble (heic0601a)', 'NASA Science (M42)', 'STScI Orion Treasury'],
    cameraPosition: [0.4, 0.9, 24.5],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'outer-h-clouds',
        label: 'Outer Hydrogen Clouds',
        kind: 'cloud',
        position: [5.4, 3.2, 0.3],
        cameraPosition: [7.8, 4.1, 14.2],
        hint: 'Sweeping H-alpha emission arcs along the outer northeastern rim',
        description:
          'Diffuse shells of ionized hydrogen gas expanding outward along the illuminated walls of the Orion Molecular Cloud.',
        significance:
          'Traces the outer shock boundary where energetic UV winds from the nebula core compress surrounding cold interstellar gas.',
        radius: 2.3,
        revealRange: [0.16, 0.34],
        stage: 2,
      },
      {
        id: 'reflection-region',
        label: 'Blue-Violet Reflection Region',
        kind: 'cloud',
        position: [3.2, -3.4, 0.4],
        cameraPosition: [6.7, -5.2, 14.8],
        hint: 'Fine dust grains scattering short-wavelength blue starlight',
        description:
          'Delicate lavender and blue-violet veils where micron-sized silicate and carbon dust grains scatter light from nearby hot O- and B-type stars.',
        significance:
          'Demonstrates how cold dust chemistry shapes color variations separately from glowing ionized emission lines.',
        radius: 2.1,
        revealRange: [0.30, 0.48],
        stage: 3,
      },
      {
        id: 'fishmouth',
        label: 'Dark Dust Bay (M43)',
        kind: 'dust',
        position: [-3.8, 3.6, 0.9],
        cameraPosition: [-7.1, 5.3, 14.7],
        hint: 'Dense dark dust lanes framing De Mairan’s Nebula (M43)',
        description:
          'A prominent foreground ridge of cold, opaque molecular dust known as the "Fishmouth" that separates M42 from the smaller glowing cavity of M43.',
        significance:
          'Reveals how unlit molecular clouds lie in front of bright emission regions and shield nascent star cores from erosion.',
        radius: 2.0,
        revealRange: [0.36, 0.56],
        stage: 3,
      },
      {
        id: 'central-cavity',
        label: 'Central Ionized Cavity',
        kind: 'cavity',
        position: [0.4, 0.6, -0.5],
        cameraPosition: [2.4, 1.9, 16.2],
        hint: 'Blister-like glowing cavern carved out of the molecular cloud',
        description:
          'A vast concave bowl of superheated plasma glowing in hydrogen, oxygen, and nitrogen emission lines as UV radiation strips electrons from surrounding gas.',
        significance:
          'Acts as Earth’s closest laboratory for studying how massive star clusters sculpt giant molecular clouds over millions of years.',
        radius: 2.4,
        revealRange: [0.50, 0.68],
        stage: 4,
      },
      {
        id: 'trapezium',
        label: 'Trapezium Star Cluster',
        kind: 'star',
        position: [-0.3, -0.8, -0.6],
        cameraPosition: [0.8, -0.3, 15.7],
        hint: 'Young central OB star quartet powering the entire nebula',
        description:
          'A tight, newborn open cluster dominated by four blazing massive stars arranged in a trapezoid, including Theta¹ Orionis C.',
        significance:
          'Generates nearly all the ultraviolet radiation that illuminates Orion and photoevaporates nearby protoplanetary disks.',
        radius: 1.5,
        revealRange: [0.62, 0.80],
        stage: 5,
      },
      {
        id: 'young-stars',
        label: 'Embedded Young Stars',
        kind: 'star',
        position: [-3.1, -2.5, 0.2],
        cameraPosition: [-6.2, -3.8, 14.0],
        hint: 'Dense nursery of newborn stars and protoplanetary disks',
        description:
          'Dozens of infant stars—many surrounded by dusty teardrop-shaped cocoons known as proplyds—clustered inside the bright southwestern ridge.',
        significance:
          'Preserves direct snapshots of planetary system formation occurring inside a harsh, irradiated massive-star neighborhood.',
        radius: 1.8,
        revealRange: [0.74, 0.92],
        stage: 5,
      },
    ],
    explorationStages: [
      {
        id: 1,
        label: 'Full Nebula View',
        summary: 'Complete M42 blister cavern & outer Orion Molecular Cloud',
        progressStart: 0.0,
        progressEnd: 0.16,
        cameraPosition: [0.4, 0.9, 24.5],
        cameraTarget: [0, 0, 0],
      },
      {
        id: 2,
        label: 'Outer Structures',
        summary: 'Ionized hydrogen arcs & outer molecular boundary',
        progressStart: 0.16,
        progressEnd: 0.34,
        cameraPosition: [5.4, 2.8, 16.5],
        cameraTarget: [1.8, 1.2, 0],
        focusFeatureId: 'outer-h-clouds',
      },
      {
        id: 3,
        label: 'Internal Cloud Structures',
        summary: 'Foreground Fishmouth dust bay & blue reflection veils',
        progressStart: 0.34,
        progressEnd: 0.52,
        cameraPosition: [-5.9, 3.5, 15.8],
        cameraTarget: [-1.4, 1.4, 0.2],
        focusFeatureId: 'fishmouth',
      },
      {
        id: 4,
        label: 'Ionized Cavern',
        summary: 'Luminous concave cavity illuminated by massive young stars',
        progressStart: 0.52,
        progressEnd: 0.70,
        cameraPosition: [2.4, 1.4, 16.2],
        cameraTarget: [0.2, 0.2, -0.4],
        focusFeatureId: 'central-cavity',
      },
      {
        id: 5,
        label: 'Deep Exploration',
        summary: 'Close approach to the blazing Trapezium quartet',
        progressStart: 0.70,
        progressEnd: 0.86,
        cameraPosition: [0.8, -0.3, 15.7],
        cameraTarget: [-0.3, -0.8, -0.6],
        focusFeatureId: 'trapezium',
      },
      {
        id: 6,
        label: 'Complete Exploration',
        summary: 'All six astronomical landmarks open for free inspection',
        progressStart: 0.86,
        progressEnd: 1.0,
        cameraPosition: [-4.1, -1.9, 16.7],
        cameraTarget: [0, 0, 0],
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
    primaryColor: '#1B6496',
    secondaryColor: '#F09B42',
    accentColor: '#39CFFF',
    coreColor: '#FFE4B5',
    seed: 4.3,
    description:
      'Iconic for the "Pillars of Creation"—three towering columns of dense molecular hydrogen and cosmic dust gradually sculpted by intense ultraviolet winds pouring down from the young open cluster NGC 6611.',
    physicalCharacteristics: [
      'Tallest left pillar stretches roughly 4 to 5 light-years from base to evaporating tip.',
      'Evaporating gaseous globules (EGGs) at pillar crowns harbor newly forming stars.',
      'Switch to Infrared to cross-fade from Hubble optical directly to JWST NIRCam imagery.',
    ],
    discoveryInfo:
      'Discovered by Jean-Philippe de Chéseaux in 1745; Pillars made famous by Hubble (1995, 2014) and JWST (2022).',
    imageryDisclaimer:
      'Uses real Hubble (heic1501a) & JWST NIRCam (weic2216a) imagery. 2.5D pillar depth extrusion is an illustrative reconstruction.',
    referenceSources: ['NASA/ESA Hubble (heic1501a)', 'JWST NIRCam (weic2216a)', 'NASA Science'],
    cameraPosition: [0.9, 1.0, 24.5],
    cameraTarget: [0, 0.2, 0],
    features: [
      {
        id: 'pillars-wide',
        label: 'Three Pillars of Creation',
        kind: 'pillar',
        position: [0.0, 0.2, 0.5],
        cameraPosition: [0.8, 0.9, 17.5],
        hint: 'Full three-column molecular silhouette rising from the dark shelf',
        description:
          'Three colossal elephant-trunk columns of cold molecular hydrogen and dust pointing toward the hot stars of cluster NGC 6611.',
        significance:
          'A textbook demonstration of radiative-driven erosion where denser gas pockets shield long trailing columns behind them.',
        radius: 2.5,
        revealRange: [0.10, 0.28],
        stage: 2,
      },
      {
        id: 'ionized-h-clouds',
        label: 'Ionized Hydrogen Backdrop',
        kind: 'cloud',
        position: [3.8, 4.4, -0.7],
        cameraPosition: [5.4, 5.2, 14.5],
        hint: 'Glowing blue-teal oxygen and sulfur haze behind the pillars',
        description:
          'Luminous ionized gas streaming off the photoevaporating surfaces of the pillars under blistering ultraviolet illumination from above.',
        significance:
          'Gives the pillars their crisp glowing halos and charts the direction of stellar radiation sweeping across the cavity.',
        radius: 2.2,
        revealRange: [0.22, 0.42],
        stage: 2,
      },
      {
        id: 'pillar-right',
        label: 'Right Pillar Structure',
        kind: 'pillar',
        position: [2.8, -0.9, 0.9],
        cameraPosition: [6.9, -0.5, 14.7],
        hint: 'Compact eastern dust column carved steeply on its sunward face',
        description:
          'The shortest of the three main columns, displaying sharp backlit ridges and dense layered curtains of dark silicate dust.',
        significance:
          'Illustrates the final sculpted phase before surrounding columns disperse back into interstellar space.',
        radius: 1.6,
        revealRange: [0.36, 0.56],
        stage: 3,
      },
      {
        id: 'pillar-center',
        label: 'Central Pillar Structure',
        kind: 'pillar',
        position: [0.7, 1.3, 1.0],
        cameraPosition: [3.5, 2.6, 15.4],
        hint: 'Towering middle dust spire rising straight toward NGC 6611',
        description:
          'A slender, sinuous column crowned by narrow ionized fingers pointing directly toward the ionizing stars outside the frame.',
        significance:
          'Infrared JWST observations reveal bright crimson knots of newborn protostars erupting along its upper edge.',
        radius: 1.6,
        revealRange: [0.46, 0.66],
        stage: 4,
      },
      {
        id: 'pillar-tall',
        label: 'Left Pillar Crown',
        kind: 'pillar',
        position: [-1.8, 4.4, 1.2],
        cameraPosition: [-4.6, 6.5, 13.4],
        hint: 'Tallest 4–5 light-year column eroding in ultraviolet starlight',
        description:
          'The monumental western pillar rising nearly 5 light-years from base to tip, sculpted into dense glowing turrets at its summit.',
        significance:
          'Hosts some of the clearest known examples of star formation occurring inside dense, photoevaporating pillar heads.',
        radius: 1.8,
        revealRange: [0.58, 0.78],
        stage: 5,
      },
      {
        id: 'eggs-globules',
        label: 'Evaporating Gaseous Globules',
        kind: 'core',
        position: [-2.1, 3.0, 1.3],
        cameraPosition: [-5.7, 4.3, 13.4],
        hint: 'Dense dark EGG knots incubating embryonic stars',
        description:
          'Small, extraordinarily dense pockets of molecular gas ("EGGs") protruding from the surface of the left pillar as thinner gas boils away.',
        significance:
          'Many EGGs contain collapsing protostars that will be cut off from further gas supply before growing as massive as they might have otherwise.',
        radius: 1.2,
        revealRange: [0.68, 0.88],
        stage: 5,
      },
      {
        id: 'eagle-embedded-stars',
        label: 'Embedded Young Stars',
        kind: 'star',
        position: [-0.8, -3.0, 0.8],
        cameraPosition: [1.1, -4.1, 15.9],
        hint: 'Emerging stars nestled along the lower molecular shelf',
        description:
          'Dust-shrouded newborn stars glowing brightly near the pillar bases—dramatically revealed when switching to JWST Infrared mode.',
        significance:
          'Demonstrates how infrared wavelengths pierce opaque dust columns that appear completely dark in visible light.',
        radius: 1.7,
        revealRange: [0.78, 0.96],
        stage: 6,
      },
    ],
    explorationStages: [
      {
        id: 1,
        label: 'Full Nebula View',
        summary: 'All three Pillars of Creation framed in H II cavity',
        progressStart: 0.0,
        progressEnd: 0.16,
        cameraPosition: [0.9, 1.0, 24.5],
        cameraTarget: [0, 0.2, 0],
      },
      {
        id: 2,
        label: 'Outer Structures',
        summary: 'Ionized oxygen haze streaming behind the dust shelf',
        progressStart: 0.16,
        progressEnd: 0.34,
        cameraPosition: [5.2, 3.8, 16.2],
        cameraTarget: [1.4, 2.0, -0.2],
        focusFeatureId: 'ionized-h-clouds',
      },
      {
        id: 3,
        label: 'Internal Cloud Structures',
        summary: 'Side perspective highlighting foreground pillar depth',
        progressStart: 0.34,
        progressEnd: 0.52,
        cameraPosition: [7.2, 0.5, 15.3],
        cameraTarget: [1.2, 0.4, 0.9],
        focusFeatureId: 'pillar-right',
      },
      {
        id: 4,
        label: 'Central Column',
        summary: 'Sinuous middle pillar carved by NGC 6611 radiation',
        progressStart: 0.52,
        progressEnd: 0.70,
        cameraPosition: [3.2, 2.4, 15.6],
        cameraTarget: [0.6, 1.2, 1.0],
        focusFeatureId: 'pillar-center',
      },
      {
        id: 5,
        label: 'Deep Exploration',
        summary: 'Intimate look at the Left Pillar crown & EGG globules',
        progressStart: 0.70,
        progressEnd: 0.86,
        cameraPosition: [-5.1, 5.1, 13.4],
        cameraTarget: [-2.0, 3.6, 1.2],
        focusFeatureId: 'pillar-tall',
      },
      {
        id: 6,
        label: 'Complete Exploration',
        summary: 'Full interactive Pillars map — try Infrared mode!',
        progressStart: 0.86,
        progressEnd: 1.0,
        cameraPosition: [-2.6, 0.9, 17.2],
        cameraTarget: [0, 0.5, 0.6],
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
    primaryColor: '#D93D7E',
    secondaryColor: '#F59342',
    accentColor: '#A855F7',
    coreColor: '#FFE3B8',
    seed: 7.9,
    description:
      'One of the largest diffuse star-forming complexes in the Milky Way. This sweeping view showcases the "Cosmic Cliffs"—a colossal wall of dust and gas along the rim of star cluster NGC 3324 carved by intense stellar winds.',
    physicalCharacteristics: [
      'Contains more than 14,000 stars, including several of our galaxy’s most massive O-type stars.',
      'Tallest gaseous ridges climb roughly 7 light-years high from valley floor to ionized crest.',
      'Bright upper blue-white ionized cavity contrasts sharply against golden-orange cliffs.',
    ],
    discoveryInfo:
      'First catalogued by Nicolas-Louis de Lacaille from South Africa in 1752; Cosmic Cliffs unveiled by JWST in 2022.',
    imageryDisclaimer:
      'Uses real JWST NIRCam Cosmic Cliffs release (weic2205a). Depth relief and parallax layers are an illustrative 2.5D visualization.',
    referenceSources: ['JWST NIRCam (weic2205a)', 'STScI / NASA / ESA / CSA', 'NASA Science'],
    cameraPosition: [0.0, 0.9, 24.5],
    cameraTarget: [0, -0.2, 0],
    features: [
      {
        id: 'carina-cavities',
        label: 'Ionized Gas Cavity',
        kind: 'cavity',
        position: [1.5, 3.6, -0.9],
        cameraPosition: [2.6, 5.0, 16.4],
        hint: 'Clear blue upper cavity swept clean by blistering UV winds',
        description:
          'A cavernous region above the cliffs hollowed out by intense ultraviolet radiation and stellar winds from massive young stars in NGC 3324.',
        significance:
          'Glowing wisps rising from the ridge show hot ionized gas actively boiling away from the denser mountain wall below.',
        radius: 2.5,
        revealRange: [0.14, 0.34],
        stage: 2,
      },
      {
        id: 'dust-walls',
        label: 'Sculpted Dust Walls',
        kind: 'dust',
        position: [5.2, -1.6, 1.0],
        cameraPosition: [8.7, -1.0, 14.6],
        hint: 'Golden-amber infrared dust slopes layered in steep relief',
        description:
          'Sweeping lower slopes of dense cosmic dust lit in warm amber and copper tones by embedded young stars glowing from within.',
        significance:
          'JWST NIRCam peers into these opaque walls to expose hundreds of previously hidden infant stars and bipolar outflows.',
        radius: 2.2,
        revealRange: [0.28, 0.48],
        stage: 3,
      },
      {
        id: 'cosmic-cliffs',
        label: 'Cosmic Cliffs Ridge',
        kind: 'rim',
        position: [0.0, 0.3, 0.9],
        cameraPosition: [1.1, 1.9, 16.1],
        hint: 'Towering 7-light-year gas wall carved by blazing UV radiation',
        description:
          'The dramatic undulating rim where the blistering ionized cavity collides head-on with cold dense molecular gas of the Carina complex.',
        significance:
          'Some of the tallest "peaks" along this ridge tower approximately 7 light-years high from valley floor to luminous crest.',
        radius: 2.3,
        revealRange: [0.46, 0.66],
        stage: 4,
      },
      {
        id: 'eta-carinae',
        label: 'Western Peak Spire',
        kind: 'pillar',
        position: [-7.2, 2.0, 1.1],
        cameraPosition: [-11.0, 3.3, 13.4],
        hint: 'Towering mountain-like dust pinnacle on the western rim',
        description:
          'A sharp, protruding dust pillar along the western border of NGC 3324, carved into craggy luminous peaks by relentless stellar radiation.',
        significance:
          'Part of the vast Carina complex whose wider expanse also harbors the hypergiant binary Eta Carinae beyond this JWST field of view.',
        radius: 1.9,
        revealRange: [0.60, 0.80],
        stage: 5,
      },
      {
        id: 'carina-starforming',
        label: 'Protostellar Structures',
        kind: 'star',
        position: [-2.6, -2.1, 1.0],
        cameraPosition: [-4.6, -2.2, 15.0],
        hint: 'Active knots of nascent stars buried beneath the ridge',
        description:
          'Dense pockets of collapsing gas and dust dotted with bright infrared beacons—newborn stars still shrouded by their birth cocoons.',
        significance:
          'Provides crucial evidence of triggered star formation where shock waves from older stars compress neighboring dust clouds.',
        radius: 1.8,
        revealRange: [0.74, 0.92],
        stage: 5,
      },
      {
        id: 'carina-complex-note',
        label: 'Eastern Ridge Outcrop',
        kind: 'cloud',
        position: [7.6, 1.2, 0.5],
        cameraPosition: [9.0, 1.8, 13.8],
        hint: 'Eastern arc extending deeper into the giant Carina complex',
        description:
          'Curving backlit terraces of gas streaming upward as radiation erodes the far eastern edge of the Cosmic Cliffs panorama.',
        significance:
          'Highlights the enormous 300-light-year physical scale of NGC 3372—far wider than this single detailed JWST window.',
        radius: 2.0,
        revealRange: [0.80, 0.98],
        stage: 6,
      },
    ],
    explorationStages: [
      {
        id: 1,
        label: 'Full Nebula View',
        summary: 'Complete widescreen JWST Cosmic Cliffs panorama',
        progressStart: 0.0,
        progressEnd: 0.16,
        cameraPosition: [0.0, 0.9, 24.5],
        cameraTarget: [0, -0.2, 0],
      },
      {
        id: 2,
        label: 'Outer Structures',
        summary: 'Upper ionized cavity carved by cluster NGC 3324',
        progressStart: 0.16,
        progressEnd: 0.34,
        cameraPosition: [2.2, 3.8, 16.5],
        cameraTarget: [1.0, 1.8, -0.4],
        focusFeatureId: 'carina-cavities',
      },
      {
        id: 3,
        label: 'Internal Cloud Structures',
        summary: 'Golden dust slopes sweeping along the eastern cliff wall',
        progressStart: 0.34,
        progressEnd: 0.52,
        cameraPosition: [8.1, -0.2, 15.3],
        cameraTarget: [4.2, -0.8, 0.8],
        focusFeatureId: 'dust-walls',
      },
      {
        id: 4,
        label: 'Cosmic Cliffs Ridge',
        summary: 'Dramatic 7-light-year glowing edge of ionized gas',
        progressStart: 0.52,
        progressEnd: 0.70,
        cameraPosition: [1.1, 1.9, 16.1],
        cameraTarget: [0.0, 0.3, 0.9],
        focusFeatureId: 'cosmic-cliffs',
      },
      {
        id: 5,
        label: 'Deep Exploration',
        summary: 'Western peak spire & embedded protostellar nurseries',
        progressStart: 0.70,
        progressEnd: 0.86,
        cameraPosition: [-10.5, 3.1, 13.4],
        cameraTarget: [-6.4, 1.4, 1.0],
        focusFeatureId: 'eta-carinae',
      },
      {
        id: 6,
        label: 'Complete Exploration',
        summary: 'Full ridge & cavity interactive exploration unlocked',
        progressStart: 0.86,
        progressEnd: 1.0,
        cameraPosition: [-1.8, 0.6, 17.0],
        cameraTarget: [0, -0.2, 0],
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
    primaryColor: '#3382F0',
    secondaryColor: '#F05C38',
    accentColor: '#39CFFF',
    coreColor: '#F0F9FF',
    seed: 11.2,
    description:
      'Tangled expanding debris cage left by the historic supernova of 1054 CE. At its heart spins the Crab Pulsar—a city-sized neutron star rotating 30.2 times every second, powering an eerie blue synchrotron wind nebula.',
    physicalCharacteristics: [
      'Expands outward at roughly 1,500 km/s (~0.5% the speed of light).',
      'Reddish-orange filament web consists of ionized hydrogen, sulfur, and oxygen ejecta.',
      'Switch to Infrared to cross-fade directly to JWST NIRCam filament imagery.',
    ],
    discoveryInfo:
      'Recorded as a bright "guest star" in 1054 CE; rediscovered telescopically by John Bevis in 1731.',
    imageryDisclaimer:
      'Uses real Hubble (heic0515a) & JWST NIRCam (weic2326a) imagery. Ellipsoidal shell depth is an artistic 2.5D approximation.',
    referenceSources: ['NASA/ESA Hubble (heic0515a)', 'JWST NIRCam (weic2326a)', 'Chandra X-ray Observatory'],
    cameraPosition: [0.4, 0.6, 24.5],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'outer-remnant',
        label: 'Outer Expanding Remnant',
        kind: 'rim',
        position: [-4.2, 2.8, 0.2],
        cameraPosition: [-6.4, 3.8, 13.8],
        hint: 'Fast-moving leading edge hurtling outward at ~1,500 km/s',
        description:
          'The ragged outer boundary of the 1054 CE supernova blast shell sweeping into the tenuous interstellar medium.',
        significance:
          'Comparing archival photos taken decades apart lets astronomers literally watch the entire Crab Nebula expand in real time.',
        radius: 2.2,
        revealRange: [0.14, 0.34],
        stage: 2,
      },
      {
        id: 'filaments',
        label: 'Orange-Red Filament Network',
        kind: 'filament',
        position: [3.8, -2.1, 0.7],
        cameraPosition: [8.1, -3.4, 14.2],
        hint: 'Tangled supernova ejecta rich in heavy elements',
        description:
          'An intricate lattice of glowing orange, red, and yellow filaments composed of ionized hydrogen, oxygen, sulfur, and iron.',
        significance:
          'These tendrils carry newly forged heavy elements that will eventually seed future generations of stars and rocky planets.',
        radius: 2.0,
        revealRange: [0.30, 0.50],
        stage: 3,
      },
      {
        id: 'interwoven-gas',
        label: 'Interwoven Gas Cage',
        kind: 'filament',
        position: [-2.2, -2.8, 0.6],
        cameraPosition: [-5.1, -4.6, 14.8],
        hint: 'Crossing thermal filaments sculpted by Rayleigh-Taylor instabilities',
        description:
          'Dense finger-like knots formed as light high-energy pulsar winds push violently against heavier overlying supernova debris.',
        significance:
          'Creates the iconic cage-like structure that distinguishes M1 from ordinary spherical supernova shells.',
        radius: 1.9,
        revealRange: [0.42, 0.62],
        stage: 3,
      },
      {
        id: 'synchrotron-glow',
        label: 'Inner Synchrotron Emission',
        kind: 'cloud',
        position: [1.5, 1.4, -0.2],
        cameraPosition: [4.3, 2.7, 15.3],
        hint: 'Soft blue glow from relativistic electrons spiraling in magnetic fields',
        description:
          'A ghostly, smooth cyan-blue haze produced not by glowing hot gas, but by electrons accelerated near light speed spiraling along magnetic field lines.',
        significance:
          'Directly confirms the presence of a continuous relativistic wind engine hidden inside the expanding ejecta.',
        radius: 2.1,
        revealRange: [0.54, 0.74],
        stage: 4,
      },
      {
        id: 'pulsar',
        label: 'Central Crab Pulsar',
        kind: 'core',
        position: [0.2, 0.0, -0.3],
        cameraPosition: [1.2, 0.8, 15.6],
        hint: 'Neutron star spinning 30.2 times every second',
        description:
          'The collapsed, city-sized core of the progenitor star—roughly 20–30 km wide yet packing more mass than our Sun.',
        significance:
          'Drives the entire nebula with twin jets and electromagnetic pulses radiating roughly 75,000 times the luminosity of the Sun.',
        radius: 1.4,
        revealRange: [0.68, 0.88],
        stage: 5,
      },
    ],
    explorationStages: [
      {
        id: 1,
        label: 'Full Nebula View',
        summary: 'Historic 1054 CE supernova remnant expanding into deep space',
        progressStart: 0.0,
        progressEnd: 0.16,
        cameraPosition: [0.4, 0.6, 24.5],
        cameraTarget: [0, 0, 0],
      },
      {
        id: 2,
        label: 'Outer Structures',
        summary: 'Expanding leading rim moving outward at 1,500 km/s',
        progressStart: 0.16,
        progressEnd: 0.34,
        cameraPosition: [-5.8, 3.2, 15.2],
        cameraTarget: [-1.8, 1.0, 0],
        focusFeatureId: 'outer-remnant',
      },
      {
        id: 3,
        label: 'Internal Cloud Structures',
        summary: 'Orange-red ejecta filament web wrapping the interior',
        progressStart: 0.34,
        progressEnd: 0.52,
        cameraPosition: [7.4, -2.6, 15.1],
        cameraTarget: [2.2, -1.0, 0.4],
        focusFeatureId: 'filaments',
      },
      {
        id: 4,
        label: 'Synchrotron Interior',
        summary: 'Relativistic blue glow powered by magnetic winds',
        progressStart: 0.52,
        progressEnd: 0.70,
        cameraPosition: [3.8, 2.2, 15.5],
        cameraTarget: [0.8, 0.6, -0.2],
        focusFeatureId: 'synchrotron-glow',
      },
      {
        id: 5,
        label: 'Deep Exploration',
        summary: 'Close-up on the rapidly spinning Crab Pulsar heart',
        progressStart: 0.70,
        progressEnd: 0.86,
        cameraPosition: [1.2, 0.8, 15.6],
        cameraTarget: [0.2, 0.0, -0.3],
        focusFeatureId: 'pulsar',
      },
      {
        id: 6,
        label: 'Complete Exploration',
        summary: 'Switch to Infrared to inspect JWST filament detail',
        progressStart: 0.86,
        progressEnd: 1.0,
        cameraPosition: [-2.8, 1.4, 14.5],
        cameraTarget: [0, 0, 0],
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
    primaryColor: '#38D9C8',
    secondaryColor: '#F06444',
    accentColor: '#5CE8F5',
    coreColor: '#F5FCFF',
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
    cameraPosition: [0.7, 1.6, 24.4],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'outer-rim',
        label: 'Outer Emission Rim',
        kind: 'rim',
        position: [4.2, 0.5, 0.9],
        cameraPosition: [8.4, 1.8, 14.7],
        hint: 'Dense clumpy shell of expanding nitrogen, sulfur & hydrogen gas',
        description:
          'The glowing red-orange outer barrel wall composed of cooler ionized nitrogen, sulfur, and hydrogen expelled during the star’s late giant phase.',
        significance:
          'Foreshadows the luminous planetary nebula phase our own Sun is expected to briefly produce in roughly 5 billion years.',
        radius: 2.0,
        revealRange: [0.16, 0.36],
        stage: 2,
      },
      {
        id: 'ring-filaments',
        label: 'Radial Filament Structures',
        kind: 'filament',
        position: [-3.5, 2.2, 0.8],
        cameraPosition: [-7.6, 4.1, 14.0],
        hint: 'Knotted radial streaks sculpted by fast stellar winds',
        description:
          'Intricate spiky radial knots and striations around the inner ring wall—resolved in breathtaking clarity by JWST NIRCam infrared imaging.',
        significance:
          'Shows how fast winds from the dying core crash into earlier slower shells, shredding them into dense molecular filaments.',
        radius: 1.7,
        revealRange: [0.30, 0.50],
        stage: 3,
      },
      {
        id: 'elliptical-shell',
        label: 'Elliptical Gas Shell',
        kind: 'cloud',
        position: [0.2, 3.1, 0.7],
        cameraPosition: [1.9, 6.2, 15.5],
        hint: 'Barrel-shaped torus viewed nearly straight down its polar axis',
        description:
          'Though it appears as a flat ring from Earth, M57 is actually an elongated football-shaped barrel of gas tipped slightly toward our line of sight.',
        significance:
          'Color layering reveals temperature stratification—hottest ions inside, cooler gas around the dense equatorial waist.',
        radius: 2.0,
        revealRange: [0.44, 0.64],
        stage: 3,
      },
      {
        id: 'inner-cavity',
        label: 'Inner Ionized Cavity',
        kind: 'cavity',
        position: [-1.2, -0.7, -0.5],
        cameraPosition: [-3.0, -0.7, 15.8],
        hint: 'Translucent turquoise glow from doubly ionized oxygen and helium',
        description:
          'A low-density central chamber filled with doubly ionized helium and oxygen glowing in cool cyan and sapphire tones.',
        significance:
          'Measures the intense ionizing energy poured outward by the tiny 120,000 K remnant at the dead center.',
        radius: 1.8,
        revealRange: [0.56, 0.76],
        stage: 4,
      },
      {
        id: 'white-dwarf',
        label: 'Central White Dwarf',
        kind: 'core',
        position: [0.0, -0.1, -0.7],
        cameraPosition: [0.5, 0.9, 15.7],
        hint: '120,000 K stellar remnant lighting the entire shell',
        description:
          'An Earth-sized carbon-oxygen stellar ember—all that remains of a once Sun-like star’s nuclear-burning core.',
        significance:
          'Its scorching ultraviolet glare illuminates the surrounding gas for tens of thousands of years before it gradually fades away.',
        radius: 1.3,
        revealRange: [0.68, 0.88],
        stage: 5,
      },
    ],
    explorationStages: [
      {
        id: 1,
        label: 'Full Nebula View',
        summary: 'Classic elliptical barrel viewed nearly down its axis',
        progressStart: 0.0,
        progressEnd: 0.16,
        cameraPosition: [0.7, 1.6, 24.4],
        cameraTarget: [0, 0, 0],
      },
      {
        id: 2,
        label: 'Outer Structures',
        summary: 'Crimson-orange outer emission rim expanding into space',
        progressStart: 0.16,
        progressEnd: 0.34,
        cameraPosition: [6.4, 1.8, 14.2],
        cameraTarget: [2.2, 0.4, 0.4],
        focusFeatureId: 'outer-rim',
      },
      {
        id: 3,
        label: 'Internal Cloud Structures',
        summary: 'Radial filaments & glowing equatorial barrel wall',
        progressStart: 0.34,
        progressEnd: 0.52,
        cameraPosition: [-7.1, 4.2, 14.9],
        cameraTarget: [-1.8, 1.2, 0.6],
        focusFeatureId: 'ring-filaments',
      },
      {
        id: 4,
        label: 'Ionized Cavity',
        summary: 'Cool turquoise interior of doubly ionized oxygen',
        progressStart: 0.52,
        progressEnd: 0.70,
        cameraPosition: [-3.0, -0.3, 15.9],
        cameraTarget: [-0.6, -0.2, -0.4],
        focusFeatureId: 'inner-cavity',
      },
      {
        id: 5,
        label: 'Deep Exploration',
        summary: 'Looking straight down the barrel at the 120,000 K white dwarf',
        progressStart: 0.70,
        progressEnd: 0.86,
        cameraPosition: [0.5, 0.9, 15.7],
        cameraTarget: [0.0, -0.1, -0.7],
        focusFeatureId: 'white-dwarf',
      },
      {
        id: 6,
        label: 'Complete Exploration',
        summary: 'Toggle Infrared for JWST filament detail around the rim',
        progressStart: 0.86,
        progressEnd: 1.0,
        cameraPosition: [3.8, 2.6, 16.8],
        cameraTarget: [0, 0, 0],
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
    sourceCredit:
      'NASA, ESA, C. R. O’Dell (Vanderbilt University), M. Meixner & P. McCullough (STScI) — opo0432d',
    distanceLy: '~655 ± 13 ly',
    angularSize: '25′ (outer halo)',
    physicalSpan: '~5.7 ly across',
    coordinates: 'RA 22h 29m 38s · Dec −20° 50′ 14″',
    primaryColor: '#2FA6D6',
    secondaryColor: '#EB6240',
    accentColor: '#38D9C8',
    coreColor: '#EAF8FF',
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
    cameraPosition: [0.3, 0.9, 24.5],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'outer-halo',
        label: 'Outer Halo Envelope',
        kind: 'rim',
        position: [-4.9, 2.4, 0.1],
        cameraPosition: [-7.0, 3.2, 14.5],
        hint: 'Sweeping red-orange outer gas shell expanding for ~10,600 years',
        description:
          'The broad crimson outer shell representing cooler gas thrown off earliest during the dying star’s red giant pulsations.',
        significance:
          'Spanning roughly 5.7 light-years, it illustrates how stellar death recycles enriched material across vast volumes of space.',
        radius: 2.3,
        revealRange: [0.14, 0.34],
        stage: 2,
      },
      {
        id: 'concentric-shells',
        label: 'Concentric Gas Shells',
        kind: 'cloud',
        position: [-2.8, -3.2, 0.5],
        cameraPosition: [-5.8, -5.0, 15.3],
        hint: 'Nested torus rings viewed near their central axis',
        description:
          'Overlapping tilted loops of glowing gas that together form the unmistakable "Cosmic Eye" appearance seen from Earth.',
        significance:
          'Helps astronomers reconstruct the true 3D bipolar geometry of planetary nebulae ejected in multiple pulses.',
        radius: 2.0,
        revealRange: [0.28, 0.48],
        stage: 3,
      },
      {
        id: 'cometary-knots',
        label: 'Cometary Knots',
        kind: 'filament',
        position: [2.2, -1.9, 0.6],
        cameraPosition: [4.9, -3.0, 14.6],
        hint: '40,000+ dense radial gas globules with swept-back tails',
        description:
          'Thousands of tadpole-shaped knots lined neatly around the inner edge, each tipped by a bright glowing cusp facing the central star.',
        significance:
          'Individually wider than our entire Solar System’s planetary zone, these knots survive harsh UV winds thanks to dense shielding cores.',
        radius: 1.7,
        revealRange: [0.46, 0.68],
        stage: 4,
      },
      {
        id: 'inner-cavity-helix',
        label: 'Blue-Green Inner Cavity',
        kind: 'cavity',
        position: [1.0, 1.3, -0.5],
        cameraPosition: [3.0, 2.4, 15.9],
        hint: 'High-temperature oxygen chamber glowing behind the knots',
        description:
          'The translucent inner basin bathed in blue-green doubly ionized oxygen emission hollowed out by fast central winds.',
        significance:
          'Contrasts sharply with the cooler outer hydrogen-nitrogen halo, visualizing radial temperature gradients around the white dwarf.',
        radius: 1.9,
        revealRange: [0.58, 0.78],
        stage: 4,
      },
      {
        id: 'helix-core',
        label: 'Central White Dwarf',
        kind: 'core',
        position: [0.1, -0.3, -0.8],
        cameraPosition: [0.5, 0.3, 15.8],
        hint: 'Central ionizing stellar remnant inside the deep core',
        description:
          'The faint, intensely hot white dwarf shining at the geometric heart of the Helix—smaller than Earth yet blazing brightly in ultraviolet light.',
        significance:
          'Its relentless ultraviolet output keeps the entire 5.7-light-year structure aglow over 10 millennia after ejection.',
        radius: 1.3,
        revealRange: [0.70, 0.90],
        stage: 5,
      },
    ],
    explorationStages: [
      {
        id: 1,
        label: 'Full Nebula View',
        summary: 'Complete Helix double-shell structure & surrounding field',
        progressStart: 0.0,
        progressEnd: 0.16,
        cameraPosition: [0.3, 0.9, 24.5],
        cameraTarget: [0, 0, 0],
      },
      {
        id: 2,
        label: 'Outer Structures',
        summary: 'Expanding outer halo shed more than 10,600 years ago',
        progressStart: 0.16,
        progressEnd: 0.34,
        cameraPosition: [-6.6, 3.0, 15.6],
        cameraTarget: [-2.4, 1.0, 0],
        focusFeatureId: 'outer-halo',
      },
      {
        id: 3,
        label: 'Internal Cloud Structures',
        summary: 'Nested rings shaping the famous Cosmic Eye silhouette',
        progressStart: 0.34,
        progressEnd: 0.52,
        cameraPosition: [-5.5, -4.2, 15.7],
        cameraTarget: [-1.4, -1.6, 0.4],
        focusFeatureId: 'concentric-shells',
      },
      {
        id: 4,
        label: 'Cometary Knots',
        summary: 'Thousands of wind-swept gas globules ringing the core',
        progressStart: 0.52,
        progressEnd: 0.70,
        cameraPosition: [4.9, -3.0, 14.6],
        cameraTarget: [2.2, -1.9, 0.6],
        focusFeatureId: 'cometary-knots',
      },
      {
        id: 5,
        label: 'Deep Exploration',
        summary: 'Close approach to the white dwarf inside the oxygen cavity',
        progressStart: 0.70,
        progressEnd: 0.86,
        cameraPosition: [0.5, 0.3, 15.8],
        cameraTarget: [0.1, -0.3, -0.8],
        focusFeatureId: 'helix-core',
      },
      {
        id: 6,
        label: 'Complete Exploration',
        summary: 'Full interactive map of the Helix double shell',
        progressStart: 0.86,
        progressEnd: 1.0,
        cameraPosition: [2.4, 2.0, 15.2],
        cameraTarget: [0, 0, 0],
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
    primaryColor: '#9E1F3F',
    secondaryColor: '#F04A6E',
    accentColor: '#FF7AA2',
    coreColor: '#FFE5E0',
    seed: 23.1,
    description:
      'An unmistakable dark horse-head-shaped pillar of cold molecular hydrogen and thick interstellar dust, silhouetted against the glowing crimson H-alpha emission curtain of IC 434 illuminated from above by Sigma Orionis.',
    physicalCharacteristics: [
      'Contains roughly 27 solar masses of cold dense dust and gas blocking background starlight.',
      'Thin bright rim traces intense ultraviolet erosion from nearby Sigma Orionis.',
      'Switch to Infrared to cross-fade from ESO optical directly to Hubble WFC3 infrared.',
    ],
    discoveryInfo:
      'First recorded in 1888 by Williamina Fleming on a Harvard College Observatory plate.',
    imageryDisclaimer:
      'Uses real ESO/VLT optical (eso0202a) & Hubble WFC3 IR (heic1307a) imagery. Foreground silhouette extrusion is an artistic 2.5D visualization.',
    referenceSources: ['ESO / VLT (eso0202a)', 'NASA/ESA Hubble (heic1307a)', 'NASA Science'],
    cameraPosition: [0.3, 0.5, 24.5],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'ic434-wall',
        label: 'IC 434 Emission Curtain',
        kind: 'cloud',
        position: [-4.2, 4.0, -0.8],
        cameraPosition: [-3.4, 3.6, 15.8],
        hint: 'Glowing hydrogen-alpha backdrop lit by Sigma Orionis',
        description:
          'A broad luminous curtain of ionized hydrogen gas stretching behind Barnard 33, energized by harsh UV light from the bright multiple star Sigma Orionis.',
        significance:
          'Provides the striking crimson contrast that silhouettes the opaque Horsehead dust column in optical telescopes.',
        radius: 2.3,
        revealRange: [0.14, 0.34],
        stage: 2,
      },
      {
        id: 'molecular-base',
        label: 'Dense Molecular Cloud Base',
        kind: 'dust',
        position: [0.4, -3.4, 1.1],
        cameraPosition: [3.0, -4.3, 15.9],
        hint: 'Thick opaque ridge anchoring Barnard 33 to Orion B',
        description:
          'The cold, heavy lower shelf of the Orion B molecular cloud containing roughly 27 solar masses of gas and dust blocking background starlight.',
        significance:
          'Shields the pillar base from rapid erosion and harbors dense dark cores capable of collapsing into low-mass stars.',
        radius: 2.1,
        revealRange: [0.28, 0.48],
        stage: 3,
      },
      {
        id: 'dust-boundary',
        label: 'Illuminated Dust Boundary',
        kind: 'rim',
        position: [-2.1, 0.4, 1.2],
        cameraPosition: [-5.7, 1.1, 15.0],
        hint: 'Silver-crimson edge actively eroding under UV starlight',
        description:
          'The narrow, brightly lit outer rim where ionizing ultraviolet radiation strips away tenuous outer dust layers off the dark silhouette.',
        significance:
          'Astronomers study this photon-dominated region (PDR) to learn how intense radiation transforms interstellar chemistry.',
        radius: 1.7,
        revealRange: [0.42, 0.62],
        stage: 3,
      },
      {
        id: 'b33-silhouette',
        label: 'Barnard 33 Silhouette',
        kind: 'pillar',
        position: [0.3, 0.3, 1.2],
        cameraPosition: [2.2, 1.1, 16.3],
        hint: 'Iconic 3.5-light-year dark column rising from the cloud wall',
        description:
          'A dense tower of cold dust and molecular hydrogen sculpted into its recognizable equestrian profile against the glowing background wall.',
        significance:
          'Switch to Infrared mode to peer right through this opaque silhouette using Hubble WFC3 infrared imagery.',
        radius: 1.9,
        revealRange: [0.54, 0.74],
        stage: 4,
      },
      {
        id: 'head-crest',
        label: 'Horsehead Crest',
        kind: 'pillar',
        position: [0.1, 2.2, 1.2],
        cameraPosition: [1.5, 3.8, 15.1],
        hint: 'UV-eroded upper crown glowing softly against IC 434',
        description:
          'The topmost turbulent ridge facing Sigma Orionis, slowly vaporizing over millions of years—destined to eventually vanish.',
        significance:
          'Its wispy bright crown marks the sharpest frontier of photoevaporation across the entire Horsehead formation.',
        radius: 1.5,
        revealRange: [0.68, 0.88],
        stage: 5,
      },
      {
        id: 'surrounding-gas',
        label: 'Eastern Backlit Ridge',
        kind: 'cloud',
        position: [4.2, -0.8, -0.1],
        cameraPosition: [7.4, -0.2, 15.5],
        hint: 'Wispy layered streaks flanking the dark molecular neck',
        description:
          'Soft horizontal filaments along the eastern side of Barnard 33 shaped by magnetic fields threading through the Orion B cloud.',
        significance:
          'Shows how magnetic pressure helps channel ionized plasma parallel to the glowing backdrop curtain.',
        radius: 1.8,
        revealRange: [0.78, 0.96],
        stage: 6,
      },
    ],
    explorationStages: [
      {
        id: 1,
        label: 'Full Nebula View',
        summary: 'Barnard 33 silhouetted against the crimson IC 434 curtain',
        progressStart: 0.0,
        progressEnd: 0.16,
        cameraPosition: [0.3, 0.5, 24.5],
        cameraTarget: [0, 0, 0],
      },
      {
        id: 2,
        label: 'Outer Structures',
        summary: 'Luminous H-alpha emission curtain behind the dark cloud',
        progressStart: 0.16,
        progressEnd: 0.34,
        cameraPosition: [-4.2, 3.4, 16.0],
        cameraTarget: [-1.4, 1.6, -0.5],
        focusFeatureId: 'ic434-wall',
      },
      {
        id: 3,
        label: 'Internal Cloud Structures',
        summary: 'Dense molecular base & glowing UV-eroded boundary',
        progressStart: 0.34,
        progressEnd: 0.52,
        cameraPosition: [-5.4, -1.1, 15.8],
        cameraTarget: [-0.8, -0.8, 1.1],
        focusFeatureId: 'dust-boundary',
      },
      {
        id: 4,
        label: 'Barnard 33 Silhouette',
        summary: 'Angled side perspective highlighting foreground depth',
        progressStart: 0.52,
        progressEnd: 0.70,
        cameraPosition: [3.2, 1.1, 16.1],
        cameraTarget: [0.3, 0.3, 1.2],
        focusFeatureId: 'b33-silhouette',
      },
      {
        id: 5,
        label: 'Deep Exploration',
        summary: 'Intimate look at the eroding Horsehead crest',
        progressStart: 0.70,
        progressEnd: 0.86,
        cameraPosition: [1.5, 3.8, 15.1],
        cameraTarget: [0.1, 2.2, 1.2],
        focusFeatureId: 'head-crest',
      },
      {
        id: 6,
        label: 'Complete Exploration',
        summary: 'Switch to Infrared to look straight through the dark dust',
        progressStart: 0.86,
        progressEnd: 1.0,
        cameraPosition: [3.2, 1.0, 15.0],
        cameraTarget: [0, 0.2, 0.5],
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
    primaryColor: '#B83278',
    secondaryColor: '#F2845C',
    accentColor: '#4AC6FF',
    coreColor: '#FFF2D9',
    seed: 27.8,
    description:
      'A turbulent star-forming heart of the Lagoon Nebula, where monster young star Herschel 36 blasts through thick pink-magenta, blue, and rust-gold molecular dust ridges carving luminous caverns and billowing gas walls.',
    physicalCharacteristics: [
      'Central super-luminous star Herschel 36 shines roughly 200,000 times brighter than our Sun.',
      'Towering dark dust ridges separate ionized cyan cavities from magenta-orange clouds.',
      'One of only two star-forming nebulae faintly visible to the unaided eye from mid-northern latitudes.',
    ],
    discoveryInfo:
      'Discovered by Giovanni Battista Hodierna before 1654; heart detailed by Hubble for its 28th Anniversary (2018).',
    imageryDisclaimer:
      'Uses real NASA/ESA Hubble 28th Anniversary release (heic1808a). Canyon depth and gas layers are an illustrative 2.5D visualization.',
    referenceSources: ['NASA/ESA Hubble (heic1808a)', 'STScI / NASA Science', 'ESO/VLT'],
    cameraPosition: [0.5, 0.5, 24.5],
    cameraTarget: [0, 0, 0],
    features: [
      {
        id: 'lagoon-outer',
        label: 'Pink-Magenta Hydrogen Clouds',
        kind: 'cloud',
        position: [-3.4, -3.6, 0.3],
        cameraPosition: [-4.6, -3.4, 15.2],
        hint: 'Sweeping crimson-pink ionized emission walls in the southern heart',
        description:
          'Lush curtains of hydrogen-alpha emission framing the outer canyon walls of the turbulent Lagoon heart.',
        significance:
          'Shows how intense stellar energy illuminates vast sheets of leftover molecular cloud material.',
        radius: 2.2,
        revealRange: [0.14, 0.34],
        stage: 2,
      },
      {
        id: 'ngc6530',
        label: 'Dark Dust Channel & Wall',
        kind: 'dust',
        position: [2.8, -1.6, 0.9],
        cameraPosition: [6.2, -1.6, 15.6],
        hint: 'Sweeping dark and golden-lit dust ridges carved by winds',
        description:
          'A rugged ridge of dark interstellar dust and golden backlit billows dividing the ionized lagoon canyon. The wider Lagoon also hosts the young cluster NGC 6530 just beyond this core frame.',
        significance:
          'Demonstrates how dense dust channels act as barriers shaping the asymmetrical cavern around Herschel 36.',
        radius: 2.0,
        revealRange: [0.30, 0.50],
        stage: 3,
      },
      {
        id: 'blue-ionized',
        label: 'Blue-Violet Ionized Regions',
        kind: 'cavity',
        position: [-2.2, 3.0, -0.3],
        cameraPosition: [-4.3, 4.6, 15.5],
        hint: 'Electric cyan-violet gas cavity blazing above Herschel 36',
        description:
          'High-energy patches of ionized oxygen and scattered blue starlight crowning the upper canyon opening above the central star.',
        significance:
          'Traces the hottest, least obstructed escape routes where radiation and ionized gas stream rapidly outward.',
        radius: 1.9,
        revealRange: [0.46, 0.66],
        stage: 4,
      },
      {
        id: 'hourglass',
        label: 'Hourglass Region (Herschel 36)',
        kind: 'core',
        position: [-0.6, 0.6, -0.5],
        cameraPosition: [-1.6, 1.4, 15.7],
        hint: 'Luminous cavity sculpted by star Herschel 36 (~200,000× Sun)',
        description:
          'The dazzling Hourglass heart carved by young massive O-type star Herschel 36, roughly 32 times the mass of our Sun and blazing 200,000 times brighter.',
        significance:
          'Its relentless ultraviolet blast clears out gas tunnels while sculpting dramatic tornado-like dust pillars around it.',
        radius: 1.6,
        revealRange: [0.62, 0.84],
        stage: 5,
      },
      {
        id: 'upper-formations',
        label: 'Upper Sculpted Pillars',
        kind: 'pillar',
        position: [2.2, 3.4, 0.8],
        cameraPosition: [4.9, 5.4, 15.0],
        hint: 'Billowing dust cliffs overhanging the northern Lagoon canyon',
        description:
          'Towering golden-edged billows leaning inward across the upper rim as stellar winds from Herschel 36 gradually erode their tips.',
        significance:
          'Records active cloud destruction and possible triggered star birth along the upper margin of the Hubble 28th Anniversary field.',
        radius: 1.8,
        revealRange: [0.76, 0.94],
        stage: 6,
      },
    ],
    explorationStages: [
      {
        id: 1,
        label: 'Full Nebula View',
        summary: 'Hubble 28th Anniversary view of the Lagoon Nebula heart',
        progressStart: 0.0,
        progressEnd: 0.16,
        cameraPosition: [0.5, 0.5, 24.5],
        cameraTarget: [0, 0, 0],
      },
      {
        id: 2,
        label: 'Outer Structures',
        summary: 'Sweeping magenta hydrogen walls flanking the cavern',
        progressStart: 0.16,
        progressEnd: 0.34,
        cameraPosition: [-4.4, -3.0, 16.5],
        cameraTarget: [-1.4, -1.6, 0.2],
        focusFeatureId: 'lagoon-outer',
      },
      {
        id: 3,
        label: 'Internal Cloud Structures',
        summary: 'Carved dark dust ridge & backlit golden billows',
        progressStart: 0.34,
        progressEnd: 0.52,
        cameraPosition: [6.2, -1.3, 15.8],
        cameraTarget: [1.8, -0.8, 0.8],
        focusFeatureId: 'ngc6530',
      },
      {
        id: 4,
        label: 'Ionized Canyon',
        summary: 'High-energy blue-violet cavity crowning the Hourglass',
        progressStart: 0.52,
        progressEnd: 0.70,
        cameraPosition: [-4.1, 4.1, 15.8],
        cameraTarget: [-1.4, 1.8, -0.3],
        focusFeatureId: 'blue-ionized',
      },
      {
        id: 5,
        label: 'Deep Exploration',
        summary: 'Close approach to super-luminous star Herschel 36',
        progressStart: 0.70,
        progressEnd: 0.86,
        cameraPosition: [-1.6, 1.4, 15.7],
        cameraTarget: [-0.6, 0.6, -0.5],
        focusFeatureId: 'hourglass',
      },
      {
        id: 6,
        label: 'Complete Exploration',
        summary: 'Full interactive exploration of the Lagoon heart',
        progressStart: 0.86,
        progressEnd: 1.0,
        cameraPosition: [2.6, 2.2, 15.8],
        cameraTarget: [0, 0.4, 0.2],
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

export function getNebulaStageAtProgress(
  spec: NebulaSpec,
  progress: number,
): NebulaExplorationStage {
  const clamped = Math.max(0, Math.min(1, progress));
  for (const stage of spec.explorationStages) {
    if (clamped >= stage.progressStart && clamped <= stage.progressEnd) {
      return stage;
    }
  }
  return spec.explorationStages[spec.explorationStages.length - 1];
}
