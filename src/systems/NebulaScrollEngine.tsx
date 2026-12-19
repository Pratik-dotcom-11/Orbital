import { useEffect, useRef } from 'react';
import { getNebulaById, getNebulaStageAtProgress } from '@/src/data/nebulaData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import {
  getLiveNebulaScrollProgress,
  setLiveNebulaScrollProgress,
} from '@/src/utils/nebulaScrollState';
import { playSpatialFeatureChime } from './AudioSystem';

/**
 * Zero-lag scroll-to-reveal engine for Guided Nebula Exploration.
 *
 * Updates the mutable 60fps `nebulaScrollState` singleton every frame (zero React
 * re-renders!) and commits to Zustand ONLY when the stage changes or scrolling settles.
 */
export function NebulaScrollEngine() {
  const mode = useOrbitalStore((s) => s.mode);
  const activeNebulaId = useOrbitalStore((s) => s.activeNebulaId);
  const exploreMode = useOrbitalStore((s) => s.nebulaExploreMode);
  const guidedPaused = useOrbitalStore((s) => s.nebulaGuidedPaused);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const activePanel = useOrbitalStore((s) => s.activePanel);

  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const lastStageIdRef = useRef(1);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);

  // Sync local refs when switching nebula or mode
  useEffect(() => {
    const sync = getLiveNebulaScrollProgress();
    targetProgressRef.current = sync;
    currentProgressRef.current = sync;
    lastStageIdRef.current = getNebulaStageAtProgress(getNebulaById(activeNebulaId), sync).id;
  }, [activeNebulaId, exploreMode]);

  useEffect(() => {
    if (mode !== 'nebulas' || exploreMode !== 'guided' || introVisible || activePanel !== 'none') {
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const ensureLoop = () => {
      if (rafRef.current !== null) return;
      lastTimeRef.current = performance.now();

      const tick = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000));
        lastTimeRef.current = now;

        const diff = targetProgressRef.current - currentProgressRef.current;
        const settled = Math.abs(diff) < 0.0005;

        if (settled) {
          currentProgressRef.current = targetProgressRef.current;
          rafRef.current = null;
        } else {
          const lambda = reducedMotion ? 18 : 8.5;
          currentProgressRef.current += diff * (1 - Math.exp(-lambda * dt));
          rafRef.current = requestAnimationFrame(tick);
        }

        const clamped = Math.max(0, Math.min(1, currentProgressRef.current));
        // 60fps direct mutable update — ZERO React re-renders!
        setLiveNebulaScrollProgress(clamped, true);

        const store = useOrbitalStore.getState();
        const spec = getNebulaById(store.activeNebulaId);
        const stage = getNebulaStageAtProgress(spec, clamped);
        const stageChanged = stage.id !== lastStageIdRef.current;

        if (stageChanged || settled) {
          // Commit to Zustand ONLY on stage transition or scroll settle
          store.setNebulaScrollProgress(clamped);
          if (stageChanged) {
            lastStageIdRef.current = stage.id;
            if (stage.focusFeatureId && stage.id >= 2 && stage.id <= 5) {
              store.selectNebulaFeature(stage.focusFeatureId);
              const feat = spec.features.find((f) => f.id === stage.focusFeatureId);
              if (feat) {
                playSpatialFeatureChime(feat.kind, feat.position[0]);
              }
            } else if (stage.id === 1) {
              store.selectNebulaFeature(null);
            }
          }
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    };

    const isInsideScrollablePanel = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(target.closest('.orbital-scroll, [data-nebula-ui="true"]'));
    };

    const onWheel = (e: WheelEvent) => {
      const store = useOrbitalStore.getState();
      if (
        store.mode !== 'nebulas' ||
        store.nebulaExploreMode !== 'guided' ||
        store.nebulaGuidedPaused ||
        store.introVisible ||
        store.activePanel !== 'none'
      ) {
        return;
      }
      if (isInsideScrollablePanel(e.target)) return;

      e.preventDefault();
      e.stopPropagation();

      if (rafRef.current === null) {
        const live = getLiveNebulaScrollProgress();
        currentProgressRef.current = live;
        targetProgressRef.current = live;
      }

      const normDelta =
        e.deltaMode === 1 ? e.deltaY * 28 : e.deltaMode === 2 ? e.deltaY * 420 : e.deltaY;
      const step = Math.max(-0.14, Math.min(0.14, normDelta * 0.00058));
      targetProgressRef.current = Math.max(0, Math.min(1, targetProgressRef.current + step));
      ensureLoop();
    };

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
      const store = useOrbitalStore.getState();
      if (
        store.mode !== 'nebulas' ||
        store.nebulaExploreMode !== 'guided' ||
        store.nebulaGuidedPaused
      ) {
        return;
      }

      let delta = 0;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') delta = e.key === 'PageDown' ? 0.14 : 0.06;
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') delta = e.key === 'PageUp' ? -0.14 : -0.06;
      else return;

      e.preventDefault();
      if (rafRef.current === null) {
        const live = getLiveNebulaScrollProgress();
        currentProgressRef.current = live;
        targetProgressRef.current = live;
      }
      targetProgressRef.current = Math.max(0, Math.min(1, targetProgressRef.current + delta));
      ensureLoop();
    };

    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('keydown', onKeyDown);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [mode, exploreMode, guidedPaused, introVisible, activePanel]);

  return null;
}
