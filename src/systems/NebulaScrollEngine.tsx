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

  // Mobile touch-scroll tracking (single-finger vertical swipe + flick inertia)
  const touchActiveRef = useRef(false);
  const touchMovedRef = useRef(false);
  const touchStartYRef = useRef(0);
  const touchLastYRef = useRef(0);
  const touchLastTimeRef = useRef(0);
  const touchVelocityRef = useRef(0);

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

    const syncFromLiveIfIdle = () => {
      if (rafRef.current === null) {
        const live = getLiveNebulaScrollProgress();
        currentProgressRef.current = live;
        targetProgressRef.current = live;
        const store = useOrbitalStore.getState();
        lastStageIdRef.current = getNebulaStageAtProgress(
          getNebulaById(store.activeNebulaId),
          live,
        ).id;
      }
    };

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
          // Slightly crisper damping while actively dragging on touch for direct 1:1 feel
          const lambda = reducedMotion ? 18 : touchActiveRef.current ? 12.5 : 8.0;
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
      return Boolean(target.closest('.orbital-scroll, [data-nebula-ui="true"], header'));
    };

    const isGuidedScrollEnabled = () => {
      const store = useOrbitalStore.getState();
      return (
        store.mode === 'nebulas' &&
        store.nebulaExploreMode === 'guided' &&
        !store.nebulaGuidedPaused &&
        !store.introVisible &&
        store.activePanel === 'none' &&
        store.mobileDrawer === 'none'
      );
    };

    const onWheel = (e: WheelEvent) => {
      if (!isGuidedScrollEnabled()) return;
      if (isInsideScrollablePanel(e.target)) return;

      e.preventDefault();
      e.stopPropagation();

      syncFromLiveIfIdle();

      const normDelta =
        e.deltaMode === 1 ? e.deltaY * 28 : e.deltaMode === 2 ? e.deltaY * 420 : e.deltaY;
      const step = Math.max(-0.14, Math.min(0.14, normDelta * 0.00058));
      targetProgressRef.current = Math.max(0, Math.min(1, targetProgressRef.current + step));
      ensureLoop();
    };

    const onTouchStart = (e: TouchEvent) => {
      if (!isGuidedScrollEnabled()) {
        touchActiveRef.current = false;
        return;
      }
      if (e.touches.length !== 1 || isInsideScrollablePanel(e.target)) {
        touchActiveRef.current = false;
        return;
      }
      const touch = e.touches[0];
      touchActiveRef.current = true;
      touchMovedRef.current = false;
      touchStartYRef.current = touch.clientY;
      touchLastYRef.current = touch.clientY;
      touchLastTimeRef.current = performance.now();
      touchVelocityRef.current = 0;
      syncFromLiveIfIdle();
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!touchActiveRef.current) return;
      if (!isGuidedScrollEnabled() || e.touches.length !== 1) {
        touchActiveRef.current = false;
        return;
      }

      const touch = e.touches[0];
      const now = performance.now();
      const totalMove = Math.abs(touch.clientY - touchStartYRef.current);
      if (!touchMovedRef.current && totalMove < 4) {
        return;
      }
      touchMovedRef.current = true;

      // Prevent browser pull-to-refresh / rubber-band scrolling while scrubbing nebula stages
      e.preventDefault();

      const dy = touchLastYRef.current - touch.clientY; // swipe UP -> positive progress
      const dtSec = Math.max(0.004, (now - touchLastTimeRef.current) / 1000);
      touchLastYRef.current = touch.clientY;
      touchLastTimeRef.current = now;

      // ~2.0 viewport heights of relaxed thumb swiping traverses Stages 1 → 6
      const scaleDist = Math.max(420, window.innerHeight * 2.0);
      const step = dy / scaleDist;
      const instVel = step / dtSec;
      touchVelocityRef.current = touchVelocityRef.current * 0.55 + instVel * 0.45;

      targetProgressRef.current = Math.max(0, Math.min(1, targetProgressRef.current + step));
      ensureLoop();
    };

    const onTouchEnd = () => {
      if (!touchActiveRef.current) return;
      const moved = touchMovedRef.current;
      const elapsedSinceMove = performance.now() - touchLastTimeRef.current;
      const vel = touchVelocityRef.current;
      touchActiveRef.current = false;
      touchMovedRef.current = false;
      touchVelocityRef.current = 0;

      // Soft inertial coast after a quick vertical flick on mobile
      if (moved && !reducedMotion && elapsedSinceMove < 120 && Math.abs(vel) > 0.08) {
        const momentum = Math.max(-0.22, Math.min(0.22, vel * 0.22));
        targetProgressRef.current = Math.max(0, Math.min(1, targetProgressRef.current + momentum));
        ensureLoop();
      }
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
      if (!isGuidedScrollEnabled()) return;

      let delta = 0;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') delta = e.key === 'PageDown' ? 0.14 : 0.06;
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') delta = e.key === 'PageUp' ? -0.14 : -0.06;
      else return;

      e.preventDefault();
      syncFromLiveIfIdle();
      targetProgressRef.current = Math.max(0, Math.min(1, targetProgressRef.current + delta));
      ensureLoop();
    };

    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true, capture: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true, capture: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('touchstart', onTouchStart, { capture: true });
      window.removeEventListener('touchmove', onTouchMove, { capture: true });
      window.removeEventListener('touchend', onTouchEnd, { capture: true });
      window.removeEventListener('touchcancel', onTouchEnd, { capture: true });
      window.removeEventListener('keydown', onKeyDown);
      touchActiveRef.current = false;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [mode, exploreMode, guidedPaused, introVisible, activePanel]);

  return null;
}
