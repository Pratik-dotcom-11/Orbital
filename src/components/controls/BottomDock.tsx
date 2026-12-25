import { useState, useEffect } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  ChevronDown,
  ChevronUp,
  Globe2,
  Orbit,
} from 'lucide-react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { getSolarBodyById } from '@/src/data/solarSystemData';
import { getNebulaById } from '@/src/data/nebulaData';
import { getDeepSpaceRegionById, getMilkyWayRegionById } from '@/src/data/galaxyData';
import { playSubtleTone } from '@/src/systems/AudioSystem';

export function BottomDock() {
  const mode = useOrbitalStore((s) => s.mode);
  const selectedBodyId = useOrbitalStore((s) => s.selectedBodyId);
  const activeNebulaId = useOrbitalStore((s) => s.activeNebulaId);
  const activeMwId = useOrbitalStore((s) => s.activeMilkyWayRegionId);
  const activeDsId = useOrbitalStore((s) => s.activeDeepSpaceId);
  const cinematicMode = useOrbitalStore((s) => s.cinematicMode);
  const dockCollapsed = useOrbitalStore((s) => s.dockCollapsed);
  const mobileDrawer = useOrbitalStore((s) => s.mobileDrawer);
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const introVisible = useOrbitalStore((s) => s.introVisible);

  const triggerCamera = useOrbitalStore((s) => s.triggerCamera);
  const setMode = useOrbitalStore((s) => s.setMode);
  const selectBody = useOrbitalStore((s) => s.selectBody);
  const toggleCinematicMode = useOrbitalStore((s) => s.toggleCinematicMode);
  const setDockCollapsed = useOrbitalStore((s) => s.setDockCollapsed);
  const resetNebulaExploration = useOrbitalStore((s) => s.resetNebulaExploration);

  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (introVisible || mode === 'home' || mode === 'creator') return null;

  const locationLabel =
    mode === 'earth'
      ? 'Earth Explorer'
      : mode === 'nebulas'
        ? getNebulaById(activeNebulaId).name
        : mode === 'milky-way'
          ? getMilkyWayRegionById(activeMwId).name
          : mode === 'deep-space'
            ? getDeepSpaceRegionById(activeDsId).name
            : getSolarBodyById(selectedBodyId)?.name ?? 'Solar System';

  const handleReset = () => {
    playSubtleTone(440, 0.07);
    if (mode === 'solar-system') selectBody(null);
    else if (mode === 'earth') triggerCamera({ type: 'reset' });
    else if (mode === 'nebulas') resetNebulaExploration();
    else if (mode === 'milky-way') triggerCamera({ type: 'focus-region', targetId: activeMwId });
    else triggerCamera({ type: 'focus-region', targetId: activeDsId });
  };

  const handleFullscreen = () => {
    playSubtleTone(480, 0.05);
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div
      className={`fixed bottom-[max(0.6rem,env(safe-area-inset-bottom))] sm:bottom-4 left-1/2 z-30 -translate-x-1/2 flex flex-col items-center max-w-[96vw] ${
        mobileDrawer !== 'none' || activePanel !== 'none' ? 'hidden lg:flex' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => setDockCollapsed(!dockCollapsed)}
        aria-label={dockCollapsed ? 'Show controls' : 'Hide controls'}
        className="mb-1 inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium tracking-[0.06em] text-[#EAF2FF]/72 hover:text-[#39CFFF] orbital-panel cursor-pointer whitespace-nowrap transition-colors"
      >
        {dockCollapsed ? (
          <>
            <ChevronUp className="h-3 w-3 text-[#39CFFF]" />
            <span>Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3 w-3 text-[#A855F7]" />
            <span className="max-w-[160px] truncate text-[10px] sm:text-[11px] sm:max-w-none">{locationLabel}</span>
          </>
        )}
      </button>

      {!dockCollapsed && (
        <div className="orbital-panel overflow-hidden">
          <div className="h-[1px] w-full orbital-panel-accent-line opacity-70" />
          <div className="flex items-center gap-0.5 sm:gap-1.5 p-1 sm:p-1.5">
            <button
              type="button"
              onClick={() => {
                playSubtleTone(480, 0.06);
                setMode(mode === 'earth' ? 'solar-system' : 'earth');
              }}
              className="inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-2 sm:px-2.5 min-w-[46px] sm:min-w-0 h-11 sm:h-8 text-xs font-medium text-[#EAF2FF]/90 hover:text-[#38D9C8] hover:bg-[#38D9C8]/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title={mode === 'earth' ? 'Return to Solar System' : 'Open Interactive Earth Globe'}
            >
              {mode === 'earth' ? (
                <>
                  <Orbit className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#FFD166]" />
                  <span className="text-[9px] sm:text-xs leading-none">
                    <span className="sm:hidden">Solar</span>
                    <span className="hidden sm:inline">Solar System</span>
                  </span>
                </>
              ) : (
                <>
                  <Globe2 className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#38D9C8]" />
                  <span className="text-[9px] sm:text-xs leading-none">
                    <span className="sm:hidden">Earth</span>
                    <span className="hidden sm:inline">Earth Globe</span>
                  </span>
                </>
              )}
            </button>

            <div className="h-6 sm:h-5 w-px bg-[#8057FF]/28" />

            <button
              type="button"
              onClick={() => triggerCamera({ type: 'zoom-in' })}
              aria-label="Zoom in"
              title="Zoom in"
              className="inline-flex flex-col sm:flex-row h-11 sm:h-8 min-w-[40px] sm:w-8 items-center justify-center gap-0.5 text-[#EAF2FF]/80 hover:text-[#39CFFF] hover:bg-[#39CFFF]/10 transition-colors cursor-pointer shrink-0"
            >
              <ZoomIn className="h-4 w-4" />
              <span className="sm:hidden text-[9px] leading-none">In</span>
            </button>
            <button
              type="button"
              onClick={() => triggerCamera({ type: 'zoom-out' })}
              aria-label="Zoom out"
              title="Zoom out"
              className="inline-flex flex-col sm:flex-row h-11 sm:h-8 min-w-[40px] sm:w-8 items-center justify-center gap-0.5 text-[#EAF2FF]/80 hover:text-[#39CFFF] hover:bg-[#39CFFF]/10 transition-colors cursor-pointer shrink-0"
            >
              <ZoomOut className="h-4 w-4" />
              <span className="sm:hidden text-[9px] leading-none">Out</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset camera"
              title="Reset camera"
              className="inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-2 sm:px-2.5 min-w-[44px] sm:min-w-0 h-11 sm:h-8 text-xs font-medium text-[#EAF2FF]/80 hover:text-[#C4B5FD] hover:bg-[#8057FF]/14 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="text-[9px] leading-none sm:text-xs sm:hidden md:inline">Reset</span>
            </button>

            <div className="h-6 sm:h-5 w-px bg-[#8057FF]/28" />

            <button
              type="button"
              onClick={() => {
                playSubtleTone(500, 0.06);
                toggleCinematicMode();
              }}
              aria-label={cinematicMode ? 'Pause cinematic orbit' : 'Start cinematic orbit'}
              className={`inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-2 sm:px-2.5 min-w-[44px] sm:min-w-0 h-11 sm:h-8 text-xs font-medium cursor-pointer transition-all whitespace-nowrap shrink-0 ${
                cinematicMode
                  ? 'orbital-btn-active text-[#39CFFF]'
                  : 'text-[#EAF2FF]/80 hover:text-[#EC4899] hover:bg-[#EC4899]/10'
              }`}
            >
              {cinematicMode ? <Pause className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> : <Play className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
              <span className="text-[9px] sm:text-xs leading-none">
                <span className="sm:hidden">Orbit</span>
                <span className="hidden sm:inline">Cinematic</span>
              </span>
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="inline-flex flex-col sm:flex-row h-11 sm:h-8 min-w-[40px] sm:w-8 items-center justify-center gap-0.5 text-[#EAF2FF]/80 hover:text-[#39CFFF] hover:bg-[#39CFFF]/10 transition-colors cursor-pointer shrink-0"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> : <Maximize2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
              <span className="sm:hidden text-[9px] leading-none">Full</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
