/**
 * Zero-re-render mutable state shared between the native Home scroll container,
 * the interactive 3D HomeHeroScene, TopNav scroll-glass transition, and CosmicCursor.
 *
 * Keeps scroll scrubbing, mouse parallax, and cursor tracking at a rock-solid 60fps
 * without triggering React re-renders per frame or per pixel.
 */

type Listener = (progress: number) => void;
type HoverListener = (info: HomeHoverInfo | null) => void;

export interface HomeHoverInfo {
  id: string;
  name: string;
  subtitle: string;
  accentColor: string;
  kind: 'planet' | 'star' | 'nebula' | 'galaxy';
}

let scrollProgress = 0;
let pointerX = 0;
let pointerY = 0;
let cursorLabel: string | null = null;
let cursorInteractive = false;
let hoverInfo: HomeHoverInfo | null = null;

const scrollListeners = new Set<Listener>();
const hoverListeners = new Set<HoverListener>();

export function getHomeScrollProgress(): number {
  return scrollProgress;
}

export function setHomeScrollProgress(next: number): void {
  const clamped = Math.max(0, Math.min(1, next));
  if (Math.abs(clamped - scrollProgress) < 0.0001) return;
  scrollProgress = clamped;
  scrollListeners.forEach((fn) => fn(clamped));
}

export function subscribeHomeScroll(listener: Listener): () => void {
  scrollListeners.add(listener);
  return () => {
    scrollListeners.delete(listener);
  };
}

export function getHomePointer(): { x: number; y: number } {
  return { x: pointerX, y: pointerY };
}

export function setHomePointer(nx: number, ny: number): void {
  pointerX = Math.max(-1, Math.min(1, nx));
  pointerY = Math.max(-1, Math.min(1, ny));
}

export function getHomeHoverInfo(): HomeHoverInfo | null {
  return hoverInfo;
}

export function setHomeHoverInfo(info: HomeHoverInfo | null): void {
  if (hoverInfo?.id === info?.id && hoverInfo?.name === info?.name) return;
  hoverInfo = info;
  cursorLabel = info ? `Explore` : null;
  cursorInteractive = Boolean(info);
  hoverListeners.forEach((fn) => fn(info));
}

export function subscribeHomeHover(listener: HoverListener): () => void {
  hoverListeners.add(listener);
  return () => {
    hoverListeners.delete(listener);
  };
}

export function getCursorState(): { label: string | null; interactive: boolean } {
  return { label: cursorLabel, interactive: cursorInteractive };
}

export function setCursorInteractiveOverride(interactive: boolean, label: string | null = null): void {
  cursorInteractive = interactive;
  cursorLabel = label;
}

/** Scroll smoothly to a normalized stage progress [0..1] inside the native Home scroll container. */
export function scrollHomeToProgress(progress: number): void {
  const el = document.getElementById('orbital-home-scroll');
  if (!el) return;
  const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
  el.scrollTo({
    top: maxScroll * Math.max(0, Math.min(1, progress)),
    behavior: 'smooth',
  });
}

export function resetHomeScrollImmediate(): void {
  scrollProgress = 0;
  scrollListeners.forEach((fn) => fn(0));
  const el = document.getElementById('orbital-home-scroll');
  if (el) el.scrollTop = 0;
}
