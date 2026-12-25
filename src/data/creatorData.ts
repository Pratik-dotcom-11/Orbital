import orbitalPreviewImg from '@/src/assets/images/project_orbital_preview_1798209042824.jpg';
import subpilotPreviewImg from '@/src/assets/images/project_subpilot_preview_1798209043712.jpg';
import cafeosPreviewImg from '@/src/assets/images/project_cafeos_preview_1798209045433.jpg';
import diyaPreviewImg from '@/src/assets/images/project_diya_preview_1798209045406.jpg';

export interface CreatorTechNode {
  id: string;
  name: string;
  glyph: string;
  category: string;
  description: string;
  accentColor: string;
  position: [number, number, number];
  connections: string[];
}

export interface CreatorProject {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  highlights: string[];
  accentColor: string;
  orbitRadiusLabel: string;
  previewImage: string;
  liveUrl?: string;
  launchMode?: 'solar-system' | 'home';
  linkNote: string;
  orbitPos: [number, number, number];
}

export interface CreatorStageMeta {
  index: number;
  label: string;
  chapter: string;
  progress: number;
}

export const CREATOR_PROFILE = {
  sectionTitle: 'THE MIND BEHIND ORBITAL',
  subtitle: 'Every universe begins with an idea. This one began with curiosity.',
  creativeDirection: 'Explore the universe. Discover the mind behind it.',
  name: 'PRATIK GHOSH',
  displayName: 'Pratik Ghosh',
  designation: 'Developer · Technology Enthusiast · Space Explorer',
  role: 'Student Developer',
  education: 'B.Tech in Computer Science and Engineering',
  university: 'JIS University',
  bio: "I'm a student developer passionate about technology, creative problem-solving, and building digital experiences that bring ideas to life. ORBITAL represents my curiosity about the universe and my interest in combining technology, creativity, and interactive 3D environments.",
  interests: [
    'Software Development',
    'Artificial Intelligence',
    'Machine Learning',
    '3D Web Experiences',
    'Space and Astronomy',
    'Building Innovative Digital Products',
  ],
  socials: {
    github: 'https://github.com/Pratik-dotcom-11',
    githubHandle: 'Pratik-dotcom-11',
    linkedin: 'https://www.linkedin.com/in/pratik-ghosh-255b0a32b/',
    linkedinLabel: 'Pratik Ghosh',
  },
} as const;

export const CREATOR_STAGES: CreatorStageMeta[] = [
  { index: 1, label: 'Observatory', chapter: '01 · Origin', progress: 0.0 },
  { index: 2, label: 'Profile', chapter: '02 · Identity', progress: 0.25 },
  { index: 3, label: 'Technologies', chapter: '03 · Constellation', progress: 0.50 },
  { index: 4, label: 'Projects', chapter: '04 · Built Beyond Ideas', progress: 0.76 },
  { index: 5, label: 'Connect', chapter: '05 · Signals', progress: 1.0 },
];

export const CREATOR_TECH_NODES: CreatorTechNode[] = [
  {
    id: 'c',
    name: 'C',
    glyph: 'C',
    category: 'Systems Language',
    description:
      'Foundational procedural language used to build strong intuition for memory, algorithms, and low-level program execution.',
    accentColor: '#60A5FA',
    position: [-5.2, 2.2, -3.4],
    connections: ['python', 'git'],
  },
  {
    id: 'python',
    name: 'Python',
    glyph: 'Py',
    category: 'General Purpose & AI',
    description:
      'Clean, expressive language explored for problem-solving, scripting, and studying artificial intelligence and machine learning concepts.',
    accentColor: '#FFD166',
    position: [-2.6, 3.6, -5.0],
    connections: ['c', 'javascript', 'git'],
  },
  {
    id: 'html',
    name: 'HTML',
    glyph: '<>',
    category: 'Web Structure',
    description:
      'Semantic markup forming the accessible backbone of modern web interfaces and structured interactive experiences.',
    accentColor: '#FB923C',
    position: [-4.8, -1.6, -2.8],
    connections: ['css', 'javascript'],
  },
  {
    id: 'css',
    name: 'CSS',
    glyph: '#',
    category: 'Visual Styling',
    description:
      'Layout, responsive composition, motion curves, and typographic polish across desktop and mobile viewports.',
    accentColor: '#38BDF8',
    position: [-1.4, -2.8, -4.4],
    connections: ['html', 'javascript', 'react'],
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    glyph: 'JS',
    category: 'Interactive Logic',
    description:
      'Drives interactivity, animation timing, state transitions, and real-time browser experiences including WebGL interfaces.',
    accentColor: '#FACC15',
    position: [1.6, 0.4, -4.8],
    connections: ['html', 'css', 'react', 'python', 'supabase'],
  },
  {
    id: 'react',
    name: 'React',
    glyph: 'Re',
    category: 'UI Architecture',
    description:
      'Component-based frontend framework powering ORBITAL’s modular interface, panels, and state-driven transitions.',
    accentColor: '#39CFFF',
    position: [3.8, 2.5, -3.4],
    connections: ['javascript', 'css', 'supabase', 'github'],
  },
  {
    id: 'supabase',
    name: 'Supabase',
    glyph: 'Sb',
    category: 'Backend & Database',
    description:
      'Open-source backend platform used for structured data storage, authentication flows, and scalable web app foundations.',
    accentColor: '#34D399',
    position: [5.0, -1.4, -3.8],
    connections: ['react', 'javascript', 'git'],
  },
  {
    id: 'git',
    name: 'Git',
    glyph: 'git',
    category: 'Version Control',
    description:
      'Tracks code history, branches, and iterations cleanly while building and refining digital projects over time.',
    accentColor: '#F472B6',
    position: [2.2, -3.0, -2.4],
    connections: ['github', 'c', 'python', 'supabase'],
  },
  {
    id: 'github',
    name: 'GitHub',
    glyph: 'GH',
    category: 'Code Collaboration',
    description:
      'Home for repositories, documentation, project showcases, and sharing software experiments openly with the world.',
    accentColor: '#C084FC',
    position: [5.2, 0.8, -1.4],
    connections: ['git', 'react'],
  },
];

