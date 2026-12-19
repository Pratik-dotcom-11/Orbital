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
  const introVisible = useOrbitalStore((s) => s.introVisible);

  const triggerCamera = useOrbitalStore((s) => s.triggerCamera);
  const setMode = useOrbitalStore((s) => s.setMode);
  const selectBody = useOrbitalStore((s) => s.selectBody);
  const toggleCinematicMode = useOrbitalStore((s) => s.toggleCinematicMode);
  const setDockCollapsed = useOrbitalStore((s) => s.setDockCollapsed);

  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (introVisible) return null;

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
    else if (mode === 'nebulas') triggerCamera({ type: 'focus-region', targetId: activeNebulaId });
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
    <div className="fixed bottom-4 left-1/2 z-30 -translate-x-1/2 flex flex-col items-center max-w-[94vw]">
      <button
        type="button"
        onClick={() => setDockCollapsed(!dockCollapsed)}
        aria-label={dockCollapsed ? 'Show controls' : 'Hide controls'}
        className="mb-1 inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium tracking-[0.06em] text-[#EAF3FF]/65 hover:text-[#EAF3FF] border border-[#EAF3FF]/12 cursor-pointer whitespace-nowrap"
        style={{ backgroundColor: 'rgba(8, 13, 32, 0.78)' }}
      >
        {dockCollapsed ? (
          <>
            <ChevronUp className="h-3 w-3" />
            <span>Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3 w-3" />
            <span className="hidden sm:inline">{locationLabel}</span>
          </>
        )}
      </button>

      {!dockCollapsed && (
        <div
          className="flex items-center gap-1 sm:gap-1.5 p-1.5 border border-[#EAF3FF]/14"
          style={{ backgroundColor: 'rgba(8, 13, 32, 0.88)' }}
        >
          <button
            type="button"
            onClick={() => {
              playSubtleTone(480, 0.06);
              setMode(mode === 'earth' ? 'solar-system' : 'earth');
            }}
            className="inline-flex items-center gap-1.5 px-2.5 h-8 text-xs font-medium text-[#EAF3FF]/88 hover:text-[#55C7FF] hover:bg-[#EAF3FF]/6 cursor-pointer whitespace-nowrap shrink-0"
            title={mode === 'earth' ? 'Return to Solar System' : 'Open Interactive Earth Globe'}
          >
            {mode === 'earth' ? (
              <>
                <Orbit className="h-3.5 w-3.5 text-[#55C7FF]" />
                <span className="hidden sm:inline">Solar System</span>
              </>
            ) : (
              <>
                <Globe2 className="h-3.5 w-3.5 text-[#55C7FF]" />
                <span className="hidden sm:inline">Earth Globe</span>
              </>
            )}
          </button>

          <div className="h-5 w-px bg-[#EAF3FF]/12" />

          <button
            type="button"
            onClick={() => triggerCamera({ type: 'zoom-in' })}
            aria-label="Zoom in"
            title="Zoom in"
            className="inline-flex h-8 w-8 items-center justify-center text-[#EAF3FF]/78 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 cursor-pointer shrink-0"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => triggerCamera({ type: 'zoom-out' })}
            aria-label="Zoom out"
            title="Zoom out"
            className="inline-flex h-8 w-8 items-center justify-center text-[#EAF3FF]/78 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 cursor-pointer shrink-0"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset camera"
            title="Reset camera"
            className="inline-flex items-center gap-1.5 px-2.5 h-8 text-xs font-medium text-[#EAF3FF]/78 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Reset</span>
          </button>

          <div className="h-5 w-px bg-[#EAF3FF]/12" />

          <button
            type="button"
            onClick={() => {
              playSubtleTone(500, 0.06);
              toggleCinematicMode();
            }}
            aria-label={cinematicMode ? 'Pause cinematic orbit' : 'Start cinematic orbit'}
            className={`inline-flex items-center gap-1.5 px-2.5 h-8 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
              cinematicMode ? 'bg-[#55C7FF]/18 text-[#55C7FF]' : 'text-[#EAF3FF]/78 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8'
            }`}
          >
            {cinematicMode ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Cinematic</span>
          </button>

          <button
            type="button"
            onClick={handleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="inline-flex h-8 w-8 items-center justify-center text-[#EAF3FF]/78 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 cursor-pointer shrink-0"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      )}
    </div>
  );
}
