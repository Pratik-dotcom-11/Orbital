import { useEffect, useRef } from 'react';
import { getSolarBodyById } from '@/src/data/solarSystemData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';

export function HoverLabel() {
  const hoveredBodyId = useOrbitalStore((s) => s.hoveredBodyId);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const mode = useOrbitalStore((s) => s.mode);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (ref.current) {
        ref.current.style.transform = `translate3d(${e.clientX + 16}px, ${e.clientY + 14}px, 0)`;
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const body = mode === 'solar-system' && !introVisible ? getSolarBodyById(hoveredBodyId) : undefined;

  return (
    <div
      ref={ref}
      className={`pointer-events-none fixed left-0 top-0 z-40 transition-opacity duration-150 ${
        body ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden="true"
    >
      {body && (
        <div
          className="border border-[#EAF3FF]/18 px-2.5 py-1.5"
          style={{ backgroundColor: 'rgba(8, 13, 32, 0.90)' }}
        >
          <div className="text-xs font-medium text-[#EAF3FF]" style={{ fontFamily: 'var(--font-display)' }}>
            {body.name}
          </div>
          <div className="text-[10px] text-[#EAF3FF]/58">{body.classification}</div>
        </div>
      )}
    </div>
  );
}
