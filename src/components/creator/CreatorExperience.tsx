import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Compass,
  Github,
  Linkedin,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  CREATOR_PROFILE,
  CREATOR_PROJECTS,
  CREATOR_STAGES,
  CREATOR_TECH_NODES,
  type CreatorProject,
} from '@/src/data/creatorData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import {
  markCreatorIntroStart,
  scrollCreatorToProgress,
  setCreatorHoveredProjectId,
  setCreatorHoveredTechId,
  setCreatorPointer,
  setCreatorScrollProgress,
  setCreatorSelectedTechId,
  subscribeCreatorCoreHover,
  subscribeCreatorProjectSelect,
  subscribeCreatorTechSelect,
} from '@/src/utils/creatorScrollState';
import { playSubtleTone } from '@/src/systems/AudioSystem';

function ProjectPreviewMedia({
  project,
  className = '',
}: {
  project: CreatorProject;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center ${className}`}
        style={{
          background: `radial-gradient(ellipse at 35% 30%, ${project.accentColor}40 0%, rgba(8,13,32,0.96) 70%)`,
        }}
      >
        <span
          className="text-lg font-medium tracking-[0.22em] text-[#EAF2FF]/85"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {project.name}
        </span>
      </div>
    );
  }

  return (
    <img
      src={project.previewImage}
      alt={`${project.name} — ${project.subtitle}`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}

/**
 * Full-screen interactive 3D Creator Experience ("THE MIND BEHIND ORBITAL").
 *
 * Uses a native smooth scroll container over the live 3D CreatorObservatoryScene
 * (zero scroll hijacking, zero backdrop-filter over WebGL, distinct desktop and
 * mobile layouts) introducing Pratik Ghosh, his technology constellation, his
 * projects, and verified external profiles.
 */
export function CreatorExperience() {
  const mode = useOrbitalStore((s) => s.mode);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const setMode = useOrbitalStore((s) => s.setMode);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [stageIdx, setStageIdx] = useState(0);
  const [coreHovered, setCoreHovered] = useState(false);
  const [selectedTechId, setSelectedTechId] = useState<string>('react');
  const [activeProject, setActiveProject] = useState<CreatorProject | null>(null);
  const [introReplayKey, setIntroReplayKey] = useState(0);

  // Initialize intro reveal timing and default constellation highlight when entering Creator mode
  useEffect(() => {
    if (mode !== 'creator') return;
    markCreatorIntroStart();
    setCreatorSelectedTechId('react');
    setSelectedTechId('react');
    setStageIdx(0);
    setCreatorScrollProgress(0);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    return () => {
      document.body.style.cursor = 'auto';
      setCreatorHoveredTechId(null);
      setCreatorHoveredProjectId(null);
    };
  }, [mode]);

  // Subscribe to core hover & 3D constellation node clicks
  useEffect(() => {
    if (mode !== 'creator') return;
    const unsubCore = subscribeCreatorCoreHover((v) => setCoreHovered(v));
    const unsubTech = subscribeCreatorTechSelect((id) => {
      if (id) setSelectedTechId(id);
    });
    const unsubProject = subscribeCreatorProjectSelect((id) => {
      if (!id) return;
      const found = CREATOR_PROJECTS.find((p) => p.id === id);
      if (found) setActiveProject(found);
    });
    return () => {
      unsubCore();
      unsubTech();
      unsubProject();
    };
  }, [mode]);

  // Sync native scroll → 60fps mutable scroll state + discrete chapter index
  useEffect(() => {
    if (mode !== 'creator') return;
    const el = scrollRef.current;
    if (!el) return;

    const handleScroll = () => {
      const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
      const p = Math.max(0, Math.min(1, el.scrollTop / maxScroll));
      setCreatorScrollProgress(p);

      let nextIdx = 0;
      if (p >= 0.88) nextIdx = 4;
      else if (p >= 0.63) nextIdx = 3;
      else if (p >= 0.37) nextIdx = 2;
      else if (p >= 0.14) nextIdx = 1;
      setStageIdx((prev) => (prev === nextIdx ? prev : nextIdx));
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => el.removeEventListener('scroll', handleScroll);
  }, [mode]);

  // Track mouse & touch pointer for subtle camera perspective parallax
  useEffect(() => {
    if (mode !== 'creator') return;
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      setCreatorPointer(nx, ny);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [mode]);

  // Close project detail overlay on Escape
  useEffect(() => {
    if (!activeProject) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setActiveProject(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [activeProject]);

  if (mode !== 'creator' || introVisible) return null;

  const isOverlayOpen = activePanel !== 'none' || activeProject !== null;
  const selectedTech =
    CREATOR_TECH_NODES.find((t) => t.id === selectedTechId) ?? CREATOR_TECH_NODES[5];

  const handleSelectTech = (id: string, idx: number) => {
    playSubtleTone(480 + idx * 28, 0.07);
    setSelectedTechId(id);
    setCreatorSelectedTechId(id);
  };

  const handleReplayIntro = () => {
    playSubtleTone(520, 0.09);
    markCreatorIntroStart();
    setIntroReplayKey((k) => k + 1);
    scrollCreatorToProgress(0);
  };

  return (
    <>
      {/* Holographic floating label when hovering or touching the 3D Creator Core */}
      <AnimatePresence>
        {coreHovered && stageIdx <= 1 && !isOverlayOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed left-1/2 top-[24%] -translate-x-1/2 z-20 pointer-events-none px-4 py-1.5 border border-[#39CFFF]/55 text-[10px] sm:text-[11px] font-mono tracking-[0.22em] uppercase text-[#EAF2FF] whitespace-nowrap"
            style={{
              backgroundColor: 'rgba(6, 11, 28, 0.86)',
              boxShadow: '0 0 26px rgba(57, 207, 255, 0.24)',
            }}
          >
            Created by Pratik Ghosh
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main native smooth scroll journey sitting transparently over the 3D observatory */}
      <div
        id="orbital-creator-scroll"
        ref={scrollRef}
        className={`fixed inset-0 z-10 overflow-y-auto overflow-x-hidden orbital-scroll scroll-smooth ${
          isOverlayOpen ? 'pointer-events-none' : ''
        }`}
        style={{
          WebkitOverflowScrolling: 'touch',
          touchAction: 'pan-y',
        }}
        aria-label="The Mind Behind ORBITAL"
      >
        {/* ================= STAGE 1: CINEMATIC OBSERVATORY INTRO ================= */}
        <section className="relative flex min-h-dvh w-full flex-col items-center justify-between px-5 sm:px-10 pt-20 pb-10 sm:pt-24 sm:pb-12 text-center pointer-events-none">
          <div key={introReplayKey} className="mt-2 sm:mt-4 max-w-[820px] w-full">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="text-[10px] sm:text-[11px] font-mono tracking-[0.26em] uppercase text-[#39CFFF]"
            >
              {CREATOR_PROFILE.sectionTitle}
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto mt-2.5 max-w-[540px] text-[13px] sm:text-[15px] text-[#EAF2FF]/76 leading-relaxed"
            >
              {CREATOR_PROFILE.subtitle}
            </motion.p>
          </div>

          {/* Center open viewport keeps the interactive 3D Holographic Planetary Core unobstructed */}

          <div key={`id-${introReplayKey}`} className="w-full max-w-[820px] pb-2 sm:pb-4">
            <motion.h1
              initial={{ opacity: 0, y: 20, letterSpacing: '0.26em' }}
              animate={{ opacity: 1, y: 0, letterSpacing: '0.18em' }}
              transition={{ duration: 1.05, delay: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="font-light text-[#EAF2FF] leading-[1.05]"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2rem, 5.8vw, 4.4rem)',
                textShadow: '0 0 38px rgba(57, 207, 255, 0.28)',
              }}
            >
              {CREATOR_PROFILE.name}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.25, ease: [0.16, 1, 0.3, 1] }}
              className="mt-2.5 text-[11px] sm:text-[13px] font-mono tracking-[0.14em] uppercase text-[#C4B5FD]/90"
            >
              {CREATOR_PROFILE.designation}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 1.55, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 flex flex-wrap items-center justify-center gap-3 pointer-events-auto"
            >
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(520, 0.06);
                  scrollCreatorToProgress(0.25);
                }}
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] text-[11px] font-medium tracking-[0.14em] uppercase text-[#03040B] bg-gradient-to-r from-[#39CFFF] to-[#7DD3FC] hover:brightness-110 transition-all cursor-pointer shadow-[0_0_28px_rgba(57,207,255,0.28)]"
              >
                Enter Profile
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleReplayIntro}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] text-[11px] font-medium tracking-[0.12em] uppercase text-[#EAF2FF]/86 border border-[#EAF2FF]/24 bg-[#070B1C]/72 hover:border-[#39CFFF]/60 hover:text-[#39CFFF] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Replay Reveal
              </button>
            </motion.div>

            <p className="mt-4 text-[10px] font-mono tracking-[0.16em] uppercase text-[#EAF2FF]/45">
              Hover or tap the central core · Scroll to explore
            </p>
          </div>
        </section>

        {/* ================= STAGE 2: HOLOGRAPHIC CREATOR PROFILE ================= */}
        <section className="relative flex min-h-dvh w-full items-center justify-center lg:justify-end px-5 sm:px-10 lg:px-16 xl:px-24 py-24 pointer-events-none">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[560px] pointer-events-auto border border-[#39CFFF]/25 px-6 sm:px-8 py-7 sm:py-9"
            style={{
              background:
                'linear-gradient(155deg, rgba(16, 43, 85, 0.28) 0%, rgba(7, 11, 28, 0.90) 48%, rgba(4, 6, 18, 0.94) 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(57, 207, 255, 0.26), 0 24px 64px rgba(2, 3, 12, 0.65)',
            }}
          >
            <div className="h-[1px] w-24 mb-5 bg-gradient-to-r from-[#39CFFF] via-[#8057FF] to-transparent" />

            <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.22em] uppercase text-[#39CFFF]">
              02 · Creator Identity
            </p>

            <h2
              className="mt-2.5 text-3xl sm:text-4xl font-light tracking-[0.04em] text-[#EAF2FF]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {CREATOR_PROFILE.displayName}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#C4B5FD]">
              <span>{CREATOR_PROFILE.role}</span>
              <span className="text-[#EAF2FF]/30" aria-hidden="true">·</span>
              <span>{CREATOR_PROFILE.university}</span>
            </div>

            <p className="mt-5 text-[14px] sm:text-[15px] leading-relaxed text-[#EAF2FF]/82">
              {CREATOR_PROFILE.bio}
            </p>

            <div className="mt-6 pt-5 border-t border-[#EAF2FF]/12 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#EAF2FF]/48">
                  Education
                </div>
                <div className="mt-1 text-[#EAF2FF]/92 leading-snug">
                  {CREATOR_PROFILE.education}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#EAF2FF]/48">
                  University
                </div>
                <div className="mt-1 text-[#EAF2FF]/92 leading-snug">
                  {CREATOR_PROFILE.university}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#EAF2FF]/12">
              <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#EAF2FF]/48 mb-3">
                Areas of Interest
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-[13px] text-[#EAF2FF]/84">
                {CREATOR_PROFILE.interests.map((item) => (
                  <li key={item} className="flex items-start gap-2 leading-snug">
                    <span
                      className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#39CFFF]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </section>

        {/* ================= STAGE 3: MY TECHNOLOGY UNIVERSE ================= */}
        <section className="relative flex min-h-dvh w-full flex-col justify-between px-5 sm:px-10 lg:px-16 pt-24 pb-12 pointer-events-none">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="text-center max-w-[640px] mx-auto"
          >
            <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.24em] uppercase text-[#C4B5FD]">
              03 · My Technology Universe
            </p>
            <h2
              className="mt-2 text-2xl sm:text-4xl font-light tracking-[0.04em] text-[#EAF2FF]"
              style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
            >
              Connected Technologies Constellation
            </h2>
            <p className="mt-2 text-[13px] sm:text-[14px] text-[#EAF2FF]/68">
              Select any floating 3D node or choose a technology below to illuminate its orbit and connections.
            </p>
          </motion.div>

          {/* Center viewport left completely open so visitors interact directly with the 3D constellation */}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[820px] mx-auto space-y-3 pointer-events-auto"
          >
            {/* Interactive holographic node selector row (touch-friendly on mobile) */}
            <div
              className="flex items-center gap-1.5 overflow-x-auto orbital-no-scrollbar pb-1 sm:flex-wrap sm:justify-center"
              role="tablist"
              aria-label="Technology constellation nodes"
            >
              {CREATOR_TECH_NODES.map((node, idx) => {
                const active = selectedTech.id === node.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onMouseEnter={() => setCreatorHoveredTechId(node.id)}
                    onMouseLeave={() => setCreatorHoveredTechId(null)}
                    onClick={() => handleSelectTech(node.id, idx)}
                    className="shrink-0 inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] text-[12px] font-medium border transition-all cursor-pointer whitespace-nowrap"
                    style={{
                      borderColor: active ? `${node.accentColor}CC` : 'rgba(234,242,255,0.16)',
                      background: active
                        ? `linear-gradient(135deg, ${node.accentColor}26 0%, rgba(8,13,32,0.92) 100%)`
                        : 'rgba(6, 10, 26, 0.84)',
                      color: active ? '#EAF2FF' : 'rgba(234,242,255,0.78)',
                    }}
                  >
                    <span
                      className="font-mono text-[10px]"
                      style={{ color: node.accentColor }}
                    >
                      {node.glyph}
                    </span>
                    <span>{node.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Active node holographic detail readout */}
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedTech.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="border px-5 py-4 sm:px-6 sm:py-5"
                style={{
                  borderColor: `${selectedTech.accentColor}55`,
                  background:
                    'linear-gradient(160deg, rgba(16, 43, 85, 0.26) 0%, rgba(6, 10, 26, 0.92) 100%)',
                }}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-3">
                    <span
                      className="font-mono text-sm tracking-[0.06em]"
                      style={{ color: selectedTech.accentColor }}
                    >
                      {selectedTech.glyph}
                    </span>
                    <h3
                      className="text-xl font-medium text-[#EAF2FF]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {selectedTech.name}
                    </h3>
                  </div>
                  <span className="text-[11px] text-[#EAF2FF]/56">
                    {selectedTech.category}
                  </span>
                </div>
                <p className="mt-2 text-[13px] sm:text-[14px] leading-relaxed text-[#EAF2FF]/80">
                  {selectedTech.description}
                </p>
                <div className="mt-3 pt-3 border-t border-[#EAF2FF]/10 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px] text-[#EAF2FF]/58">
                  <span>Connected with</span>
                  {selectedTech.connections.map((cid, cIdx) => {
                    const target = CREATOR_TECH_NODES.find((t) => t.id === cid);
                    if (!target) return null;
                    const tIdx = CREATOR_TECH_NODES.findIndex((t) => t.id === cid);
                    return (
                      <span key={cid} className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectTech(target.id, tIdx)}
                          className="underline decoration-[#EAF2FF]/25 underline-offset-4 hover:text-[#EAF2FF] transition-colors cursor-pointer"
                          style={{ color: target.accentColor }}
                        >
                          {target.name}
                        </button>
                        {cIdx < selectedTech.connections.length - 1 && (
                          <span className="text-[#EAF2FF]/28" aria-hidden="true">·</span>
                        )}
                      </span>
                    );
                  })}
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </section>

        {/* ================= STAGE 4: BUILT BEYOND IDEAS (PROJECT UNIVERSE) ================= */}
        <section className="relative flex min-h-dvh w-full flex-col justify-center px-5 sm:px-10 lg:px-16 py-24 pointer-events-none">
          <div className="mx-auto w-full max-w-[1140px]">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="text-center max-w-[660px] mx-auto mb-9 sm:mb-12"
            >
              <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.24em] uppercase text-[#39CFFF]">
                04 · Project Universe
              </p>
              <h2
                className="mt-2 text-3xl sm:text-5xl font-light tracking-[0.06em] text-[#EAF2FF]"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                BUILT BEYOND IDEAS
              </h2>
              <p className="mt-2.5 text-[13px] sm:text-[15px] text-[#EAF2FF]/70">
                Select any project to explore its vision, highlights, and available links.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6 pointer-events-auto">
              {CREATOR_PROJECTS.map((project, idx) => (
                <motion.button
                  key={project.id}
                  type="button"
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.18 }}
                  transition={{
                    duration: 0.55,
                    delay: idx * 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  onMouseEnter={() => setCreatorHoveredProjectId(project.id)}
                  onMouseLeave={() => setCreatorHoveredProjectId(null)}
                  onClick={() => {
                    playSubtleTone(520 + idx * 40, 0.08);
                    setActiveProject(project);
                  }}
                  className="group text-left overflow-hidden border transition-all duration-300 cursor-pointer flex flex-col"
                  style={{
                    borderColor: `${project.accentColor}38`,
                    background:
                      'linear-gradient(165deg, rgba(16, 43, 85, 0.24) 0%, rgba(6, 10, 26, 0.92) 100%)',
                  }}
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#050816]">
                    <ProjectPreviewMedia
                      project={project}
                      className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(3,4,11,0.08) 0%, rgba(3,4,11,0.32) 60%, rgba(6,10,26,0.92) 100%)',
                      }}
                    />
                  </div>
                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div
                        className="text-[10px] font-mono tracking-[0.14em] uppercase"
                        style={{ color: project.accentColor }}
                      >
                        {project.orbitRadiusLabel}
                      </div>
                      <h3
                        className="mt-1.5 text-xl sm:text-2xl font-light tracking-[0.06em] text-[#EAF2FF] group-hover:text-white transition-colors"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {project.name}
                      </h3>
                      <p className="mt-1 text-[13px] text-[#EAF2FF]/74">
                        {project.subtitle}
                      </p>
                    </div>
                    <div
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.1em] uppercase transition-transform group-hover:translate-x-1"
                      style={{ color: project.accentColor }}
                    >
                      View Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* ================= STAGE 5: CONNECT WITH THE CREATOR ================= */}
        <section className="relative flex min-h-dvh w-full flex-col items-center justify-center px-5 sm:px-10 py-24 text-center pointer-events-none">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[700px] pointer-events-auto border border-[#8057FF]/32 px-6 sm:px-10 py-9 sm:py-12"
            style={{
              background:
                'linear-gradient(160deg, rgba(16, 43, 85, 0.28) 0%, rgba(7, 11, 28, 0.92) 55%, rgba(4, 6, 18, 0.96) 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(57, 207, 255, 0.24), 0 28px 72px rgba(2, 3, 12, 0.72)',
            }}
          >
            <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.26em] uppercase text-[#C4B5FD]">
              05 · Communication Panel
            </p>
            <h2
              className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-light tracking-[0.06em] text-[#EAF2FF]"
              style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
            >
              CONNECT WITH THE CREATOR
            </h2>
            <p className="mx-auto mt-3.5 max-w-[480px] text-[14px] sm:text-[15px] leading-relaxed text-[#EAF2FF]/76">
              {CREATOR_PROFILE.creativeDirection}
            </p>

            {/* Verified External Social Portals */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <a
                href={CREATOR_PROFILE.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playSubtleTone(540, 0.08)}
                className="group flex items-center justify-between gap-3 px-5 py-4 min-h-[56px] border border-[#EAF2FF]/20 bg-[#080D20]/84 hover:border-[#39CFFF]/70 hover:bg-[#39CFFF]/10 transition-all text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Github className="h-5 w-5 text-[#EAF2FF] group-hover:text-[#39CFFF] shrink-0 transition-colors" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#EAF2FF]">GitHub</div>
                    <div className="text-[11px] font-mono text-[#EAF2FF]/58 truncate">
                      {CREATOR_PROFILE.socials.githubHandle}
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#EAF2FF]/55 group-hover:text-[#39CFFF] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </a>

              <a
                href={CREATOR_PROFILE.socials.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playSubtleTone(580, 0.08)}
                className="group flex items-center justify-between gap-3 px-5 py-4 min-h-[56px] border border-[#EAF2FF]/20 bg-[#080D20]/84 hover:border-[#8057FF]/75 hover:bg-[#8057FF]/12 transition-all text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Linkedin className="h-5 w-5 text-[#EAF2FF] group-hover:text-[#C4B5FD] shrink-0 transition-colors" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#EAF2FF]">LinkedIn</div>
                    <div className="text-[11px] text-[#EAF2FF]/58 truncate">
                      {CREATOR_PROFILE.socials.linkedinLabel}
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#EAF2FF]/55 group-hover:text-[#C4B5FD] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </a>
            </div>

            <div className="mt-8 pt-6 border-t border-[#EAF2FF]/12 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(560, 0.09);
                  setMode('solar-system');
                }}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] text-[11px] font-medium tracking-[0.14em] uppercase text-[#03040B] bg-gradient-to-r from-[#39CFFF] to-[#7DD3FC] hover:brightness-110 transition-all cursor-pointer"
              >
                <Compass className="h-3.5 w-3.5" />
                Explore Solar System
              </button>
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(460, 0.07);
                  scrollCreatorToProgress(0);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-[11px] font-medium tracking-[0.12em] uppercase text-[#EAF2FF]/82 border border-[#EAF2FF]/22 hover:border-[#39CFFF]/55 hover:text-[#39CFFF] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Back to Top
              </button>
            </div>
          </motion.div>
        </section>
      </div>

      {/* Right-edge discrete 5-stage progress rail (desktop) */}
      <nav
        aria-label="Creator journey chapters"
        className="fixed right-5 top-1/2 -translate-y-1/2 z-20 hidden lg:flex flex-col items-end gap-3"
      >
        {CREATOR_STAGES.map((st, idx) => {
          const active = idx === stageIdx;
          return (
            <button
              key={st.label}
              type="button"
              onClick={() => {
                playSubtleTone(460 + idx * 24, 0.05);
                scrollCreatorToProgress(st.progress);
              }}
              aria-label={`Jump to ${st.label}`}
              className="group flex items-center gap-2.5 cursor-pointer py-0.5"
            >
              <span
                className={`text-[10px] font-mono tracking-[0.14em] uppercase transition-colors ${
                  active ? 'text-[#39CFFF]' : 'text-[#EAF2FF]/38 group-hover:text-[#EAF2FF]/80'
                }`}
              >
                {st.label}
              </span>
              <span
                className="h-[1px] transition-all duration-300"
                style={{
                  width: active ? '26px' : '12px',
                  backgroundColor: active ? '#39CFFF' : 'rgba(234,242,255,0.28)',
                }}
              />
            </button>
          );
        })}
      </nav>

      {/* Project Detail Modal */}
      <AnimatePresence>
        {activeProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6"
            style={{ backgroundColor: 'rgba(2, 3, 12, 0.78)' }}
            onClick={() => setActiveProject(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`${activeProject.name} project details`}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[660px] max-h-[88dvh] overflow-y-auto orbital-scroll border"
              style={{
                borderColor: `${activeProject.accentColor}66`,
                background:
                  'linear-gradient(165deg, rgba(16, 43, 85, 0.32) 0%, rgba(6, 10, 26, 0.98) 42%, rgba(4, 6, 16, 0.99) 100%)',
                boxShadow: '0 28px 80px rgba(0, 0, 0, 0.8)',
              }}
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#050816]">
                <ProjectPreviewMedia project={activeProject} />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(3,4,11,0.2) 0%, rgba(6,10,26,0.92) 100%)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setActiveProject(null)}
                  aria-label="Close project details"
                  className="absolute top-3 right-3 h-10 w-10 flex items-center justify-center border border-[#EAF2FF]/28 bg-[#050816]/82 text-[#EAF2FF] hover:border-[#39CFFF] hover:text-[#39CFFF] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-6 sm:p-8 space-y-5">
                <div>
                  <div
                    className="text-[10px] font-mono tracking-[0.16em] uppercase"
                    style={{ color: activeProject.accentColor }}
                  >
                    {activeProject.orbitRadiusLabel}
                  </div>
                  <h3
                    className="mt-1.5 text-2xl sm:text-3xl font-light tracking-[0.06em] text-[#EAF2FF]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {activeProject.name}
                  </h3>
                  <p className="mt-1 text-[13px] text-[#C4B5FD]">{activeProject.subtitle}</p>
                </div>

                <p className="text-[14px] leading-relaxed text-[#EAF2FF]/82">
                  {activeProject.description}
                </p>

                <ul className="space-y-2 border-t border-[#EAF2FF]/12 pt-4 text-[13px] text-[#EAF2FF]/78">
                  {activeProject.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5 leading-snug">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: activeProject.accentColor }}
                        aria-hidden="true"
                      />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-[#EAF2FF]/12 pt-4 space-y-3">
                  <p className="text-[12px] text-[#EAF2FF]/58">{activeProject.linkNote}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    {activeProject.launchMode && (
                      <button
                        type="button"
                        onClick={() => {
                          playSubtleTone(580, 0.08);
                          setActiveProject(null);
                          setMode(activeProject.launchMode!);
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-[11px] font-medium tracking-[0.12em] uppercase text-[#03040B] bg-gradient-to-r from-[#39CFFF] to-[#7DD3FC] hover:brightness-110 cursor-pointer"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        Launch Explorer
                      </button>
                    )}

                    {activeProject.liveUrl && (
                      <a
                        href={activeProject.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-[11px] font-medium tracking-[0.12em] uppercase border border-[#39CFFF]/55 text-[#39CFFF] hover:bg-[#39CFFF]/14 transition-colors"
                      >
                        Visit Live Site
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}

                    <a
                      href={CREATOR_PROFILE.socials.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-[11px] font-medium tracking-[0.12em] uppercase border border-[#EAF2FF]/22 text-[#EAF2FF]/86 hover:border-[#C4B5FD]/60 hover:text-[#C4B5FD] transition-colors"
                    >
                      <Github className="h-3.5 w-3.5" />
                      GitHub Profile
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