export const CREATOR_PROJECTS: CreatorProject[] = [
  {
    id: 'orbital',
    name: 'ORBITAL',
    subtitle: 'Immersive 3D Space Exploration',
    description:
      'An interactive 3D astronomy platform designed to transform static space learning into an atmospheric journey across the Solar System, Earth, nebulae, the Milky Way, and deep space.',
    highlights: [
      'Real-time 3D Solar System, Earth terrain globe, Milky Way, and deep-space black hole environments',
      '8 observatory-sourced Nebula Explorer reconstructions with guided scroll storytelling',
      'Custom GLSL shaders, procedural textures, adaptive quality, and responsive mobile controls',
    ],
    accentColor: '#39CFFF',
    orbitRadiusLabel: 'Orbit 01 · Flagship',
    previewImage: orbitalPreviewImg,
    liveUrl: 'https://space-orbital.vercel.app',
    launchMode: 'solar-system',
    linkNote: 'Live deployment available and interactive directly inside this experience.',
    orbitPos: [-5.6, 1.5, -2.4],
  },
  {
    id: 'subpilot',
    name: 'SUBPILOT',
    subtitle: 'Subscription Management Platform',
    description:
      'A focused digital product concept built to organize recurring services, renewals, and spending visibility inside a calm, structured interface.',
    highlights: [
      'Clean overview of recurring subscriptions and upcoming renewal timelines',
      'Designed around clarity, calm visual hierarchy, and reduced mental clutter',
      'Built to explore full-stack web product architecture and intuitive UX flows',
    ],
    accentColor: '#8057FF',
    orbitRadiusLabel: 'Orbit 02 · Platform',
    previewImage: subpilotPreviewImg,
    linkNote: 'Explore more updates and repositories on Pratik’s GitHub profile.',
    orbitPos: [-1.9, -1.8, -3.6],
  },
  {
    id: 'cafeos',
    name: 'CAFEOS',
    subtitle: 'Restaurant Management Platform',
    description:
      'An integrated software platform designed to streamline modern cafe and restaurant operations through clean workflow organization and attentive visual design.',
    highlights: [
      'Structured operational views supporting day-to-day service coordination',
      'Modern dark-surface interface crafted for quick readability and ease of use',
      'Explores real-world business software design from idea to interactive UI',
    ],
    accentColor: '#FFB347',
    orbitRadiusLabel: 'Orbit 03 · Operations',
    previewImage: cafeosPreviewImg,
    linkNote: 'Explore more updates and repositories on Pratik’s GitHub profile.',
    orbitPos: [2.1, 1.7, -3.2],
  },
  {
    id: 'digital-diya',
    name: 'DIGITAL DIYA',
    subtitle: 'Interactive Diwali Greeting Website',
    description:
      'A warm, interactive web greeting crafted to celebrate the spirit of Diwali through glowing light, thoughtful motion, and shareable festive design.',
    highlights: [
      'Atmospheric interactive lighting centered around a luminous digital diya',
      'Responsive festive experience designed to feel personal across phones and desktops',
      'Blends creative frontend expression with cultural storytelling on the web',
    ],
    accentColor: '#EC4899',
    orbitRadiusLabel: 'Orbit 04 · Interactive',
    previewImage: diyaPreviewImg,
    linkNote: 'Explore more updates and repositories on Pratik’s GitHub profile.',
    orbitPos: [5.5, -1.4, -2.2],
  },
];
