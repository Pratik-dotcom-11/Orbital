import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { NEBULA_CATALOG, NEBULA_FILTER_MODES } from '@/src/data/nebulaData';
import { DEEP_SPACE_REGIONS, MILKY_WAY_REGIONS } from '@/src/data/galaxyData';
import { playSubtleTone } from '@/src/systems/AudioSystem';

/**
 * Compact selector strip positioned cleanly on the left for Nebulas,
 * Milky Way, and Deep Space modes so every astronomical object is one tap away.
 */
export function ModeExplorerBar() {
  const mode = useOrbitalStore((s) => s.mode);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const activePanel = useOrbitalStore((s) => s.activePanel);

  const activeNebulaId = useOrbitalStore((s) => s.activeNebulaId);
  const nebulaFilter = useOrbitalStore((s) => s.nebulaFilter);
  const setActiveNebula = useOrbitalStore((s) => s.setActiveNebula);
  const setNebulaFilter = useOrbitalStore((s) => s.setNebulaFilter);

  const activeMwId = useOrbitalStore((s) => s.activeMilkyWayRegionId);
  const setActiveMw = useOrbitalStore((s) => s.setActiveMilkyWayRegion);

  const activeDsId = useOrbitalStore((s) => s.activeDeepSpaceId);
  const setActiveDs = useOrbitalStore((s) => s.setActiveDeepSpace);

  if (introVisible || activePanel !== 'none') return null;
  if (mode !== 'nebulas' && mode !== 'milky-way' && mode !== 'deep-space') return null;

  return (
    <aside
      className="fixed top-[68px] left-4 sm:left-6 z-20 w-[calc(100vw-2rem)] sm:w-[258px] max-h-[calc(100vh-11.5rem)] overflow-y-auto orbital-scroll border border-[#EAF3FF]/14 p-3 space-y-3"
      style={{ backgroundColor: 'rgba(8, 13, 32, 0.88)' }}
    >
      {mode === 'nebulas' && (
        <>
          <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#55C7FF]">
            Nebula Catalog (8 Objects)
          </div>
          <div className="space-y-1">
            {NEBULA_CATALOG.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  playSubtleTone(520, 0.06);
                  setActiveNebula(n.id);
                }}
                className={`w-full text-left px-2.5 py-2 border transition-colors cursor-pointer ${
                  activeNebulaId === n.id
                    ? 'border-[#55C7FF]/60 bg-[#55C7FF]/12 text-[#EAF3FF]'
                    : 'border-transparent hover:bg-[#EAF3FF]/5 text-[#EAF3FF]/72'
                }`}
              >
                <div className="text-xs font-medium">{n.name}</div>
                <div className="text-[10px] text-[#EAF3FF]/48">
                  {n.designation} · {n.distanceLy}
                </div>
              </button>
            ))}
          </div>

          <div className="border-t border-[#EAF3FF]/10 pt-2.5">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#EAF3FF]/50 mb-1.5">
              Spectral Filter
            </div>
            <div className="grid grid-cols-2 gap-1">
              {NEBULA_FILTER_MODES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setNebulaFilter(f.id)}
                  title={f.hint}
                  className={`px-2 py-1 text-[10px] border cursor-pointer ${
                    nebulaFilter === f.id
                      ? 'border-[#55C7FF]/60 bg-[#55C7FF]/16 text-[#EAF3FF]'
                      : 'border-[#EAF3FF]/12 text-[#EAF3FF]/62 hover:text-[#EAF3FF]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {mode === 'milky-way' && (
        <>
          <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#55C7FF]">
            Milky Way Structure
          </div>
          <div className="space-y-1">
            {MILKY_WAY_REGIONS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  playSubtleTone(480, 0.06);
                  setActiveMw(r.id);
                }}
                className={`w-full text-left px-2.5 py-2 border transition-colors cursor-pointer ${
                  activeMwId === r.id
                    ? 'border-[#55C7FF]/60 bg-[#55C7FF]/12 text-[#EAF3FF]'
                    : 'border-transparent hover:bg-[#EAF3FF]/5 text-[#EAF3FF]/72'
                }`}
              >
                <div className="text-xs font-medium">{r.name}</div>
                <div className="text-[10px] text-[#EAF3FF]/48">{r.distanceFromCenterLy}</div>
              </button>
            ))}
          </div>
          <div className="border-t border-[#EAF3FF]/10 pt-2 text-[10px] leading-snug text-[#EAF3FF]/46">
            Scientific 3D reconstruction — our galaxy cannot be photographed directly from outside.
          </div>
        </>
      )}

      {mode === 'deep-space' && (
        <>
          <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#55C7FF]">
            Deep Space Environments
          </div>
          <div className="space-y-1">
            {DEEP_SPACE_REGIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  playSubtleTone(420, 0.07);
                  setActiveDs(d.id);
                }}
                className={`w-full text-left px-2.5 py-2 border transition-colors cursor-pointer ${
                  activeDsId === d.id
                    ? 'border-[#55C7FF]/60 bg-[#55C7FF]/12 text-[#EAF3FF]'
                    : 'border-transparent hover:bg-[#EAF3FF]/5 text-[#EAF3FF]/72'
                }`}
              >
                <div className="text-xs font-medium">{d.name}</div>
                <div className="text-[10px] text-[#EAF3FF]/48">
                  {d.category} · {d.distance}
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </aside>
  );
}
