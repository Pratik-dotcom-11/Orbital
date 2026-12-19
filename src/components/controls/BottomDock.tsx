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
  Orbit,
  Sparkles,
} from 'lucide-react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { getBodyById, getDeepSpaceRegionById } from '@/src/data/celestialData';
import { playSubtleTone } from '@/src/systems/AudioSystem';

export function BottomDock() {
  const mode = useOrbitalStore((s) => s.mode);
  const selectedBodyId = useOrbitalStore((s) => s.selectedBodyId);
  const activeRegionId = useOrbitalStore((s) => s.activeRegionId);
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
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (introVisible) return null;

  const selectedBody = getBodyById(selectedBodyId);
  const currentRegion = getDeepSpaceRegionById(activeRegionId);
  const locationLabel =
    mode === 'deep-space'
      ? currentRegion.name
      : selectedBody
        ? selectedBody.name
        : 'Planetary System';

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
      {/* Collapse / Expand toggle tab */}
      <button
        type="button"
        onClick={() => setDockCollapsed(!dockCollapsed)}
        aria-label={dockCollapsed ? 'Show controls' : 'Hide controls'}
        className="mb-1 inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium tracking-[0.06em] text-[#EAF3FF]/65 hover:text-[#EAF3FF] border border-[#EAF3FF]/12 transition-colors cursor-pointer whitespace-nowrap"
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
          style={{ backgroundColor: 'rgba(8, 13, 32, 0.86)' }}
        >
          {/* Mode Switcher */}
          <button
            type="button"
            onClick={() => {
              playSubtleTone(460, 0.06);
              setMode(mode === 'universe' ? 'deep-space' : 'universe');
            }}
            className="inline-flex items-center gap-1.5 px-3 h-9 sm:h-8 text-xs font-medium text-[#EAF3FF]/88 hover:text-[#55C7FF] hover:bg-[#EAF3FF]/6 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title={mode === 'universe' ? 'Switch to Deep Space' : 'Switch to Planetary System'}
          >
            {mode === 'universe' ? (
              <>
                <Sparkles className="h-3.5 w-3.5 text-[#55C7FF]" />
                <span className="hidden sm:inline">Deep Space</span>
              </>
            ) : (
              <>
                <Orbit className="h-3.5 w-3.5 text-[#55C7FF]" />
                <span className="hidden sm:inline">System</span>
              </>
            )}
          </button>

          <div className="h-5 w-px bg-[#EAF3FF]/12" />

          {/* Zoom Controls */}
          <button
            type="button"
            onClick={() => {
              playSubtleTone(540, 0.04);
              triggerCamera({ type: 'zoom-in' });
            }}
            aria-label="Zoom in"
            title="Zoom in"
            className="inline-flex h-8 w-8 items-center justify-center text-[#EAF3FF]/78 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 transition-colors cursor-pointer shrink-0"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              playSubtleTone(420, 0.04);
              triggerCamera({ type: 'zoom-out' });
            }}
            aria-label="Zoom out"
            title="Zoom out"
            className="inline-flex h-8 w-8 items-center justify-center text-[#EAF3FF]/78 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 transition-colors cursor-pointer shrink-0"
          >
            <ZoomOut className="h-4 w-4" />
          </button>

          {/* Reset Camera */}
          <button
            type="button"
            onClick={() => {
              playSubtleTone(440, 0.07);
              if (mode === 'universe') {
                selectBody(null);
              } else {
                triggerCamera({ type: 'focus-region', targetId: activeRegionId });
              }
            }}
            aria-label="Reset camera"
            title="Reset camera"
            className="inline-flex items-center gap-1.5 px-2.5 h-8 text-xs font-medium text-[#EAF3FF]/78 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Reset</span>
          </button>

          <div className="h-5 w-px bg-[#EAF3FF]/12" />

          {/* Cinematic Orbit Toggle */}
          <button
            type="button"
            onClick={() => {
              playSubtleTone(500, 0.06);
              toggleCinematicMode();
            }}
            aria-label={cinematicMode ? 'Pause cinematic drift' : 'Start cinematic drift'}
            title="Cinematic camera drift"
            className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              cinematicMode
                ? 'bg-[#55C7FF]/18 text-[#55C7FF]'
                : 'text-[#EAF3FF]/78 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8'
            }`}
          >
            {cinematicMode ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Cinematic</span>
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={handleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="inline-flex h-8 w-8 items-center justify-center text-[#EAF3FF]/78 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 transition-colors cursor-pointer shrink-0"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
