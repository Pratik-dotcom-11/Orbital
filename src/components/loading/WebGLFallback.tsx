import { RotateCcw, Compass } from 'lucide-react';
import { CELESTIAL_BODIES } from '@/src/data/celestialData';

interface WebGLFallbackProps {
  reason: 'unavailable' | 'lost';
  onRetry: () => void;
}

export function WebGLFallback({ reason, onRetry }: WebGLFallbackProps) {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center px-6 py-12 text-center"
      style={{
        background:
          'radial-gradient(circle at 50% 38%, rgba(23,59,117,0.32) 0%, rgba(8,13,32,0.92) 48%, #03040A 100%)',
      }}
    >
      <Compass className="h-9 w-9 text-[#55C7FF]/80 mb-5" strokeWidth={1.35} />
      <h2
        className="text-2xl sm:text-3xl font-light tracking-[0.12em] text-[#EAF3FF]"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        ORBITAL
      </h2>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#EAF3FF]/70">
        {reason === 'lost'
          ? 'The 3D graphics context was interrupted. You can restore the interactive universe or browse the planetary reference archive below.'
          : 'WebGL 3D rendering is currently unavailable on this browser or device. Enable hardware acceleration or retry to launch the interactive universe.'}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium tracking-[0.08em] text-[#03040A] bg-[#55C7FF] hover:bg-[#7ED5FF] transition-colors cursor-pointer"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Retry 3D View
      </button>

      <div className="mt-10 grid w-full max-w-3xl grid-cols-1 gap-px bg-[#EAF3FF]/10 sm:grid-cols-3 text-left border border-[#EAF3FF]/10">
        {CELESTIAL_BODIES.slice(0, 3).map((b) => (
          <div key={b.id} className="p-4 bg-[#080D20]">
            <div className="text-[11px] text-[#EAF3FF]/45">{b.classification}</div>
            <div
              className="mt-1 text-base font-medium text-[#EAF3FF]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {b.name}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#EAF3FF]/60 line-clamp-3">
              {b.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
