import { useEffect } from 'react';
import { OrbitalCanvas } from '@/src/scenes/OrbitalCanvas';
import { AudioSystem, playSubtleTone } from '@/src/systems/AudioSystem';
import { TopNav } from '@/src/components/navigation/TopNav';
import { MobileSectionBar } from '@/src/components/navigation/MobileSectionBar';
import { BottomDock } from '@/src/components/controls/BottomDock';
import { TimeControlBar } from '@/src/components/controls/TimeControlBar';
import { NebulaExplorationBar } from '@/src/components/controls/NebulaExplorationBar';
import { NebulaScrollEngine } from '@/src/systems/NebulaScrollEngine';
import { NebulaAudioEngine } from '@/src/systems/NebulaAudioEngine';
import { EarthControlPanel } from '@/src/components/panels/EarthControlPanel';
import { ModeExplorerBar } from '@/src/components/panels/ModeExplorerBar';
import { BodyInfoPanel } from '@/src/components/panels/BodyInfoPanel';
import { DiscoverPanel } from '@/src/components/panels/DiscoverPanel';
import { SettingsPanel } from '@/src/components/panels/SettingsPanel';
import { OrbitalIntro } from '@/src/components/loading/OrbitalIntro';
import { HoverLabel } from '@/src/components/interface/HoverLabel';
import { CosmicCursor } from '@/src/components/interface/CosmicCursor';
import { HomeLanding } from '@/src/components/home/HomeLanding';
import { CreatorExperience } from '@/src/components/creator/CreatorExperience';
import { FilmGrainOverlay } from '@/src/components/interface/FilmGrainOverlay';
import { MAIN_PLANETS } from '@/src/data/solarSystemData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { resetHomeScrollImmediate } from '@/src/utils/homeScrollState';
import { resetCreatorScrollImmediate } from '@/src/utils/creatorScrollState';

export default function App() {
  const selectBody = useOrbitalStore((s) => s.selectBody);
  const setMode = useOrbitalStore((s) => s.setMode);
  const setActivePanel = useOrbitalStore((s) => s.setActivePanel);
  const setDockCollapsed = useOrbitalStore((s) => s.setDockCollapsed);
  const toggleCinematicMode = useOrbitalStore((s) => s.toggleCinematicMode);
  const toggleSimPaused = useOrbitalStore((s) => s.toggleSimPaused);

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
        if (state.introVisible) state.dismissIntro();
        else if (state.activePanel !== 'none') setActivePanel('none');
        else if (state.mobileDrawer !== 'none') state.setMobileDrawer('none');
        else if (state.mode === 'home' && state.homeSelectedObjectId) state.setHomeSelectedObjectId(null);
        else if (state.mode === 'solar-system' && state.selectedBodyId) selectBody(null);
      } else if (e.key === 'h' || e.key === 'H') {
        if (!state.introVisible && state.mode !== 'home' && state.mode !== 'creator') setDockCollapsed(!state.dockCollapsed);
      } else if (e.key === 'e' || e.key === 'E') {
        if (!state.introVisible) {
          playSubtleTone(540, 0.07);
          setMode(state.mode === 'earth' ? 'solar-system' : 'earth');
        }
      } else if (e.key === 'p' || e.key === 'P') {
        if (!state.introVisible && state.mode !== 'home' && state.mode !== 'creator') toggleSimPaused();
      } else if (e.key === 'r' || e.key === 'R') {
        if (!state.introVisible) {
          playSubtleTone(440, 0.07);
          if (state.mode === 'home') {
            state.setHomeSelectedObjectId(null);
            resetHomeScrollImmediate();
          } else if (state.mode === 'creator') {
            resetCreatorScrollImmediate();
          } else if (state.mode === 'solar-system') selectBody(null);
          else if (state.mode === 'earth') state.triggerCamera({ type: 'reset' });
          else if (state.mode === 'nebulas') state.resetNebulaExploration();
          else if (state.mode === 'milky-way') state.triggerCamera({ type: 'focus-region', targetId: state.activeMilkyWayRegionId });
          else state.triggerCamera({ type: 'focus-region', targetId: state.activeDeepSpaceId });
        }
      } else if (e.code === 'Space' && !(target instanceof HTMLButtonElement) && state.mode !== 'home' && state.mode !== 'creator') {
        if (!state.introVisible) {
          e.preventDefault();
          playSubtleTone(500, 0.06);
          toggleCinematicMode();
        }
      } else if (/^[1-8]$/.test(e.key) && !state.introVisible && state.mode !== 'home' && state.mode !== 'creator') {
        const planet = MAIN_PLANETS[Number(e.key) - 1];
        if (planet) {
          playSubtleTone(600, 0.08);
          selectBody(planet.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectBody, setMode, setActivePanel, setDockCollapsed, toggleCinematicMode, toggleSimPaused]);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#03040A] text-[#EAF3FF]">
      <OrbitalCanvas />
      <FilmGrainOverlay />
      <AudioSystem />

      <HomeLanding />
      <CreatorExperience />
      <TopNav />
      <MobileSectionBar />
      <TimeControlBar />
      <EarthControlPanel />
      <ModeExplorerBar />
      <HoverLabel />
      <DiscoverPanel />
      <SettingsPanel />
      <BodyInfoPanel />
      <NebulaScrollEngine />
      <NebulaAudioEngine />
      <NebulaExplorationBar />
      <BottomDock />
      <CosmicCursor />

      <OrbitalIntro />
    </main>
  );
}
