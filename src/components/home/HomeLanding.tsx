import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowDown, Compass, X, Globe2 } from 'lucide-react';
import { MAIN_PLANETS, getSolarBodyById } from '@/src/data/solarSystemData';
import { NEBULA_CATALOG } from '@/src/data/nebulaData';
import { MILKY_WAY_REGIONS } from '@/src/data/galaxyData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import {
  scrollHomeToProgress,
  setHomePointer,
  setHomeScrollProgress,
  subscribeHomeHover,
  type HomeHoverInfo,
} from '@/src/utils/homeScrollState';
import { playSubtleTone } from '@/src/systems/AudioSystem';

interface StageMeta {
  index: number;
  label: string;
  destination: string;
  distance: string;
  modeLabel: string;
  progress: number;
}

const STAGES: StageMeta[] = [
  { index: 1, label: 'Origin', destination: 'Low Earth Orbit', distance: '408 km altitude', modeLabel: 'Home · Showcase', progress: 0.0 },
  { index: 2, label: 'Solar System', destination: 'Heliocentric System', distance: '0.39 – 30.1 AU', modeLabel: 'Solar System', progress: 0.22 },
  { index: 3, label: 'Nebulas', destination: 'Emission & Planetary Clouds', distance: '650 – 7,500 ly', modeLabel: 'Deep-Space Nebulas', progress: 0.44 },
  { index: 4, label: 'Milky Way', destination: 'Barred Spiral Galaxy (SBbc)', distance: '~26,700 ly to Core', modeLabel: 'Galactic Overview', progress: 0.65 },
  { index: 5, label: 'Sagittarius A*', destination: 'Supermassive Black Hole', distance: '~26,670 ly away', modeLabel: 'Relativistic Core', progress: 0.80 },
  { index: 6, label: 'Horizon', destination: 'Intergalactic Space', distance: 'Beyond the Known', modeLabel: 'Ready to Explore', progress: 1.0 },
];

const SGR_A_FEATURES = [
  {
    id: 'event-horizon',
    label: 'Event Horizon',
    stat: '~24M km wide',
    description:
      'The gravitational boundary beyond which even light cannot escape. First captured as a dark central shadow in radio interferometry by the Event Horizon Telescope (2022).',
    accentColor: '#FFB347',
  },
  {
    id: 'accretion-disk',
    label: 'Accretion Disk',
    stat: 'Superheated plasma',
    description:
      'Magnetized gas spirals inward toward the singularity, heating to billions of kelvin and glowing brightly via relativistic Doppler beaming on the approaching side.',
    accentColor: '#FF9B52',
  },
  {
    id: 'photon-ring',
    label: 'Photon Ring',
    stat: '1.5× Schwarzschild r',
    description:
      'Extreme spacetime curvature bends photons into tight circular loops around the shadow, projecting glowing lensed arches above and below the equatorial disk.',
    accentColor: '#FFD166',
  },
  {
    id: 's2-orbit',
    label: 'S2 Star Orbit',
    stat: '~7,650 km/s peak',
    description:
      'Nearby massive S-stars whip around Sagittarius A* on steep elliptical paths, letting astronomers weigh the black hole at roughly 4.3 million solar masses.',
    accentColor: '#7DE0FF',
  },
];

const HERO_SOLAR_LIST = [
  getSolarBodyById('sun'),
  ...MAIN_PLANETS,
].filter((b): b is NonNullable<typeof b> => Boolean(b));

const SOLAR_CHIP_COLORS: Record<string, string> = {
  sun: '#FFD166',
  mercury: '#C4BBB0',
  venus: '#FFA94D',
  earth: '#39CFFF',
  mars: '#E86E48',
  jupiter: '#E5B480',
  saturn: '#F2D898',
  uranus: '#53E5EF',
  neptune: '#5C98FF',
};

/**
 * Full-screen native-scroll cinematic 5-stage landing page (HOME).
 * Sits transparently over the live 3D WebGL HomeHeroScene — never hijacks native
 * scrolling, works seamlessly in both directions, and links directly into every
 * existing interactive ORBITAL environment.
 */
