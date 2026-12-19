/**
 * Mutable 60fps scroll & camera-motion state for Nebula Exploration.
 * Kept outside React/Zustand render cycles (mirroring simClock.ts) so scrolling
 * smoothly drives the 3D ray-marched shader, CameraController, and marker opacity
 * with ZERO React re-renders per frame.
 *
 * UI panels subscribe to the throttled `nebulaScrollProgress` snapshot in
 * useOrbitalStore only when stage changes or scroll settles.
 */

let liveProgress = 0;
let lastMotionTimeMs = 0;
const listeners = new Set<(progress: number) => void>();

export function getLiveNebulaScrollProgress(): number {
  return liveProgress;
}

export function setLiveNebulaScrollProgress(progress: number, markMotion = true): void {
  const clamped = Math.max(0, Math.min(1, progress));
  if (Math.abs(clamped - liveProgress) > 0.00001) {
    liveProgress = clamped;
    if (markMotion) {
      lastMotionTimeMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    }
    listeners.forEach((cb) => cb(clamped));
  }
}

export function markNebulaCameraMotion(): void {
  lastMotionTimeMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/** True while user is actively scrolling, dragging, or scrubbing (decays 180ms after stop). */
export function isNebulaInMotion(): boolean {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return now - lastMotionTimeMs < 180;
}

export function subscribeLiveNebulaScroll(cb: (progress: number) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
