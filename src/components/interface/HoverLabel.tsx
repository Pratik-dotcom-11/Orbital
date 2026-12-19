import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { getBodyById } from '@/src/data/celestialData';

export function HoverLabel() {
  const hoveredBodyId = useOrbitalStore((s) => s.hoveredBodyId);
  const selectedBodyId = useOrbitalStore((s) => s.selectedBodyId);
  const mode = useOrbitalStore((s) => s.mode);
  const introVisible = useOrbitalStore((s) => s.introVisible);

  if (introVisible || mode !== 'universe' || !hoveredBodyId || hoveredBodyId === selectedBodyId) {
    return null;
  }

  const body = getBodyById(hoveredBodyId);
  if (!body) return null;

  return (
    <div
      className="pointer-events-none fixed top-20 left-1/2 z-20 -translate-x-1/2 px-4 py-1.5 border border-[#EAF3FF]/16 text-center"
      style={{ backgroundColor: 'rgba(8, 13, 32, 0.84)' }}
    >
      <div
        className="text-sm font-medium tracking-[0.06em] text-[#EAF3FF]"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {body.name}
      </div>
      <div className="text-[11px] text-[#EAF3FF]/55">
        {body.classification} · Click to inspect
      </div>
    </div>
  );
}
