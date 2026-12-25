/**
 * Zero-re-render mutable state shared between the native Creator scroll container,
 * the interactive 3D CreatorObservatoryScene, and CosmicCursor.
 *
 * Keeps 60fps scroll choreography, parallax perspective, core hover pulses,
 * and constellation edge illumination completely free of React render churn.
 */

type ProgressListener = (progress: number) => void;
type BoolListener = (value: boolean) => void;
type IdListener = (id: string | null) => void;

let scrollProgress = 0;
let pointerX = 0;
let pointerY = 0;
let coreHovered = false;
let hoveredTechId: string | null = null;
let selectedTechId: string | null = null;
let hoveredProjectId: string | null = null;
let introRevealTime = 0;

const scrollListeners = new Set<ProgressListener>();
const coreHoverListeners = new Set<BoolListener>();
const techHoverListeners = new Set<IdListener>();
const techSelectListeners = new Set<IdListener>();
const projectHoverListeners = new Set<IdListener>();
const projectSelectListeners = new Set<IdListener>();

export function subscribeCreatorProjectSelect(fn: IdListener): () => void {
  projectSelectListeners.add(fn);
  return () => {
    projectSelectListeners.delete(fn);
  };
}

export function emitCreatorProjectSelect(id: string | null): void {
  projectSelectListeners.forEach((fn) => fn(id));
}

export function getCreatorScrollProgress(): number {
  return scrollProgress;
}

export function setCreatorScrollProgress(next: number): void {
  const clamped = Math.max(0, Math.min(1, next));
  if (Math.abs(clamped - scrollProgress) < 0.0001) return;
  scrollProgress = clamped;
  scrollListeners.forEach((fn) => fn(clamped));
}

export function subscribeCreatorScroll(fn: ProgressListener): () => void {
  scrollListeners.add(fn);
  return () => {
    scrollListeners.delete(fn);
  };
}

export function getCreatorPointer(): { x: number; y: number } {
  return { x: pointerX, y: pointerY };
}

export function setCreatorPointer(nx: number, ny: number): void {
  pointerX = Math.max(-1, Math.min(1, nx));
  pointerY = Math.max(-1, Math.min(1, ny));
}

export function isCreatorCoreHovered(): boolean {
  return coreHovered;
}

export function setCreatorCoreHovered(next: boolean): void {
  if (coreHovered === next) return;
  coreHovered = next;
  coreHoverListeners.forEach((fn) => fn(next));
}

export function subscribeCreatorCoreHover(fn: BoolListener): () => void {
  coreHoverListeners.add(fn);
  return () => {
    coreHoverListeners.delete(fn);
  };
}

export function getCreatorHoveredTechId(): string | null {
  return hoveredTechId;
}

export function setCreatorHoveredTechId(id: string | null): void {
  if (hoveredTechId === id) return;
  hoveredTechId = id;
  techHoverListeners.forEach((fn) => fn(id));
}

export function subscribeCreatorTechHover(fn: IdListener): () => void {
  techHoverListeners.add(fn);
  return () => {
    techHoverListeners.delete(fn);
  };
}

export function getCreatorSelectedTechId(): string | null {
  return selectedTechId;
}

export function setCreatorSelectedTechId(id: string | null): void {
  if (selectedTechId === id) return;
  selectedTechId = id;
  techSelectListeners.forEach((fn) => fn(id));
}

export function subscribeCreatorTechSelect(fn: IdListener): () => void {
  techSelectListeners.add(fn);
  return () => {
    techSelectListeners.delete(fn);
  };
}

export function getCreatorHoveredProjectId(): string | null {
  return hoveredProjectId;
}

export function setCreatorHoveredProjectId(id: string | null): void {
  if (hoveredProjectId === id) return;
  hoveredProjectId = id;
  projectHoverListeners.forEach((fn) => fn(id));
}

export function subscribeCreatorProjectHover(fn: IdListener): () => void {
  projectHoverListeners.add(fn);
  return () => {
    projectHoverListeners.delete(fn);
  };
}

export function getCreatorIntroStart(): number {
  return introRevealTime;
}

export function markCreatorIntroStart(): void {
  introRevealTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
}

export function scrollCreatorToProgress(progress: number): void {
  const el = document.getElementById('orbital-creator-scroll');
  if (!el) return;
  const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
  el.scrollTo({
    top: maxScroll * Math.max(0, Math.min(1, progress)),
    behavior: 'smooth',
  });
}

export function resetCreatorScrollImmediate(): void {
  scrollProgress = 0;
  scrollListeners.forEach((fn) => fn(0));
  const el = document.getElementById('orbital-creator-scroll');
  if (el) el.scrollTop = 0;
}
