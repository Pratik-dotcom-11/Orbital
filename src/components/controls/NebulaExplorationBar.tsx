import { useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsUp,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
} from 'lucide-react';
import { getNebulaById, getNebulaStageAtProgress } from '@/src/data/nebulaData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import {
  getLiveNebulaScrollProgress,
  setLiveNebulaScrollProgress,
  subscribeLiveNebulaScroll,
} from '@/src/utils/nebulaScrollState';
import { playSpatialFeatureChime } from '@/src/systems/AudioSystem';

/**
 * Compact, non-obstructive Nebula Exploration HUD docked neatly above BottomDock.
 * Surfaces Guided vs Free exploration toggle, Pause/Resume, interactive 6-stage
 * scroll progress scrubber, Prev/Next Feature navigation, Explore Feature focus,
 * Markers toggle, and Overview reset — without any CSS backdrop-filter over WebGL.
 */
export function NebulaExplorationBar() {
  const mode = useOrbitalStore((s) => s.mode);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const mobileDrawer = useOrbitalStore((s) => s.mobileDrawer);
  const dockCollapsed = useOrbitalStore((s) => s.dockCollapsed);

  const activeNebulaId = useOrbitalStore((s) => s.activeNebulaId);
  const exploreMode = useOrbitalStore((s) => s.nebulaExploreMode);
  const scrollProgress = useOrbitalStore((s) => s.nebulaScrollProgress);
  const guidedPaused = useOrbitalStore((s) => s.nebulaGuidedPaused);
  const selectedFeatureId = useOrbitalStore((s) => s.selectedNebulaFeatureId);
  const markersVisible = useOrbitalStore((s) => s.nebulaMarkersVisible);
  const nebulaLoading = useOrbitalStore((s) => s.nebulaLoading);

  const setExploreMode = useOrbitalStore((s) => s.setNebulaExploreMode);
  const setScrollProgress = useOrbitalStore((s) => s.setNebulaScrollProgress);
  const setGuidedPaused = useOrbitalStore((s) => s.setNebulaGuidedPaused);
  const selectFeature = useOrbitalStore((s) => s.selectNebulaFeature);
  const setMarkersVisible = useOrbitalStore((s) => s.setNebulaMarkersVisible);
  const setNebulaInfoVisible = useOrbitalStore((s) => s.setNebulaInfoVisible);
  const setMobileDrawer = useOrbitalStore((s) => s.setMobileDrawer);
  const resetNebulaExploration = useOrbitalStore((s) => s.resetNebulaExploration);
  const triggerCamera = useOrbitalStore((s) => s.triggerCamera);

  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const draggingRef = useRef(false);

  // Drive progress rail, thumb & percentage at 60fps directly via DOM refs (0 React re-renders!)
  useEffect(() => {
    const paint = (p: number) => {
      const pct = `${(p * 100).toFixed(1)}%`;
      if (fillRef.current) fillRef.current.style.width = pct;
      if (thumbRef.current) thumbRef.current.style.left = pct;
      if (pctRef.current) pctRef.current.textContent = `${Math.round(p * 100)}%`;
    };
    paint(getLiveNebulaScrollProgress());
    return subscribeLiveNebulaScroll(paint);
  }, [activeNebulaId, mode, introVisible, activePanel]);

  const updateProgressFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const next = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      setLiveNebulaScrollProgress(next, true);
      setScrollProgress(next);
      // Clear manual override via progress update & sync stage feature
      if (useOrbitalStore.getState().nebulaExploreMode !== 'guided') {
        setExploreMode('guided');
      }
      const spec = getNebulaById(useOrbitalStore.getState().activeNebulaId);
      const stage = getNebulaStageAtProgress(spec, next);
      if (stage.focusFeatureId && stage.id >= 2 && stage.id <= 5) {
        selectFeature(stage.focusFeatureId);
      } else if (stage.id === 1) {
        selectFeature(null);
      }
    },
    [setScrollProgress, setExploreMode, selectFeature],
  );

  if (mode !== 'nebulas' || introVisible || activePanel !== 'none') return null;

  const nebula = getNebulaById(activeNebulaId);
  const stage = getNebulaStageAtProgress(nebula, scrollProgress);
  const features = nebula.features;
  const activeIdx = selectedFeatureId
    ? features.findIndex((f) => f.id === selectedFeatureId)
    : -1;
  const activeFeature = activeIdx >= 0 ? features[activeIdx] : undefined;

  const goToFeature = (idx: number) => {
    if (features.length === 0) return;
    const wrapped = (idx + features.length) % features.length;
    const feat = features[wrapped];
    playSpatialFeatureChime(feat.kind, feat.position[0]);
    selectFeature(feat.id);
    setNebulaInfoVisible(true);
    setMobileDrawer('none');
    triggerCamera({
      type: 'focus-custom',
      position: feat.cameraPosition,
      target: feat.position,
    });
  };

  const handleExploreCurrent = () => {
    const target = activeFeature ?? features[0];
    if (!target) return;
    playSpatialFeatureChime(target.kind, target.position[0]);
    selectFeature(target.id);
    setNebulaInfoVisible(true);
    triggerCamera({
      type: 'focus-custom',
      position: target.cameraPosition,
      target: target.position,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateProgressFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateProgressFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  const showMobileStageGuide =
    exploreMode === 'guided' && mobileDrawer === 'none' && !nebulaLoading;
  const showMobileSwipeCue =
    showMobileStageGuide && !guidedPaused && scrollProgress < 0.04;

  return (
    <>
      {/* Mobile-only animated stage narrative overlay (pointer-events-none so entire viewport stays swipeable) */}
      <AnimatePresence>
        {showMobileStageGuide && (
          <div className="lg:hidden fixed top-[106px] left-3 right-3 z-10 pointer-events-none">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${nebula.id}-${stage.id}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                className="relative px-3 py-2 border-l-2 rounded-r-md"
                style={{
                  borderLeftColor: nebula.accentColor,
                  background:
                    'linear-gradient(90deg, rgba(6, 10, 26, 0.80) 0%, rgba(6, 10, 26, 0.44) 72%, rgba(6, 10, 26, 0.0) 100%)',
                }}
              >
                <div className="flex items-center gap-2 text-[9px] font-mono uppercase tracking-[0.12em]">
                  <span style={{ color: nebula.accentColor }}>
                    Stage {String(stage.id).padStart(2, '0')} / {String(nebula.explorationStages.length).padStart(2, '0')}
                  </span>
                  <span className="h-1 w-1 rounded-full bg-[#EAF2FF]/35" aria-hidden="true" />
                  <span className="text-[#EAF2FF]/60 truncate">{nebula.designation}</span>
                </div>
                <div
                  className="mt-0.5 text-[15px] font-medium tracking-[0.02em] text-[#EAF2FF] leading-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {stage.label}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[#EAF2FF]/76 line-clamp-2 max-w-[92%]">
                  {stage.summary}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile-only animated swipe-up cue at start of guided tour */}
      <AnimatePresence>
        {showMobileSwipeCue && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.3 }}
            className={`lg:hidden fixed left-1/2 -translate-x-1/2 z-10 pointer-events-none transition-all ${
              dockCollapsed
                ? 'bottom-[calc(10.4rem+env(safe-area-inset-bottom))]'
                : 'bottom-[calc(13.5rem+env(safe-area-inset-bottom))]'
            }`}
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-full border"
              style={{
                borderColor: `${nebula.accentColor}55`,
                backgroundColor: 'rgba(6, 10, 26, 0.78)',
              }}
            >
              <ChevronsUp className="h-3.5 w-3.5" style={{ color: nebula.accentColor }} />
              <span className="text-[9px] font-mono uppercase tracking-[0.12em] text-[#EAF2FF]/85 whitespace-nowrap">
                Swipe up to explore
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        data-nebula-ui="true"
        className={`fixed left-1/2 -translate-x-1/2 z-20 w-[calc(100vw-1.5rem)] sm:w-auto sm:min-w-[520px] max-w-[680px] orbital-panel px-2 sm:px-3 py-2 transition-all ${
          mobileDrawer !== 'none' ? 'hidden lg:block' : ''
        } ${
          dockCollapsed
            ? 'bottom-[calc(3.4rem+env(safe-area-inset-bottom))] lg:bottom-14'
            : 'bottom-[calc(6.5rem+env(safe-area-inset-bottom))] sm:bottom-[96px]'
        }`}
        aria-label="Nebula exploration controls"
      >
      {/* Mobile-only clear stage readout */}
      <div className="sm:hidden flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-[#EAF2FF]/10 text-[10px]">
        {exploreMode === 'guided' ? (
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <span className="font-mono text-[#39CFFF] shrink-0">Stage {stage.id}/6</span>
            <span className="text-[#EAF2FF]/35">·</span>
            <span className="text-[#EAF2FF]/85 truncate">{stage.label}</span>
          </span>
        ) : (
          <span className="text-[#C4B5FD]/85 truncate">
            Free 3D · Drag orbit · Pinch zoom
          </span>
        )}
        {activeFeature && (
          <span className="text-[#EC4899] truncate max-w-[115px] shrink-0">{activeFeature.label}</span>
        )}
      </div>
      {/* Top row: Mode toggle, Stage label, quick actions */}
      <div className="flex items-center justify-between gap-1 sm:gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setExploreMode('guided');
            }}
            className={`flex items-center gap-1 px-1.5 sm:px-2 h-[30px] sm:h-auto sm:py-1 text-[10px] uppercase tracking-[0.04em] sm:tracking-[0.06em] border cursor-pointer transition-colors ${
              exploreMode === 'guided'
                ? 'border-[#55C7FF]/70 bg-[#55C7FF]/18 text-[#EAF3FF]'
                : 'border-[#EAF3FF]/14 text-[#EAF3FF]/62 hover:text-[#EAF3FF]'
            }`}
            title="Scroll smoothly through 6 guided revelation stages"
          >
            <ScrollText className="h-3 w-3 text-[#55C7FF]" />
            Guided
          </button>
          <button
            type="button"
            onClick={() => {
              // Switching Guided -> Free preserves exact current camera pose
              setExploreMode('free');
            }}
            className={`flex items-center gap-1 px-1.5 sm:px-2 h-[30px] sm:h-auto sm:py-1 text-[10px] uppercase tracking-[0.04em] sm:tracking-[0.06em] border cursor-pointer transition-colors ${
              exploreMode === 'free'
                ? 'border-[#55C7FF]/70 bg-[#55C7FF]/18 text-[#EAF3FF]'
                : 'border-[#EAF3FF]/14 text-[#EAF3FF]/62 hover:text-[#EAF3FF]'
            }`}
            title="Full 3D drag orbit, right-drag pan, and wheel zoom"
          >
            <Compass className="h-3 w-3 text-[#55C7FF]" />
            Free
          </button>

          {exploreMode === 'guided' && (
            <button
              type="button"
              onClick={() => {
                setGuidedPaused(!guidedPaused);
              }}
              aria-label={guidedPaused ? 'Resume guided exploration' : 'Pause guided exploration'}
              title={guidedPaused ? 'Resume scroll-driven camera' : 'Pause scroll camera to zoom freely'}
              className="flex items-center justify-center h-[30px] w-[30px] sm:h-[24px] sm:w-[26px] border border-[#EAF3FF]/16 text-[#EAF3FF]/78 hover:border-[#55C7FF]/60 hover:text-[#55C7FF] cursor-pointer"
            >
              {guidedPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            </button>
          )}
        </div>

        {/* Center stage readout */}
        <div className="hidden sm:flex items-center gap-1.5 text-[10px] tracking-[0.04em] text-[#EAF3FF]/80 min-w-0">
          {exploreMode === 'guided' ? (
            <>
              <span className="font-mono text-[#55C7FF]">
                {stage.id}/6
              </span>
              <span className="text-[#EAF3FF]/40">·</span>
              <span className="truncate max-w-[175px]">{stage.label}</span>
            </>
          ) : (
            <span className="text-[#EAF3FF]/62">
              Drag orbit · Right-drag pan · Wheel zoom
            </span>
          )}
        </div>

        {/* Right utility actions */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => goToFeature(activeIdx <= 0 ? features.length - 1 : activeIdx - 1)}
            aria-label="Previous feature"
            title="Previous feature"
            className="flex items-center justify-center h-[30px] w-[30px] sm:h-[24px] sm:w-[24px] border border-[#EAF3FF]/14 text-[#EAF3FF]/75 hover:border-[#55C7FF]/60 hover:text-[#55C7FF] cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleExploreCurrent}
            title={activeFeature ? `Fly to ${activeFeature.label}` : 'Explore first feature'}
            className="flex items-center gap-1 px-2 h-[30px] sm:h-auto sm:py-1 text-[10px] uppercase tracking-[0.05em] border border-[#55C7FF]/45 bg-[#55C7FF]/12 text-[#EAF3FF] hover:border-[#55C7FF]/80 hover:text-[#55C7FF] cursor-pointer"
          >
            <Crosshair className="h-3 w-3 text-[#55C7FF]" />
            <span className="max-w-[92px] truncate hidden sm:inline">
              {activeFeature ? activeFeature.label : 'Explore'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => goToFeature(activeIdx + 1)}
            aria-label="Next feature"
            title="Next feature"
            className="flex items-center justify-center h-[30px] w-[30px] sm:h-[24px] sm:w-[24px] border border-[#EAF3FF]/14 text-[#EAF3FF]/75 hover:border-[#55C7FF]/60 hover:text-[#55C7FF] cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMarkersVisible(!markersVisible)}
            aria-label={markersVisible ? 'Hide feature markers' : 'Show feature markers'}
            title={markersVisible ? 'Hide 3D feature markers' : 'Show 3D feature markers'}
            className={`flex items-center justify-center h-[30px] w-[30px] sm:h-[24px] sm:w-[24px] border cursor-pointer ${
              markersVisible
                ? 'border-[#EAF3FF]/16 text-[#EAF3FF]/78 hover:border-[#55C7FF]/60 hover:text-[#55C7FF]'
                : 'border-[#EAF3FF]/10 text-[#EAF3FF]/40 hover:text-[#EAF3FF]/75'
            }`}
          >
            {markersVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
          </button>

          <button
            type="button"
            onClick={() => {
              resetNebulaExploration();
            }}
            aria-label="Return to overview"
            title="Reset to Stage 1 full nebula overview"
            className="flex items-center justify-center h-[30px] w-[30px] sm:h-[24px] sm:w-[24px] border border-[#EAF3FF]/16 text-[#EAF3FF]/78 hover:border-[#55C7FF]/60 hover:text-[#55C7FF] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Bottom row: Interactive 6-stage scroll progress track */}
      <div className="mt-2 flex items-center gap-2.5">
        <span className="text-[9px] uppercase tracking-[0.08em] text-[#EAF3FF]/48 shrink-0">
          {exploreMode === 'guided' ? (guidedPaused ? 'Paused' : 'Scroll') : 'Stage'}
        </span>

        <div
          ref={trackRef}
          role="slider"
          aria-label="Nebula exploration progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(scrollProgress * 100)}
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') setScrollProgress(scrollProgress + 0.05);
            else if (e.key === 'ArrowLeft') setScrollProgress(scrollProgress - 0.05);
          }}
          className="relative flex-1 h-4 flex items-center cursor-pointer select-none touch-none"
        >
          {/* Base rail */}
          <div className="relative w-full h-[2px] bg-[#EAF2FF]/16">
            <div
              ref={fillRef}
              className="absolute inset-y-0 left-0"
              style={{
                width: `${Math.round(scrollProgress * 1000) / 10}%`,
                background: 'linear-gradient(90deg, #EC4899 0%, #8057FF 52%, #39CFFF 100%)',
              }}
            />
            {/* Stage ticks 1..6 */}
            {nebula.explorationStages.map((st, idx) => {
              const pct = (idx / Math.max(1, nebula.explorationStages.length - 1)) * 100;
              const passed = scrollProgress >= st.progressStart;
              return (
                <span
                  key={st.id}
                  title={`Stage ${st.id}: ${st.label}`}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[5px] h-[5px] border transition-colors"
                  style={{
                    left: `${pct}%`,
                    backgroundColor: passed ? nebula.accentColor : '#080D20',
                    borderColor: passed ? nebula.accentColor : 'rgba(234, 242, 255, 0.35)',
                  }}
                />
              );
            })}
            {/* Active thumb */}
            <span
              ref={thumbRef}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[9px] h-[9px] border border-[#EAF2FF]"
              style={{
                left: `${scrollProgress * 100}%`,
                backgroundColor: nebula.accentColor,
                boxShadow: `0 0 8px ${nebula.accentColor}`,
              }}
            />
          </div>
        </div>

        <span
          ref={pctRef}
          className="font-mono tabular-nums text-[9px] text-[#EAF3FF]/70 w-7 text-right shrink-0"
        >
          {Math.round(scrollProgress * 100)}%
        </span>
      </div>
      </div>
    </>
  );
}
