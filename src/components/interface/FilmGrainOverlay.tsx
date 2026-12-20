import { useMemo } from 'react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { detectSoftwareGl, isMobileViewport } from '@/src/utils/webgl';

let cachedGrainUrl: string | null = null;

function getCachedGrainDataUrl(): string | null {
  if (cachedGrainUrl) return cachedGrainUrl;
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 28;
  }
  ctx.putImageData(img, 0, 0);
  cachedGrainUrl = canvas.toDataURL('image/png');
  return cachedGrainUrl;
}

/**
 * Lightweight photographic film grain using a cached 128×128 PNG noise tile
 * (replaces expensive live SVG feTurbulence filter compositing over WebGL).
 * Disabled automatically on mobile viewports, non-high presets, and software WebGL.
 */
export function FilmGrainOverlay() {
  const quality = useOrbitalStore((s) => s.quality);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);
  const isMobile = useMemo(() => isMobileViewport(), []);
  const grainUrl = useMemo(() => {
    if (isSoftwareGl || isMobile || quality !== 'high') return null;
    return getCachedGrainDataUrl();
  }, [isSoftwareGl, isMobile, quality]);

  if (introVisible || !grainUrl) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 opacity-[0.42]"
      style={{
        backgroundImage: `url(${grainUrl})`,
        backgroundRepeat: 'repeat',
      }}
    />
  );
}