export function HomeLanding() {
  const mode = useOrbitalStore((s) => s.mode);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const homeSelectedObjectId = useOrbitalStore((s) => s.homeSelectedObjectId);

  const setMode = useOrbitalStore((s) => s.setMode);
  const selectBody = useOrbitalStore((s) => s.selectBody);
  const setActiveNebula = useOrbitalStore((s) => s.setActiveNebula);
  const setActiveMwRegion = useOrbitalStore((s) => s.setActiveMilkyWayRegion);
  const setActiveDeepSpace = useOrbitalStore((s) => s.setActiveDeepSpace);
  const setActivePanel = useOrbitalStore((s) => s.setActivePanel);
  const setHomeSelectedObjectId = useOrbitalStore((s) => s.setHomeSelectedObjectId);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [stageIdx, setStageIdx] = useState(0);
  const [hovered, setHovered] = useState<HomeHoverInfo | null>(null);
  const [activeSgrFeatureId, setActiveSgrFeatureId] = useState<string>('event-horizon');

  // Sync native scroll container → mutable 60fps homeScrollState + discrete stage index
  useEffect(() => {
    if (mode !== 'home') return;
    const el = scrollRef.current;
    if (!el) return;

    const handleScroll = () => {
      const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
      const p = Math.max(0, Math.min(1, el.scrollTop / maxScroll));
      setHomeScrollProgress(p);

      const nextStage =
        p < 0.14 ? 0 : p < 0.34 ? 1 : p < 0.55 ? 2 : p < 0.74 ? 3 : p < 0.92 ? 4 : 5;
      setStageIdx((prev) => (prev === nextStage ? prev : nextStage));
    };

    const handlePointerMove = (e: PointerEvent) => {
      setHomePointer(
        (e.clientX / window.innerWidth) * 2 - 1,
        (e.clientY / window.innerHeight) * 2 - 1,
      );
    };

    handleScroll();
    el.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    const unsubHover = subscribeHomeHover((info) => setHovered(info));

    return () => {
      el.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointermove', handlePointerMove);
      unsubHover();
    };
  }, [mode]);

  if (mode !== 'home') return null;

  const activeStage = STAGES[stageIdx];
  const selectedBody = getSolarBodyById(homeSelectedObjectId);
  const isSgrSelected = homeSelectedObjectId === 'sgr-a-star';
  const activeSgrFeature =
    SGR_A_FEATURES.find((f) => f.id === activeSgrFeatureId) ?? SGR_A_FEATURES[0];

  return (
    <>
      {/* Native vertical scroll journey container */}
      <div
        id="orbital-home-scroll"
        ref={scrollRef}
        className="fixed inset-0 z-10 overflow-y-auto overflow-x-hidden orbital-scroll scroll-smooth"
        aria-label="ORBITAL cinematic space journey"
      >
        {/* ================= STAGE 1: ENTER THE UNIVERSE (HERO) ================= */}
        <section className="relative flex min-h-screen w-full flex-col justify-between px-5 sm:px-10 lg:px-16 pt-20 sm:pt-24 pb-20 sm:pb-10">
          {/* Desktop left readability scrim (unchanged) */}
          <div
            className="pointer-events-none absolute inset-0 hidden sm:block"
            style={{
              background:
                'radial-gradient(ellipse 58% 72% at 18% 50%, rgba(3, 4, 11, 0.72) 0%, rgba(3, 4, 11, 0.25) 56%, transparent 80%)',
            }}
          />

          <div className="relative z-10 mt-auto mb-6 sm:my-auto max-w-[680px]">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: introVisible ? 0 : 1, y: introVisible ? 12 : 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
              className="text-[10px] sm:text-xs font-mono tracking-[0.2em] sm:tracking-[0.22em] text-[#39CFFF] uppercase"
            >
              An interactive journey through the cosmos
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: introVisible ? 0 : 1, y: introVisible ? 20 : 0 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: 0.16 }}
              className="mt-3 sm:mt-4 font-light tracking-[-0.02em] text-[#EAF2FF] leading-[0.95]"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.85rem, 8.2vw, 6.8rem)',
                textShadow: '0 8px 40px rgba(3, 4, 11, 0.72)',
              }}
            >
              BEYOND
              <br />
              <span
                style={{
                  background: 'linear-gradient(96deg, #EAF2FF 12%, #8EE6FF 60%, #C4B5FD 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                THE KNOWN.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: introVisible ? 0 : 1, y: introVisible ? 16 : 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.28 }}
              className="mt-6 max-w-[490px] text-sm sm:text-base leading-relaxed text-[#EAF2FF]/82 sm:text-[#EAF2FF]/76 max-sm:drop-shadow-[0_2px_10px_rgba(3,4,11,0.92)]"
            >
              Explore the universe, uncover distant celestial wonders, and experience the extraordinary architecture of space through an immersive 3D journey.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: introVisible ? 0 : 1, y: introVisible ? 14 : 0 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
              className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3.5"
            >
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(540, 0.08);
                  setMode('solar-system');
                }}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[44px] text-xs font-medium tracking-[0.12em] uppercase text-[#03040B] bg-[#39CFFF] hover:bg-[#7DE0FF] transition-all duration-200 cursor-pointer whitespace-nowrap shadow-[0_0_28px_rgba(57,207,255,0.28)]"
              >
                Begin Exploration
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  playSubtleTone(460, 0.06);
                  scrollHomeToProgress(0.22);
                }}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[44px] text-xs font-medium tracking-[0.12em] uppercase text-[#C4B5FD] border border-[#8057FF]/55 bg-[#8057FF]/12 hover:border-[#39CFFF] hover:bg-[#39CFFF]/14 hover:text-[#EAF2FF] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                Discover the Universe
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          </div>

          {/* Bottom Hero Strip: Refined 2x2 grid on mobile, exact inline strip on desktop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: introVisible ? 0 : 1 }}
            transition={{ duration: 0.8, delay: 0.55 }}
            className="relative z-10 flex flex-wrap items-end justify-between gap-4 border-t border-[#EAF2FF]/12 pt-4 sm:pt-5"
          >
            <div className="grid grid-cols-2 w-full sm:w-auto sm:flex sm:flex-wrap sm:items-center gap-x-6 gap-y-2.5 sm:gap-y-2 text-[10px] sm:text-[11px] font-mono tabular-nums text-[#EAF2FF]/68">
              <div className="min-w-0">
                <span className="block sm:inline text-[#EAF2FF]/42 sm:mr-2">Destination</span>
                <span className="text-[#EAF2FF] truncate block sm:inline">{activeStage.destination}</span>
              </div>
              <span className="hidden sm:inline text-[#EAF2FF]/22" aria-hidden="true">·</span>
              <div className="min-w-0">
                <span className="block sm:inline text-[#EAF2FF]/42 sm:mr-2">Distance</span>
                <span className="text-[#FFD166] truncate block sm:inline">{activeStage.distance}</span>
              </div>
              <span className="hidden sm:inline text-[#EAF2FF]/22" aria-hidden="true">·</span>
              <div className="min-w-0">
                <span className="block sm:inline text-[#EAF2FF]/42 sm:mr-2">Object</span>
                <span className="text-[#39CFFF] truncate block sm:inline">
                  {selectedBody?.name ?? (isSgrSelected ? 'Sagittarius A*' : hovered?.name ?? 'Earth & Moon')}
                </span>
              </div>
              <span className="hidden md:inline text-[#EAF2FF]/22" aria-hidden="true">·</span>
              <div className="min-w-0 sm:hidden md:block">
                <span className="block sm:inline text-[#EAF2FF]/42 sm:mr-2">Mode</span>
                <span className="text-[#C4B5FD] truncate block sm:inline">{activeStage.modeLabel}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => scrollHomeToProgress(0.22)}
              className="hidden sm:inline-flex items-center gap-2 text-[11px] tracking-[0.14em] uppercase text-[#EAF2FF]/58 hover:text-[#39CFFF] transition-colors cursor-pointer"
            >
              Scroll to descend
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        </section>

        {/* ================= STAGE 2: SOLAR SYSTEM ================= */}
        <section className="relative flex min-h-[110vh] sm:min-h-[115vh] w-full flex-col justify-start px-5 sm:px-10 lg:px-16 pt-20 pb-20 sm:pt-24 sm:pb-24">
          <div className="relative z-10 max-w-[560px]">
            <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.2em] uppercase text-[#FFD166]">
              02 · Heliocentric System
            </p>
            <h2
              className="mt-2.5 sm:mt-3 text-[1.95rem] sm:text-5xl font-light tracking-[-0.015em] text-[#EAF2FF] leading-[1.06]"
              style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
            >
              Nine worlds bound in Keplerian motion.
            </h2>
            <p className="mt-3 sm:mt-4 text-[13px] sm:text-[15px] leading-relaxed text-[#EAF2FF]/76">
              Click any planet in the 3D orbital plane—or pick a world below—to inspect its scientific profile, axial tilt, and real-time orbital parameters. Visual spacing is compressed for legibility; true linear AU scaling is available inside the simulator.
            </p>
          </div>

          <div className="relative z-10 mt-5 sm:mt-6 flex flex-col gap-3 max-w-[960px]">
            <div className="flex flex-nowrap overflow-x-auto orbital-no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible gap-2" data-home-ui="true">
              {HERO_SOLAR_LIST.map((body) => {
                const isSelected = homeSelectedObjectId === body.id;
                const color = SOLAR_CHIP_COLORS[body.id] ?? body.accentColor;
                return (
                  <button
                    key={body.id}
                    type="button"
                    onClick={() => {
                      playSubtleTone(540, 0.06);
                      setHomeSelectedObjectId(body.id);
                    }}
                    className="shrink-0 inline-flex items-center gap-2 px-3.5 py-2 sm:px-3 sm:py-1.5 min-h-[40px] sm:min-h-0 text-[11px] font-medium tracking-[0.06em] border transition-all cursor-pointer whitespace-nowrap hover:brightness-125"
                    style={{
                      color: isSelected ? '#EAF2FF' : color,
                      borderColor: isSelected ? `${color}CC` : `${color}52`,
                      backgroundColor: isSelected ? `${color}2E` : `${color}14`,
                      boxShadow: isSelected ? `0 0 18px ${color}33` : undefined,
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
                    />
                    {body.name}
                  </button>
                );
              })}
            </div>

            <div>
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(560, 0.08);
                  setMode('solar-system');
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 min-h-[44px] sm:min-h-0 text-xs font-medium tracking-[0.1em] uppercase text-[#03040B] bg-gradient-to-r from-[#FFD166] to-[#FFB347] hover:brightness-110 transition-all cursor-pointer shadow-[0_0_24px_rgba(255,193,71,0.25)]"
              >
                Open Full Solar System Simulator
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* ================= STAGE 3: DEEP-SPACE NEBULAS ================= */}
        <section className="relative flex min-h-[112vh] sm:min-h-[120vh] w-full flex-col justify-center px-5 sm:px-10 lg:px-16 pt-20 pb-24 sm:py-24">
          <div className="relative z-10 max-w-[560px]">
            <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.2em] uppercase text-[#EC4899]">
              03 · Deep-Space Nebulas
            </p>
            <h2
              className="mt-2.5 sm:mt-3 text-[1.95rem] sm:text-5xl font-light tracking-[-0.015em] text-[#EAF2FF] leading-[1.06]"
              style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
            >
              Stellar nurseries forged in light and dust.
            </h2>
            <p className="mt-3 sm:mt-4 text-[13px] sm:text-[15px] leading-relaxed text-[#EAF2FF]/76">
              Explore all eight individually reconstructed nebulae built from genuine NASA/ESA Hubble, James Webb, and ESO observatory releases—complete with infrared filters and progressive 6-stage flythroughs.
            </p>
          </div>

          <div className="relative z-10 mt-5 sm:mt-7 grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 max-w-[1220px]" data-home-ui="true">
            {NEBULA_CATALOG.map((neb) => (
              <button
                key={neb.id}
                type="button"
                onClick={() => {
                  playSubtleTone(480, 0.08);
                  setActiveNebula(neb.id);
                }}
                className="group relative text-left orbital-panel overflow-hidden p-1.5 sm:p-2.5 transition-all cursor-pointer flex flex-col gap-1.5 sm:gap-2.5 hover:brightness-110"
                style={{ borderColor: `${neb.accentColor}48` }}
              >
                <div
                  className="pointer-events-none absolute top-0 left-0 right-0 h-[2px]"
                  style={{ background: `linear-gradient(90deg, ${neb.accentColor}, transparent 85%)` }}
                />
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#050816]">
                  <img
                    src={neb.imageUrl}
                    alt={`${neb.name} (${neb.designation})`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#03040B]/70 via-transparent to-transparent" />
                </div>
                <div className="min-w-0 px-0.5 pb-0.5">
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#EAF2FF] truncate transition-colors" style={{ fontFamily: 'var(--font-display)' }}>
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: neb.accentColor, boxShadow: `0 0 8px ${neb.accentColor}` }}
                    />
                    <span className="truncate">{neb.name}</span>
                  </div>
                  <div
                    className="mt-0.5 text-[10px] sm:text-[11px] font-mono truncate opacity-80"
                    style={{ color: neb.accentColor }}
                  >
                    {neb.designation} · {neb.distanceLy}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* ================= STAGE 4: MILKY WAY GALAXY ================= */}
        <section className="relative flex min-h-[110vh] sm:min-h-[115vh] w-full flex-col justify-start px-5 sm:px-10 lg:px-16 pt-20 pb-20 sm:pt-24 sm:pb-24">
          <div className="relative z-10 max-w-[560px]">
            <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.2em] uppercase text-[#39CFFF]">
              04 · Milky Way Galaxy
            </p>
            <h2
              className="mt-2.5 sm:mt-3 text-[1.95rem] sm:text-5xl font-light tracking-[-0.015em] text-[#EAF2FF] leading-[1.06]"
              style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
            >
              A barred spiral of two hundred billion suns.
            </h2>
            <p className="mt-3 sm:mt-4 text-[13px] sm:text-[15px] leading-relaxed text-[#EAF2FF]/76">
              Navigate a scientifically grounded 3D reconstruction featuring the elongated central bar, four major logarithmic spiral arms, interstellar dust lanes, our Orion Spur home, and Sagittarius A* at the dynamical core.
            </p>
          </div>

          <div className="relative z-10 mt-5 sm:mt-6 flex flex-col gap-3 max-w-[860px]" data-home-ui="true">
            <div className="flex flex-nowrap overflow-x-auto orbital-no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible gap-2">
              {MILKY_WAY_REGIONS.map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => {
                    playSubtleTone(430, 0.08);
                    setActiveMwRegion(reg.id);
                  }}
                  className="shrink-0 inline-flex items-center gap-2 px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-[11px] sm:text-xs font-medium border transition-all cursor-pointer whitespace-nowrap hover:brightness-125"
                  style={{
                    color: reg.accentColor,
                    borderColor: `${reg.accentColor}52`,
                    backgroundColor: `${reg.accentColor}14`,
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: reg.accentColor, boxShadow: `0 0 8px ${reg.accentColor}` }}
                  />
                  {reg.name}
                </button>
              ))}
            </div>
            <div>
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(420, 0.08);
                  setMode('milky-way');
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 min-h-[44px] sm:min-h-0 text-xs font-medium tracking-[0.1em] uppercase text-[#03040B] bg-gradient-to-r from-[#39CFFF] to-[#7DD3FC] hover:brightness-110 transition-all cursor-pointer shadow-[0_0_24px_rgba(57,207,255,0.24)]"
              >
                Enter Milky Way Reconstruction
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* ================= STAGE 5: SAGITTARIUS A* BLACK HOLE ================= */}
        <section className="relative flex min-h-[112vh] sm:min-h-[116vh] w-full flex-col justify-between px-5 sm:px-10 lg:px-16 pt-20 pb-24 sm:py-24">
          {/* Desktop subtle left scrim so typography stays crisp beside the glowing accretion disk */}
          <div
            className="pointer-events-none absolute inset-0 hidden sm:block"
            style={{
              background:
                'radial-gradient(ellipse 56% 70% at 18% 50%, rgba(3, 4, 11, 0.68) 0%, rgba(3, 4, 11, 0.20) 58%, transparent 82%)',
            }}
          />

          <div className="relative z-10 mt-auto mb-4 sm:my-auto max-w-[540px] max-sm:drop-shadow-[0_2px_12px_rgba(3,4,11,0.9)]">
            <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.2em] uppercase text-[#FFB347]">
              05 · Supermassive Black Hole
            </p>
            <h2
              className="mt-2.5 sm:mt-3 text-[1.95rem] sm:text-5xl font-light tracking-[-0.015em] text-[#EAF2FF] leading-[1.06]"
              style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
            >
              Sagittarius A*. Gravity beyond escape.
            </h2>
            <p className="mt-3 sm:mt-4 text-[13px] sm:text-[15px] leading-relaxed text-[#EAF2FF]/76">
              At the exact dynamical centre of our Milky Way lurks a 4.3-million-solar-mass black hole. Click the event horizon—or choose a feature below—to inspect the relativistic accretion disk, photon ring, and racing S-stars.
            </p>

            {/* Compact short-detail readouts matching Hero strip */}
            <div className="mt-4 grid grid-cols-2 sm:flex sm:flex-wrap gap-x-5 gap-y-2 border-t border-[#FFB347]/22 pt-3.5 text-[10px] sm:text-[11px] font-mono tabular-nums">
              <div>
                <span className="block text-[#EAF2FF]/42">Mass</span>
                <span className="text-[#FFD166]">~4.3M M☉</span>
              </div>
              <div>
                <span className="block text-[#EAF2FF]/42">Horizon</span>
                <span className="text-[#FFB347]">~24M km</span>
              </div>
              <div>
                <span className="block text-[#EAF2FF]/42">Distance</span>
                <span className="text-[#39CFFF]">26,670 ly</span>
              </div>
              <div>
                <span className="block text-[#EAF2FF]/42">First Image</span>
                <span className="text-[#C4B5FD]">EHT · 2022</span>
              </div>
            </div>

            {/* Interactive feature chips matching Solar System & Milky Way sections */}
            <div className="mt-4 flex flex-nowrap overflow-x-auto orbital-no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible gap-2" data-home-ui="true">
              {SGR_A_FEATURES.map((feat) => {
                const active = activeSgrFeatureId === feat.id && isSgrSelected;
                return (
                  <button
                    key={feat.id}
                    type="button"
                    onClick={() => {
                      playSubtleTone(460, 0.06);
                      setActiveSgrFeatureId(feat.id);
                      setHomeSelectedObjectId('sgr-a-star');
                    }}
                    className="shrink-0 inline-flex items-center gap-2 px-3.5 py-2 sm:px-3 sm:py-1.5 min-h-[40px] sm:min-h-0 text-[11px] font-medium tracking-[0.06em] border transition-all cursor-pointer whitespace-nowrap hover:brightness-125"
                    style={{
                      color: active ? '#EAF2FF' : feat.accentColor,
                      borderColor: active ? `${feat.accentColor}CC` : `${feat.accentColor}52`,
                      backgroundColor: active ? `${feat.accentColor}30` : `${feat.accentColor}14`,
                      boxShadow: active ? `0 0 18px ${feat.accentColor}33` : undefined,
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: feat.accentColor, boxShadow: `0 0 8px ${feat.accentColor}` }}
                    />
                    {feat.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(440, 0.08);
                  setActiveDeepSpace('black-hole');
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 min-h-[44px] sm:min-h-0 text-xs font-medium tracking-[0.1em] uppercase text-[#03040B] bg-gradient-to-r from-[#FFB347] to-[#FFD166] hover:brightness-110 transition-all cursor-pointer shadow-[0_0_24px_rgba(255,179,71,0.28)]"
              >
                Enter Black Hole Simulation
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(420, 0.07);
                  setActiveMwRegion('sgr-a-star');
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 min-h-[44px] sm:min-h-0 text-xs font-medium tracking-[0.1em] uppercase text-[#D8B4FE] border border-[#A855F7]/55 bg-[#A855F7]/12 hover:border-[#C4B5FD] hover:bg-[#A855F7]/22 hover:text-[#EAF2FF] transition-all cursor-pointer"
              >
                Locate in Milky Way
              </button>
            </div>
          </div>
        </section>

        {/* ================= STAGE 6: CONTINUE EXPLORING ================= */}
        <section className="relative flex min-h-screen w-full flex-col items-center justify-center px-5 sm:px-10 text-center pt-20 pb-28 sm:py-24">
          <div className="relative z-10 max-w-[740px] w-full">
            <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.24em] uppercase text-[#C4B5FD]">
              06 · Launch Sequence
            </p>
            <h2
              className="mt-3 sm:mt-4 font-light tracking-[-0.02em] text-[#EAF2FF] leading-[1.02]"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.25rem, 6vw, 5rem)',
                textWrap: 'balance',
              }}
            >
              THE UNIVERSE IS WAITING.
            </h2>
            <p className="mx-auto mt-4 sm:mt-5 max-w-[520px] text-[13px] sm:text-base leading-relaxed text-[#EAF2FF]/72">
              Step into full interactive control—orbit planets in Keplerian time, slice through Earth’s terrain layers, journey inside Hubble nebulae, or chart the Milky Way core.
            </p>

            <div className="mt-6 sm:mt-7 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3.5">
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(560, 0.09);
                  setMode('solar-system');
                }}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[46px] sm:min-h-0 text-xs font-medium tracking-[0.14em] uppercase text-[#03040B] bg-gradient-to-r from-[#39CFFF] to-[#7DD3FC] hover:brightness-110 transition-all cursor-pointer shadow-[0_0_32px_rgba(57,207,255,0.3)]"
              >
                Explore the Cosmos
                <Compass className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(520, 0.07);
                  setMode('earth');
                }}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[46px] sm:min-h-0 text-xs font-medium tracking-[0.12em] uppercase text-[#7CF0E2] border border-[#38D9C8]/55 bg-[#38D9C8]/12 hover:border-[#38D9C8] hover:bg-[#38D9C8]/22 hover:text-[#EAF2FF] transition-all cursor-pointer"
              >
                <Globe2 className="h-3.5 w-3.5" />
                Inspect Earth Globe
              </button>
            </div>

            <div className="mt-6 sm:mt-7 flex flex-wrap items-center justify-center gap-x-5 sm:gap-x-6 gap-y-2.5 text-[11px] tracking-[0.1em] uppercase">
              <button type="button" onClick={() => setMode('nebulas')} className="text-[#F472B6]/85 hover:text-[#F9A8D4] transition-colors cursor-pointer py-1">
                Nebulas
              </button>
              <button type="button" onClick={() => setMode('milky-way')} className="text-[#FFD166]/85 hover:text-[#FFE39A] transition-colors cursor-pointer py-1">
                Milky Way
              </button>
              <button type="button" onClick={() => setMode('deep-space')} className="text-[#C084FC]/85 hover:text-[#DDD6FE] transition-colors cursor-pointer py-1">
                Deep Space
              </button>
              <button type="button" onClick={() => setActivePanel('discoveries')} className="text-[#39CFFF]/85 hover:text-[#8EE6FF] transition-colors cursor-pointer py-1">
                Discoveries
              </button>
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(540, 0.07);
                  setMode('creator');
                }}
                className="text-[#C084FC]/90 hover:text-[#EAF2FF] transition-colors cursor-pointer py-1"
              >
                Creator
              </button>
              <button type="button" onClick={() => setActivePanel('settings')} className="text-[#C4B5FD]/85 hover:text-[#EAF2FF] transition-colors cursor-pointer py-1">
                Settings
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Right-edge discrete Stage Progress Rail (desktop) */}
      <nav
        aria-label="Landing page stages"
        className="fixed right-5 top-1/2 -translate-y-1/2 z-20 hidden lg:flex flex-col items-end gap-3"
        data-home-ui="true"
      >
        {STAGES.map((st, idx) => {
          const active = idx === stageIdx;
          return (
            <button
              key={st.label}
              type="button"
              onClick={() => scrollHomeToProgress(st.progress)}
              className="group flex items-center gap-2.5 cursor-pointer"
              aria-label={`Jump to ${st.label}`}
            >
              <span
                className={`text-[10px] font-mono uppercase tracking-[0.12em] transition-opacity duration-200 ${
                  active ? 'text-[#39CFFF] opacity-100' : 'text-[#EAF2FF]/52 opacity-0 group-hover:opacity-100'
                }`}
              >
                0{st.index} {st.label}
              </span>
              <span
                className={`block h-[1px] transition-all duration-300 ${
                  active ? 'w-7 bg-[#39CFFF]' : 'w-3 bg-[#EAF2FF]/32 group-hover:w-5 group-hover:bg-[#EAF2FF]/75'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Mobile bottom compact stage navigator (hidden on desktop lg+) */}
      {!selectedBody && !isSgrSelected && activePanel === 'none' && (
        <nav
          aria-label="Mobile stage progress"
          data-home-ui="true"
          className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-20 flex lg:hidden items-center gap-3 orbital-panel px-3.5 py-2"
        >
          <span className="text-[10px] font-mono tabular-nums text-[#39CFFF] whitespace-nowrap">
            0{activeStage.index}/06
          </span>
          <div className="flex items-center gap-1.5">
            {STAGES.map((st, idx) => {
              const active = idx === stageIdx;
              return (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => scrollHomeToProgress(st.progress)}
                  aria-label={`Jump to ${st.label}`}
                  className="py-1.5 px-0.5 cursor-pointer"
                >
                  <span
                    className={`block h-[2px] transition-all duration-300 ${
                      active ? 'w-5 bg-[#39CFFF]' : 'w-2 bg-[#EAF2FF]/28'
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#EAF2FF]/72 whitespace-nowrap">
            {activeStage.label}
          </span>
        </nav>
      )}

      {/* Interactive 3D Object Info Card when user clicks a planet on the landing page */}
      <AnimatePresence>
        {selectedBody && activePanel === 'none' && (
          <motion.aside
            key={selectedBody.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            data-home-ui="true"
            className="fixed bottom-[max(0.9rem,env(safe-area-inset-bottom))] left-3.5 right-3.5 sm:bottom-6 sm:left-auto sm:right-6 sm:w-[360px] z-30 orbital-panel overflow-hidden"
            style={{ borderColor: `${selectedBody.accentColor}55` }}
            aria-label={`${selectedBody.name} quick overview`}
          >
            <div
              className="h-[2px] w-full"
              style={{
                background: `linear-gradient(90deg, ${selectedBody.accentColor}, #8057FF 65%, transparent)`,
              }}
            />
            <div className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.12em]" style={{ color: selectedBody.accentColor }}>
                    {selectedBody.classification}
                  </div>
                  <h3 className="mt-1 text-2xl font-medium text-[#EAF2FF]" style={{ fontFamily: 'var(--font-display)' }}>
                    {selectedBody.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setHomeSelectedObjectId(null)}
                  aria-label="Close object card"
                  className="inline-flex h-7 w-7 items-center justify-center text-[#EAF2FF]/62 hover:text-[#39CFFF] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums text-[#EAF2FF]/70">
                <span>{selectedBody.orbitalDistanceLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedBody.diameterKm.toLocaleString()} km</span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#EAF2FF]/76">
                {selectedBody.description}
              </p>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSubtleTone(580, 0.08);
                    selectBody(selectedBody.id);
                    setHomeSelectedObjectId(null);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-[11px] font-medium uppercase tracking-[0.1em] text-[#03040B] bg-[#39CFFF] hover:bg-[#7DE0FF] transition-colors cursor-pointer"
                >
                  Inspect in 3D Explorer
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                {selectedBody.id === 'earth' && (
                  <button
                    type="button"
                    onClick={() => {
                      setHomeSelectedObjectId(null);
                      setMode('earth');
                    }}
                    className="py-2.5 px-3 text-[11px] uppercase tracking-[0.08em] text-[#38D9C8] orbital-btn cursor-pointer"
                  >
                    Globe
                  </button>
                )}
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Interactive Quick Info Card for Sagittarius A* when clicked in 3D or via Stage 5 chips */}
      <AnimatePresence>
        {isSgrSelected && activePanel === 'none' && (
          <motion.aside
            key="sgr-a-star-card"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            data-home-ui="true"
            className="fixed bottom-[max(0.9rem,env(safe-area-inset-bottom))] left-3.5 right-3.5 sm:bottom-6 sm:left-auto sm:right-6 sm:w-[360px] z-30 orbital-panel overflow-hidden"
            style={{ borderColor: 'rgba(255, 179, 71, 0.42)' }}
            aria-label="Sagittarius A* quick overview"
          >
            <div
              className="h-[2px] w-full"
              style={{
                background: `linear-gradient(90deg, ${activeSgrFeature.accentColor}, #8057FF 65%, transparent)`,
              }}
            />
            <div className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#FFB347]">
                    Supermassive Black Hole · {activeSgrFeature.label}
                  </div>
                  <h3 className="mt-1 text-2xl font-medium text-[#EAF2FF]" style={{ fontFamily: 'var(--font-display)' }}>
                    Sagittarius A*
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setHomeSelectedObjectId(null)}
                  aria-label="Close black hole card"
                  className="inline-flex h-7 w-7 items-center justify-center text-[#EAF2FF]/62 hover:text-[#FFB347] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-[#EAF2FF]/72">
                <span>~4.3M M☉</span>
                <span aria-hidden="true">·</span>
                <span>26,670 ly</span>
                <span aria-hidden="true">·</span>
                <span style={{ color: activeSgrFeature.accentColor }}>{activeSgrFeature.stat}</span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#EAF2FF]/78">
                {activeSgrFeature.description}
              </p>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSubtleTone(460, 0.08);
                    setActiveDeepSpace('black-hole');
                    setHomeSelectedObjectId(null);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-[11px] font-medium uppercase tracking-[0.1em] text-[#03040B] bg-[#FFB347] hover:bg-[#FFD166] transition-colors cursor-pointer"
                >
                  Inspect in 3D Explorer
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHomeSelectedObjectId(null);
                    setActiveMwRegion('sgr-a-star');
                  }}
                  className="py-2.5 px-3 text-[11px] uppercase tracking-[0.08em] text-[#C4B5FD] orbital-btn cursor-pointer"
                >
                  Galaxy
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Subtle Floating Hover Label synced directly to 3D raycast */}
      {hovered && !selectedBody && !isSgrSelected && activePanel === 'none' && (
        <div
          className="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 z-20 orbital-panel px-4 py-2 hidden sm:flex items-center gap-3"
          style={{ borderColor: `${hovered.accentColor}66` }}
          aria-hidden="true"
        >
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: hovered.accentColor }} />
          <span className="text-xs font-medium text-[#EAF2FF]" style={{ fontFamily: 'var(--font-display)' }}>
            {hovered.name}
          </span>
          <span className="text-[11px] font-mono text-[#EAF2FF]/60">{hovered.subtitle}</span>
        </div>
      )}
    </>
  );
}
