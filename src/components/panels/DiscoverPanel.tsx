import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowUpRight } from 'lucide-react';
import { DEEP_SPACE_REGIONS } from '@/src/data/celestialData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { playSubtleTone } from '@/src/systems/AudioSystem';

export function DiscoverPanel() {
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const mode = useOrbitalStore((s) => s.mode);
  const activeRegionId = useOrbitalStore((s) => s.activeRegionId);

  const setActivePanel = useOrbitalStore((s) => s.setActivePanel);
  const setActiveRegion = useOrbitalStore((s) => s.setActiveRegion);

  return (
    <AnimatePresence>
      {activePanel === 'discover' && (
        <motion.aside
          key="discover-panel"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          className="fixed top-20 left-4 sm:left-6 z-30 w-[calc(100vw-2rem)] sm:w-[360px] max-h-[calc(100vh-11rem)] overflow-y-auto orbital-scroll border border-[#EAF3FF]/14 p-5"
          style={{ backgroundColor: 'rgba(8, 13, 32, 0.92)' }}
          aria-label="Deep space destinations"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                className="text-lg font-medium tracking-[0.04em] text-[#EAF3FF]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Deep Space Regions
              </h2>
              <p className="mt-1 text-xs text-[#EAF3FF]/58">
                Transition beyond the planetary system into galaxies, emission nebulae, and open star clusters.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel('none')}
              aria-label="Close discover panel"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#EAF3FF]/60 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 divide-y divide-[#EAF3FF]/10 border-t border-[#EAF3FF]/10">
            {DEEP_SPACE_REGIONS.map((region) => {
              const active = mode === 'deep-space' && activeRegionId === region.id;
              return (
                <button
                  key={region.id}
                  type="button"
                  onClick={() => {
                    playSubtleTone(380, 0.1);
                    setActiveRegion(region.id);
                    setActivePanel('none');
                  }}
                  className={`flex w-full items-start justify-between gap-3 py-4 px-2 text-left transition-colors cursor-pointer ${
                    active ? 'bg-[#55C7FF]/10' : 'hover:bg-[#EAF3FF]/5'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#EAF3FF]/48">
                      {region.category} · {region.distance}
                    </div>
                    <div
                      className={`mt-1 text-sm font-medium ${
                        active ? 'text-[#55C7FF]' : 'text-[#EAF3FF]'
                      }`}
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {region.name}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#EAF3FF]/62 line-clamp-2">
                      {region.description}
                    </p>
                  </div>
                  <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#EAF3FF]/45" />
                </button>
              );
            })}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
