/**
 * Catalog of 8 scientifically inspired Nebula Exploration environments.
 * Note: Visuals are artistic 3D volumetric-style reconstructions informed by
 * astronomical emission spectra and morphology — NOT raw telescope photographs.
 */

export type NebulaFilterMode = 'visible' | 'h-alpha' | 'o-iii' | 'infrared';

export type NebulaArchetype =
  | 'diffuse'
  | 'pillars'
  | 'supernova-web'
  | 'ring-torus'
  | 'eye-helix'
  | 'dark-silhouette';

export interface NebulaSpec {
  id: string;
  name: string;
  designation: string;
  constellation: string;
  classification: string;
  archetype: NebulaArchetype;
  distanceLy: string;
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
  cameraPosition: [number, number, number];
}

export const NEBULA_CATALOG: NebulaSpec[] = [
  {
    id: 'orion-m42',
    name: 'Orion Nebula',
    designation: 'M42 · NGC 1976',
    constellation: 'Orion',
    classification: 'Diffuse Emission / Reflection Nebula',
    archetype: 'diffuse',
    distanceLy: '1,344 ± 20 ly',
    physicalSpan: '~24 ly diameter',
    coordinates: 'RA 05h 35m 17s · Dec −05° 23′ 28″',
    primaryColor: '#7B3FA0',
    secondaryColor: '#D95D8F',
    accentColor: '#5CC4FF',
    coreColor: '#D8EEFF',
    seed: 1.7,
    description:
      'The closest massive star-forming region to Earth. Ultraviolet photons from the young Trapezium OB star cluster carve a glowing cavern in the giant Orion Molecular Cloud, ionizing hydrogen, oxygen, and sulfur gas.',
    physicalCharacteristics: [
      'Contains roughly 700 stars at various stages of formation plus over 150 protoplanetary disks ("proplyds").',
      'Total ionized gas mass estimated near 2,000 solar masses.',
      'Visible to the naked eye as the fuzzy middle "star" in Orion’s Sword.',
    ],
    discoveryInfo: 'Recorded by Nicolas-Claude Fabri de Peiresc in 1610; catalogued by Charles Messier in 1769.',
    imageryDisclaimer: 'Artistic 3D reconstruction inspired by M42 Hubble/JWST emission spectra (not a direct telescope photograph).',
    cameraPosition: [0, 3, 28],
  },
  {
    id: 'eagle-m16',
    name: 'Eagle Nebula',
    designation: 'M16 · NGC 6611',
    constellation: 'Serpens',
    classification: 'H II Region & Open Cluster',
    archetype: 'pillars',
    distanceLy: '5,700 ± 400 ly',
    physicalSpan: '70 × 55 ly',
    coordinates: 'RA 18h 18m 48s · Dec −13° 49′ 00″',
    primaryColor: '#1E5B75',
    secondaryColor: '#C97B3A',
    accentColor: '#55C7FF',
    coreColor: '#FFE5B4',
    seed: 4.3,
    description:
      'Famous for the "Pillars of Creation"—towering columns of cool interstellar hydrogen gas and dark cosmic dust spanning 4 to 5 light-years, steadily sculpted by intense stellar winds from young O-type stars.',
    physicalCharacteristics: [
      'Dense evaporating gaseous globules (EGGs) at pillar tips shield embryonic protostars.',
      'Cyan-blue cavities represent doubly ionized oxygen [O III] gas.',
      'Amber/rust rims trace singly ionized sulfur [S II] and hydrogen-alpha fronts.',
    ],
    discoveryInfo: 'Discovered by Jean-Philippe de Chéseaux in 1745; iconic pillars imaged by Hubble (1995, 2014) and JWST (2022).',
    imageryDisclaimer: 'Artistic 3D volumetric approximation modeled after M16 molecular pillar morphology.',
    cameraPosition: [2, 2, 26],
  },
  {
    id: 'carina-ngc3372',
    name: 'Carina Nebula',
    designation: 'NGC 3372 · Caldwell 92',
    constellation: 'Carina',
    classification: 'Giant H II Complex',
    archetype: 'pillars',
    distanceLy: '~8,500 ly',
    physicalSpan: '~300 ly across',
    coordinates: 'RA 10h 45m 08s · Dec −59° 52′ 04″',
    primaryColor: '#1B4F78',
    secondaryColor: '#D67C3E',
    accentColor: '#7BD8F8',
    coreColor: '#FFE0BA',
    seed: 7.9,
    description:
      'One of the largest and brightest diffuse nebulae in the sky—four times wider than Orion. Hosts the hypergiant binary system Eta Carinae and towering dust cliffs ("Cosmic Cliffs") blasted by extreme UV radiation.',
    physicalCharacteristics: [
      'Contains over 14,000 stars including some of the most luminous stars in the Milky Way.',
      'Carved by energetic outflows exceeding hundreds of km/s.',
    ],
    discoveryInfo: 'First catalogued by Nicolas-Louis de Lacaille from South Africa in 1752.',
    imageryDisclaimer: 'Artistic 3D reconstruction inspired by NGC 3372 infrared/optical imagery.',
    cameraPosition: [-4, 4, 29],
  },
  {
    id: 'crab-m1',
    name: 'Crab Nebula',
    designation: 'M1 · NGC 1952',
    constellation: 'Taurus',
    classification: 'Pulsar Wind Supernova Remnant',
    archetype: 'supernova-web',
    distanceLy: '6,500 ± 1,600 ly',
    physicalSpan: '~11 ly diameter',
    coordinates: 'RA 05h 34m 32s · Dec +22° 00′ 52″',
    primaryColor: '#3A72B8',
    secondaryColor: '#E06848',
    accentColor: '#82D4FF',
    coreColor: '#EAF6FF',
    seed: 11.2,
    description:
      'Expanding debris shell from the historic SN 1054 supernova recorded by Chinese, Japanese, and Arab astronomers. At its heart spins a neutron star pulsar rotating 30.2 times per second, driving a glowing blue synchrotron nebula.',
    physicalCharacteristics: [
      'Outward expansion speed exceeds 1,500 km/s (~0.5% the speed of light).',
      'Filamentary web glows from H-alpha, sulfur, nitrogen, and ionized oxygen.',
    ],
    discoveryInfo: 'Observed as a bright "guest star" in 1054 CE; rediscovered telescopically by John Bevis (1731).',
    imageryDisclaimer: 'Artistic 3D reconstruction representing synchrotron core and expanding supernova filaments.',
    cameraPosition: [0, 2, 24],
  },
  {
    id: 'ring-m57',
    name: 'Ring Nebula',
    designation: 'M57 · NGC 6720',
    constellation: 'Lyra',
    classification: 'Planetary Nebula',
    archetype: 'ring-torus',
    distanceLy: '2,567 ± 120 ly',
    physicalSpan: '~2.6 ly diameter',
    coordinates: 'RA 18h 53m 35s · Dec +33° 01′ 45″',
    primaryColor: '#2EA8B8',
    secondaryColor: '#D65F4A',
    accentColor: '#7BE8F5',
    coreColor: '#F5FBFF',
    seed: 15.6,
    description:
      'A glowing barrel-shaped shell of ionized gas expelled by an aging Sun-like star nearing the end of its evolution. Seen nearly pole-on from Earth, it resembles an iridescent cyan-and-amber ring framing a hot white dwarf.',
    physicalCharacteristics: [
      'Central white dwarf surface temperature exceeds 120,000 K.',
      'Inner cavity glows blue-green from doubly ionized oxygen and helium.',
    ],
    discoveryInfo: 'Discovered by Charles Messier and Antoine Darquier de Pellepoix in 1779.',
    imageryDisclaimer: 'Artistic 3D torus model reflecting M57’s bipolar barrel geometry.',
    cameraPosition: [0, 3, 21],
  },
  {
    id: 'helix-ngc7293',
    name: 'Helix Nebula',
    designation: 'NGC 7293 · Caldwell 63',
    constellation: 'Aquarius',
    classification: 'Planetary Nebula',
    archetype: 'eye-helix',
    distanceLy: '655 ± 13 ly',
    physicalSpan: '~5.7 ly outer halo',
    coordinates: 'RA 22h 29m 38s · Dec −20° 50′ 14″',
    primaryColor: '#2B8EB0',
    secondaryColor: '#D9643D',
    accentColor: '#66D6F2',
    coreColor: '#EAF6FF',
    seed: 19.4,
    description:
      'One of the closest bright planetary nebulae to Earth, often likened to an eye suspended in deep space. Thousands of dense cometary knots trail radially outward from its central white dwarf remnant.',
    physicalCharacteristics: [
      'Estimated expansion age of roughly 10,600 years.',
      'Inner oxygen-rich cavity surrounded by concentric hydrogen/nitrogen shells.',
    ],
    discoveryInfo: 'Discovered by Karl Ludwig Harding prior to 1824.',
    imageryDisclaimer: 'Artistic 3D shell reconstruction inspired by NGC 7293 optical/infrared observations.',
    cameraPosition: [0, 1.5, 22],
  },
  {
    id: 'horsehead-ic434',
    name: 'Horsehead Nebula',
    designation: 'Barnard 33 · IC 434',
    constellation: 'Orion',
    classification: 'Dark Molecular Cloud',
    archetype: 'dark-silhouette',
    distanceLy: '1,375 ± 70 ly',
    physicalSpan: '~3.5 ly tall',
    coordinates: 'RA 05h 40m 59s · Dec −02° 27′ 30″',
    primaryColor: '#8A2838',
    secondaryColor: '#D94D5C',
    accentColor: '#FF8585',
    coreColor: '#FFE0E0',
    seed: 23.1,
    description:
      'A dense, cold pillar of interstellar dust and molecular hydrogen silhouetted sharply against the crimson H-alpha glow of the background emission nebula IC 434, energized by the bright star Sigma Orionis.',
    physicalCharacteristics: [
      'Opaque dust column contains roughly 27 solar masses of cold gas.',
      'Bright upper rim glows where intense UV starlight erodes the cloud edge.',
    ],
    discoveryInfo: 'First recorded in 1888 by Williamina Fleming on a Harvard College Observatory photographic plate.',
    imageryDisclaimer: 'Artistic 3D dark-cloud silhouette set before a layered H-alpha backdrop.',
    cameraPosition: [0, 2, 24],
  },
  {
    id: 'lagoon-m8',
    name: 'Lagoon Nebula',
    designation: 'M8 · NGC 6523',
    constellation: 'Sagittarius',
    classification: 'Giant Interstellar Cloud / H II Region',
    archetype: 'diffuse',
    distanceLy: '4,100 ± 400 ly',
    physicalSpan: '110 × 50 ly',
    coordinates: 'RA 18h 03m 37s · Dec −24° 23′ 12″',
    primaryColor: '#8E3868',
    secondaryColor: '#E87B5A',
    accentColor: '#75C8FF',
    coreColor: '#FFF0E0',
    seed: 27.8,
    description:
      'A sweeping emission nebula divided by a dark dust lane resembling a cosmic lagoon. Energized by the open cluster NGC 6530, it hosts Bok globules—tiny collapsing clouds destined to form new stars.',
    physicalCharacteristics: [
      'One of only two star-forming nebulae faintly visible to the unaided eye from mid-northern latitudes.',
      'Contains the bright "Hourglass" core driven by the massive star Herschel 36.',
    ],
    discoveryInfo: 'Discovered by Giovanni Battista Hodierna before 1654.',
    imageryDisclaimer: 'Artistic 3D reconstruction inspired by M8 optical and infrared views.',
    cameraPosition: [3, 2, 27],
  },
];

export const NEBULA_FILTER_MODES: Array<{ id: NebulaFilterMode; label: string; tint: string; hint: string }> = [
  { id: 'visible', label: 'Visible', tint: '#FFFFFF', hint: 'Broadband optical approximation' },
  { id: 'h-alpha', label: 'H-Alpha (656 nm)', tint: '#FF5E6C', hint: 'Ionized hydrogen crimson emission' },
  { id: 'o-iii', label: 'O-III (501 nm)', tint: '#42E0F5', hint: 'Doubly ionized oxygen cyan cavities' },
  { id: 'infrared', label: 'Infrared', tint: '#FFAA5C', hint: 'Penetrates cooler dust filaments' },
];

export function getNebulaById(id: string): NebulaSpec {
  return NEBULA_CATALOG.find((n) => n.id === id) ?? NEBULA_CATALOG[0];
}
