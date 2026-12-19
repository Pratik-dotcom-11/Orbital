/**
 * Centralized ORBITAL multi-color astronomical design system.
 * Maps scientific object categories consistently across 3D scenes, markers,
 * navigation highlights, panels, and interactive controls.
 */

export const ORBITAL_COLORS = {
  midnightBlack: '#03040B',
  deepSpaceNavy: '#080D20',
  cosmicBlue: '#102B55',
  electricCyan: '#39CFFF',
  nebulaViolet: '#8057FF',
  cosmicPurple: '#A855F7',
  magenta: '#EC4899',
  stellarAmber: '#FFB347',
  solarGold: '#FFD166',
  auroraTeal: '#38D9C8',
  softWhite: '#EAF2FF',
} as const;

export type AstronomicalDomain =
  | 'stellar'
  | 'planet'
  | 'earth'
  | 'nebula'
  | 'galactic'
  | 'black-hole'
  | 'moon'
  | 'dwarf'
  | 'comet';

export interface DomainTheme {
  accent: string;
  secondary: string;
  badgeBg: string;
  border: string;
}

export const DOMAIN_THEMES: Record<AstronomicalDomain, DomainTheme> = {
  stellar: {
    accent: ORBITAL_COLORS.solarGold,
    secondary: ORBITAL_COLORS.stellarAmber,
    badgeBg: 'rgba(255, 209, 102, 0.14)',
    border: 'rgba(255, 179, 71, 0.45)',
  },
  planet: {
    accent: ORBITAL_COLORS.electricCyan,
    secondary: ORBITAL_COLORS.nebulaViolet,
    badgeBg: 'rgba(57, 207, 255, 0.13)',
    border: 'rgba(57, 207, 255, 0.42)',
  },
  earth: {
    accent: ORBITAL_COLORS.auroraTeal,
    secondary: ORBITAL_COLORS.electricCyan,
    badgeBg: 'rgba(56, 217, 200, 0.14)',
    border: 'rgba(57, 207, 255, 0.5)',
  },
  nebula: {
    accent: ORBITAL_COLORS.magenta,
    secondary: ORBITAL_COLORS.cosmicPurple,
    badgeBg: 'rgba(236, 72, 153, 0.14)',
    border: 'rgba(168, 85, 247, 0.48)',
  },
  galactic: {
    accent: ORBITAL_COLORS.electricCyan,
    secondary: '#4E86FF',
    badgeBg: 'rgba(57, 207, 255, 0.13)',
    border: 'rgba(57, 207, 255, 0.45)',
  },
  'black-hole': {
    accent: ORBITAL_COLORS.stellarAmber,
    secondary: ORBITAL_COLORS.nebulaViolet,
    badgeBg: 'rgba(128, 87, 255, 0.16)',
    border: 'rgba(255, 179, 71, 0.52)',
  },
  moon: {
    accent: '#9EC5FF',
    secondary: ORBITAL_COLORS.softWhite,
    badgeBg: 'rgba(158, 197, 255, 0.12)',
    border: 'rgba(158, 197, 255, 0.35)',
  },
  dwarf: {
    accent: ORBITAL_COLORS.auroraTeal,
    secondary: '#9EC5FF',
    badgeBg: 'rgba(56, 217, 200, 0.12)',
    border: 'rgba(56, 217, 200, 0.38)',
  },
  comet: {
    accent: ORBITAL_COLORS.electricCyan,
    secondary: ORBITAL_COLORS.auroraTeal,
    badgeBg: 'rgba(57, 207, 255, 0.13)',
    border: 'rgba(56, 217, 200, 0.45)',
  },
};

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getDomainForSolarBody(category: string, id: string): AstronomicalDomain {
  if (category === 'star') return 'stellar';
  if (id === 'earth') return 'earth';
  if (category === 'moon') return 'moon';
  if (category === 'dwarf') return 'dwarf';
  if (category === 'comet') return 'comet';
  return 'planet';
}
