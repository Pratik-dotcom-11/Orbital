import { useEffect } from 'react';
import { OrbitalCanvas } from '@/src/scenes/OrbitalCanvas';
import { AudioSystem, playSubtleTone } from '@/src/systems/AudioSystem';
import { TopNav } from '@/src/components/navigation/TopNav';
import { BottomDock } from '@/src/components/controls/BottomDock';
import { BodyInfoPanel } from '@/src/components/panels/BodyInfoPanel';
import { PlanetsDrawer } from '@/src/components/panels/PlanetsDrawer';
import { DiscoverPanel } from '@/src/components/panels/DiscoverPanel';
import { SettingsPanel } from '@/src/components/panels/SettingsPanel';
import { IntroSequence } from '@/src/components/loading/IntroSequence';
import { HoverLabel } from '@/src/components/interface/HoverLabel';
import { FilmGrainOverlay } from '@/src/components/interface/FilmGrainOverlay';
import { CELESTIAL_BODIES } from '@/src/data/celestialData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';

export default function App() {
  const selectBody = useOrbitalStore((s) => s.selectBody);
  const setActivePanel = useOrbitalStore((s) => s.setActivePanel);
  const setDockCollapsed = useOrbitalStore((s) => s.setDockCollapsed);
  const toggleCinematicMode = useOrbitalStore((s) => s.toggleCinematicMode);

  // Global keyboard navigation: Escape, H (dock), R (reset), Space (cinematic), 1-6 (planets)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable
      ) {
        return;
      }

      const state = useOrbitalStore.getState();

      if (e.key === 'Escape') {
        if (state.introVisible) {
          state.dismissIntro();
        } else if (state.activePanel !== 'none') {
          setActivePanel('none');
        } else if (state.selectedBodyId) {
          selectBody(null);
        }
      } else if (e.key === 'h' || e.key === 'H') {
        if (!state.introVisible) {
          setDockCollapsed(!state.dockCollapsed);
        }
      } else if (e.key === 'r' || e.key === 'R') {
        if (!state.introVisible) {
          playSubtleTone(440, 0.07);
          if (state.mode === 'universe') {
            selectBody(null);
          } else {
            state.triggerCamera({ type: 'focus-region', targetId: state.activeRegionId });
          }
        }
      } else if (e.code === 'Space' && !(target instanceof HTMLButtonElement)) {
        if (!state.introVisible) {
          e.preventDefault();
          playSubtleTone(500, 0.06);
          toggleCinematicMode();
        }
      } else if (/^[1-6]$/.test(e.key) && !state.introVisible) {
        const body = CELESTIAL_BODIES[Number(e.key) - 1];
        if (body) {
          playSubtleTone(600, 0.09);
          selectBody(body.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectBody, setActivePanel, setDockCollapsed, toggleCinematicMode]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#03040A] text-[#EAF3FF]">
      <OrbitalCanvas />
      <FilmGrainOverlay />
      <AudioSystem />

      <TopNav />
      <HoverLabel />
      <PlanetsDrawer />
      <DiscoverPanel />
      <SettingsPanel />
      <BodyInfoPanel />
      <BottomDock />

      <IntroSequence />
    </main>
  );
}
