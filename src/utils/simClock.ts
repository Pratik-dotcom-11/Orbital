/**
 * Mutable 60fps simulation clock kept outside React/Zustand render loop
 * so planetary Keplerian motion never triggers React re-renders per frame.
 * UI readouts subscribe to the throttled `simDateMs` snapshot in useOrbitalStore.
 */

let liveSimTimeMs = Date.now();

export function getLiveSimTimeMs(): number {
  return liveSimTimeMs;
}

export function setLiveSimTimeMs(ms: number): void {
  liveSimTimeMs = ms;
}

export function advanceLiveSimTimeMs(deltaMs: number): number {
  liveSimTimeMs += deltaMs;
  return liveSimTimeMs;
}
