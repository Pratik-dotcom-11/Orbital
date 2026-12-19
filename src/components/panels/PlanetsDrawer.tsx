import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowUpRight } from 'lucide-react';
import { CELESTIAL_BODIES } from '@/src/data/celestialData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { playSubtleTone } from '@/src/systems/AudioSystem';

export function PlanetsDrawer() {
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const selectedBodyId = useOrbitalStore((s) => s.selectedBodyId);
  const setActivePanel = useOrbitalStore((s) => s.setActivePanel);
  const selectBody = useOrbitalStore((s) => s.selectBody);

  return (
    <AnimatePresence>
      {activePanel === 'planets' && (
        <motion.aside
          key="planets-drawer"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          className="fixed top-20 left-4 sm:left-6 z-30 w-[calc(100vw-2rem)] sm:w-[340px] max-h-[calc(100vh-11rem)] overflow-y-auto orbital-scroll border border-[#EAF3FF]/14 p-5"
          style={{ backgroundColor: 'rgba(8, 13, 32, 0.92)' }}
          aria-label="Celestial bodies"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                className="text-lg font-medium tracking-[0.04em] text-[#EAF3FF]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Celestial Bodies
              </h2>
              <p className="mt-1 text-xs text-[#EAF3FF]/58">
                Select a world to fly into orbit and inspect grounded astronomical data.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel('none')}
              aria-label="Close planets panel"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#EAF3FF]/60 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 divide-y divide-[#EAF3FF]/10 border-t border-[#EAF3FF]/10">
            {CELESTIAL_BODIES.map((body) => {
              const active = selectedBodyId === body.id;
              return (
                <button
                  key={body.id}
                  type="button"
                  onClick={() => {
                    playSubtleTone(600, 0.09);
                    selectBody(body.id);
                  }}
                  className={`flex w-full items-center justify-between gap-3 py-3.5 px-2 text-left transition-colors cursor-pointer ${
                    active ? 'bg-[#55C7FF]/10' : 'hover:bg-[#EAF3FF]/5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: body.accentColor }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium truncate ${
                          active ? 'text-[#55C7FF]' : 'text-[#EAF3FF]'
                        }`}
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {body.name}
                      </div>
                      <div className="text-[11px] text-[#EAF3FF]/52 truncate">
                        {body.classification} · {body.facts[0]?.value} {body.facts[0]?.unit}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#EAF3FF]/45" />
                </button>
              );
            })}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
