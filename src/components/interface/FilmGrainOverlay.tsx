import { useMemo } from 'react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { detectSoftwareGl } from '@/src/utils/webgl';

/**
 * Ultra-subtle photographic film grain rendered as a tiny repeating SVG pattern.
 * Automatically disabled on Low quality or software WebGL for smooth performance.
 */
export function FilmGrainOverlay() {
  const quality = useOrbitalStore((s) => s.quality);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  if (isSoftwareGl || quality !== 'high') return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 opacity-[0.032]"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'repeat',
      }}
    />
  );
}
