import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, ArrowUpRight } from 'lucide-react';
import { SOLAR_SYSTEM_BODIES } from '@/src/data/solarSystemData';
import { NEBULA_CATALOG } from '@/src/data/nebulaData';
import { DEEP_SPACE_REGIONS, MILKY_WAY_REGIONS } from '@/src/data/galaxyData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import { MobileSheet } from '@/src/components/navigation/MobileSheet';

type FilterCat = 'all' | 'planet' | 'dwarf' | 'moon' | 'nebula' | 'deep-space';

interface CatalogItem {
  key: string;
  name: string;
  subtitle: string;
  category: FilterCat;
  color: string;
  action: () => void;
}

export function DiscoverPanel() {
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const setActivePanel = useOrbitalStore((s) => s.setActivePanel);
  const selectBody = useOrbitalStore((s) => s.selectBody);
  const setActiveNebula = useOrbitalStore((s) => s.setActiveNebula);
  const setActiveMw = useOrbitalStore((s) => s.setActiveMilkyWayRegion);
  const setActiveDs = useOrbitalStore((s) => s.setActiveDeepSpace);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterCat>('all');

  const items = useMemo<CatalogItem[]>(() => {
    const solar: CatalogItem[] = SOLAR_SYSTEM_BODIES.map((b) => ({
      key: `solar-${b.id}`,
      name: b.name,
      subtitle: `${b.classification} · ${b.orbitalDistanceLabel}`,
      category: b.category === 'star' || b.category === 'comet' ? 'planet' : b.category,
      color: b.accentColor,
      action: () => {
        playSubtleTone(580, 0.08);
        selectBody(b.id);
        setActivePanel('none');
      },
    }));

    const nebs: CatalogItem[] = NEBULA_CATALOG.map((n) => ({
      key: `neb-${n.id}`,
      name: n.name,
      subtitle: `${n.designation} · ${n.constellation} · ${n.distanceLy}`,
      category: 'nebula',
      color: n.accentColor,
      action: () => {
        playSubtleTone(480, 0.08);
        setActiveNebula(n.id);
        setActivePanel('none');
      },
    }));

    const mw: CatalogItem[] = MILKY_WAY_REGIONS.slice(0, 3).map((r) => ({
      key: `mw-${r.id}`,
      name: r.name,
      subtitle: `${r.category} · ${r.distanceFromCenterLy}`,
      category: 'deep-space',
      color: r.accentColor,
      action: () => {
        playSubtleTone(440, 0.08);
        setActiveMw(r.id);
        setActivePanel('none');
      },
    }));

    const ds: CatalogItem[] = DEEP_SPACE_REGIONS.map((d) => ({
      key: `ds-${d.id}`,
      name: d.name,
      subtitle: `${d.category} · ${d.distance}`,
      category: 'deep-space',
      color: d.accentColor,
      action: () => {
        playSubtleTone(400, 0.09);
        setActiveDs(d.id);
        setActivePanel('none');
      },
    }));

    return [...solar, ...nebs, ...mw, ...ds];
  }, [selectBody, setActivePanel, setActiveNebula, setActiveMw, setActiveDs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (filter !== 'all' && it.category !== filter) return false;
      if (!q) return true;
      return it.name.toLowerCase().includes(q) || it.subtitle.toLowerCase().includes(q);
    });
  }, [items, query, filter]);

  const renderSearchAndList = (isMobile: boolean) => (
    <>
      <div
        className={`flex items-center gap-2 border border-[#8057FF]/28 bg-[#03040B]/75 px-2.5 ${
          isMobile ? 'h-10 rounded-md' : 'mt-3 h-9'
        }`}
      >
        <Search className="h-3.5 w-3.5 text-[#39CFFF]/70 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search planets, moons, nebulae..."
          className="w-full bg-transparent text-xs text-[#EAF2FF] placeholder:text-[#EAF2FF]/40 focus:outline-none"
        />
      </div>

      <div
        className={`mt-2.5 flex gap-1 ${
          isMobile ? 'overflow-x-auto orbital-no-scrollbar pb-0.5 flex-nowrap' : 'flex-wrap'
        }`}
      >
        {([
          ['all', 'All', '#39CFFF'],
          ['planet', 'Planets', '#FFD166'],
          ['dwarf', 'Dwarfs', '#38D9C8'],
          ['moon', 'Moons', '#9EC5FF'],
          ['nebula', 'Nebulas', '#EC4899'],
          ['deep-space', 'Deep Space', '#A855F7'],
        ] as Array<[FilterCat, string, string]>).map(([id, label, color]) => {
          const active = filter === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`shrink-0 uppercase tracking-[0.06em] border cursor-pointer transition-all ${
                isMobile ? 'px-3 py-2 min-h-[36px] rounded-md text-[10px]' : 'px-2 py-1 text-[10px]'
              }`}
              style={{
                borderColor: active ? color : 'rgba(234,242,255,0.14)',
                backgroundColor: active ? `${color}22` : 'transparent',
                color: active ? color : 'rgba(234,242,255,0.68)',
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div
        className={`mt-3 divide-y divide-[#8057FF]/12 border-t border-[#8057FF]/20 ${
          isMobile ? '' : 'overflow-y-auto orbital-scroll'
        }`}
      >
        {filtered.map((it) => (
          <button
            key={it.key}
            type="button"
            onClick={it.action}
            className={`flex w-full items-center justify-between gap-3 px-2 text-left hover:bg-[#8057FF]/10 active:bg-[#39CFFF]/10 transition-colors cursor-pointer ${
              isMobile ? 'py-3 min-h-[54px]' : 'py-3'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: it.color,
                  boxShadow: `0 0 8px ${it.color}88`,
                }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="text-sm font-medium text-[#EAF2FF] truncate" style={{ fontFamily: 'var(--font-display)' }}>
                  {it.name}
                </div>
                <div className="text-[11px] text-[#EAF2FF]/54 truncate">{it.subtitle}</div>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0" style={{ color: `${it.color}B0` }} />
          </button>
        ))}
        {filtered.length === 0 && (
          <div className="py-8 text-center text-xs text-[#EAF2FF]/50">
            No objects match “{query}”.
          </div>
        )}
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Discover Panel (100% preserved) */}
      <AnimatePresence>
        {activePanel === 'discoveries' && (
          <motion.aside
            key="discover-panel"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="hidden lg:flex fixed top-[68px] left-6 z-30 w-[376px] max-h-[calc(100vh-9rem)] flex-col orbital-panel overflow-hidden"
            aria-label="Astronomical catalog"
          >
            <div className="h-[1.5px] w-full orbital-panel-accent-line opacity-80 shrink-0" />
            <div className="p-5 flex flex-col min-h-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-medium tracking-[0.04em] text-[#EAF2FF]" style={{ fontFamily: 'var(--font-display)' }}>
                    Astronomical Catalog
                  </h2>
                  <p className="mt-0.5 text-xs text-[#C4B5FD]/68">
                    Jump directly to any world, moon, nebula, or deep-space destination.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePanel('none')}
                  aria-label="Close catalog"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#EAF2FF]/65 hover:text-[#39CFFF] hover:bg-[#39CFFF]/10 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderSearchAndList(false)}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile Discover Bottom Sheet (`lg:hidden`) */}
      <MobileSheet
        open={activePanel === 'discoveries'}
        onClose={() => setActivePanel('none')}
        title="Astronomical Catalog"
        subtitle="Jump Anywhere in ORBITAL"
        accentColor="#39CFFF"
        maxHeightClass="max-h-[78dvh]"
      >
        {renderSearchAndList(true)}
      </MobileSheet>
    </>
  );
}
