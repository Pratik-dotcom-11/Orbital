import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, X } from 'lucide-react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { getBodyById, getDeepSpaceRegionById } from '@/src/data/celestialData';
import { playSubtleTone } from '@/src/systems/AudioSystem';

export function BodyInfoPanel() {
  const mode = useOrbitalStore((s) => s.mode);
  const selectedBodyId = useOrbitalStore((s) => s.selectedBodyId);
  const activeRegionId = useOrbitalStore((s) => s.activeRegionId);
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const introVisible = useOrbitalStore((s) => s.introVisible);

  const selectBody = useOrbitalStore((s) => s.selectBody);
  const setMode = useOrbitalStore((s) => s.setMode);

  if (introVisible || activePanel !== 'none') return null;

  const body = mode === 'universe' ? getBodyById(selectedBodyId) : undefined;
  const region = mode === 'deep-space' ? getDeepSpaceRegionById(activeRegionId) : undefined;
  const showPanel = Boolean(body || region);

  return (
    <AnimatePresence>
      {showPanel && (
        <motion.aside
          key={body ? body.id : region?.id}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="fixed top-18 right-4 sm:right-6 z-20 w-[calc(100vw-2rem)] sm:w-[340px] max-h-[calc(100vh-11.5rem)] overflow-y-auto orbital-scroll border border-[#EAF3FF]/14 p-5"
          style={{ backgroundColor: 'rgba(8, 13, 32, 0.90)' }}
          aria-label="Selected object details"
        >
          {body && (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] text-[#EAF3FF]/55 tracking-[0.04em]">
                    {body.classification} · {body.designation}
                  </div>
                  <h2
                    className="mt-1 text-2xl font-medium tracking-[0.02em] text-[#EAF3FF]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {body.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSubtleTone(400, 0.06);
                    selectBody(null);
                  }}
                  aria-label="Close details"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-[#EAF3FF]/65 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 text-[13px] leading-relaxed text-[#EAF3FF]/78">
                {body.description}
              </p>

              <div className="mt-4 pt-3 border-t border-[#EAF3FF]/10 text-[11px] text-[#55C7FF]/85">
                {body.referenceNote}
              </div>

              {/* Grounded astronomical data grid */}
              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[#EAF3FF]/10 pt-4">
                {body.facts.map((fact) => (
                  <div key={fact.label}>
                    <div className="text-[11px] text-[#EAF3FF]/48">{fact.label}</div>
                    <div className="mt-0.5 text-sm font-mono tabular-nums text-[#EAF3FF]">
                      {fact.value}
                      {fact.unit && (
                        <span className="ml-1 text-[11px] text-[#EAF3FF]/50">{fact.unit}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 border-t border-[#EAF3FF]/10 pt-4 space-y-2">
                {body.highlights.map((h, i) => (
                  <p key={i} className="text-xs leading-relaxed text-[#EAF3FF]/66">
                    {h}
                  </p>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  playSubtleTone(440, 0.08);
                  selectBody(null);
                }}
                className="mt-5 flex w-full items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium tracking-[0.06em] text-[#EAF3FF] border border-[#EAF3FF]/20 hover:border-[#55C7FF]/60 hover:text-[#55C7FF] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Return to Universe
              </button>
            </>
          )}

          {!body && region && (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] text-[#EAF3FF]/55 tracking-[0.04em]">
                    {region.category} · {region.catalog}
                  </div>
                  <h2
                    className="mt-1 text-2xl font-medium tracking-[0.02em] text-[#EAF3FF]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {region.name}
                  </h2>
                </div>
              </div>

              <p className="mt-3 text-[13px] leading-relaxed text-[#EAF3FF]/78">
                {region.description}
              </p>

              <div className="mt-4 pt-3 border-t border-[#EAF3FF]/10 text-[11px] text-[#55C7FF]/85">
                {region.referenceNote}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-[#EAF3FF]/10 pt-4">
                <div>
                  <div className="text-[11px] text-[#EAF3FF]/48">Estimated Distance</div>
                  <div className="mt-0.5 text-sm font-mono tabular-nums text-[#EAF3FF]">
                    {region.distance}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#EAF3FF]/48">Physical Span</div>
                  <div className="mt-0.5 text-sm font-mono tabular-nums text-[#EAF3FF]">
                    {region.scale}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#EAF3FF]/48">Coordinates</div>
                  <div className="mt-0.5 text-xs font-mono tabular-nums text-[#EAF3FF]/82">
                    {region.coordinates}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#EAF3FF]/48">Composition</div>
                  <div className="mt-0.5 text-xs text-[#EAF3FF]/74">{region.composition}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSubtleTone(440, 0.08);
                  setMode('universe');
                }}
                className="mt-5 flex w-full items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium tracking-[0.06em] text-[#EAF3FF] border border-[#EAF3FF]/20 hover:border-[#55C7FF]/60 hover:text-[#55C7FF] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Return to Universe
              </button>
            </>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
