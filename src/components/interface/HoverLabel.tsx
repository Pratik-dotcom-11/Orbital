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
      className={`hidden lg:block pointer-events-none fixed left-0 top-0 z-40 transition-opacity duration-150 ${
        body ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden="true"
    >
      {body && (
        <div
          className="orbital-panel px-2.5 py-1.5"
          style={{
            borderColor: `${body.accentColor}88`,
            boxShadow: `inset 2px 0 0 ${body.accentColor}, 0 8px 24px rgba(2,3,12,0.55)`,
          }}
        >
          <div className="text-xs font-medium text-[#EAF2FF]" style={{ fontFamily: 'var(--font-display)' }}>
            {body.name}
          </div>
          <div className="text-[10px]" style={{ color: body.accentColor }}>
            {body.classification}
          </div>
        </div>
      )}
    </div>
  );
}
