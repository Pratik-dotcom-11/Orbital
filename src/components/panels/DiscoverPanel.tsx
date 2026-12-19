import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, ArrowUpRight } from 'lucide-react';
import { SOLAR_SYSTEM_BODIES } from '@/src/data/solarSystemData';
import { NEBULA_CATALOG } from '@/src/data/nebulaData';
import { DEEP_SPACE_REGIONS, MILKY_WAY_REGIONS } from '@/src/data/galaxyData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { playSubtleTone } from '@/src/systems/AudioSystem';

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

  return (
    <AnimatePresence>
      {activePanel === 'discoveries' && (
        <motion.aside
          key="discover-panel"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="fixed top-[68px] left-4 sm:left-6 z-30 w-[calc(100vw-2rem)] sm:w-[376px] max-h-[calc(100vh-9rem)] flex flex-col border border-[#EAF3FF]/14 p-4 sm:p-5"
          style={{ backgroundColor: 'rgba(8, 13, 32, 0.94)' }}
          aria-label="Astronomical catalog"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-medium tracking-[0.04em] text-[#EAF3FF]" style={{ fontFamily: 'var(--font-display)' }}>
                Astronomical Catalog
              </h2>
              <p className="mt-0.5 text-xs text-[#EAF3FF]/56">
                Jump directly to any world, moon, nebula, or deep-space destination.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel('none')}
              aria-label="Close catalog"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#EAF3FF]/60 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2 border border-[#EAF3FF]/14 bg-[#03040A]/75 px-2.5 h-9">
            <Search className="h-3.5 w-3.5 text-[#EAF3FF]/45 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search planets, moons, nebulae..."
              className="w-full bg-transparent text-xs text-[#EAF3FF] placeholder:text-[#EAF3FF]/40 focus:outline-none"
            />
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1">
            {([
              ['all', 'All'],
              ['planet', 'Planets'],
              ['dwarf', 'Dwarfs'],
              ['moon', 'Moons'],
              ['nebula', 'Nebulas'],
              ['deep-space', 'Deep Space'],
            ] as Array<[FilterCat, string]>).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`px-2 py-1 text-[10px] uppercase tracking-[0.06em] border cursor-pointer ${
                  filter === id
                    ? 'border-[#55C7FF]/60 bg-[#55C7FF]/15 text-[#55C7FF]'
                    : 'border-[#EAF3FF]/12 text-[#EAF3FF]/60 hover:text-[#EAF3FF]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-3 overflow-y-auto orbital-scroll divide-y divide-[#EAF3FF]/8 border-t border-[#EAF3FF]/10">
            {filtered.map((it) => (
              <button
                key={it.key}
                type="button"
                onClick={it.action}
                className="flex w-full items-center justify-between gap-3 py-3 px-2 text-left hover:bg-[#EAF3FF]/5 cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: it.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#EAF3FF] truncate" style={{ fontFamily: 'var(--font-display)' }}>
                      {it.name}
                    </div>
                    <div className="text-[11px] text-[#EAF3FF]/52 truncate">{it.subtitle}</div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#EAF3FF]/40" />
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="py-8 text-center text-xs text-[#EAF3FF]/48">
                No objects match “{query}”.
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
