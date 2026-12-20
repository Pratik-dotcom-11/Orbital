import { RotateCcw, Info, Globe2 } from 'lucide-react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { NEBULA_CATALOG, NEBULA_FILTER_MODES } from '@/src/data/nebulaData';
import { DEEP_SPACE_REGIONS, MILKY_WAY_REGIONS } from '@/src/data/galaxyData';
import { SOLAR_SYSTEM_BODIES } from '@/src/data/solarSystemData';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import { MobileSheet } from '@/src/components/navigation/MobileSheet';

/**
 * Compact selector strip positioned cleanly on the left for Nebulas,
 * Milky Way, and Deep Space modes on desktop (`lg:block`, 100% unchanged).
 * On mobile/tablet (`lg:hidden`), renders inside a dismissible bottom sheet
 * triggered from MobileSectionBar (also adding quick Worlds access in Solar System).
 */
export function ModeExplorerBar() {
  const mode = useOrbitalStore((s) => s.mode);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const mobileDrawer = useOrbitalStore((s) => s.mobileDrawer);
  const setMobileDrawer = useOrbitalStore((s) => s.setMobileDrawer);

  const selectedBodyId = useOrbitalStore((s) => s.selectedBodyId);
  const selectBody = useOrbitalStore((s) => s.selectBody);
  const setMode = useOrbitalStore((s) => s.setMode);

  const activeNebulaId = useOrbitalStore((s) => s.activeNebulaId);
  const nebulaFilter = useOrbitalStore((s) => s.nebulaFilter);
  const nebulaBrightness = useOrbitalStore((s) => s.nebulaBrightness);
  const nebulaStarDensity = useOrbitalStore((s) => s.nebulaStarDensity);
  const nebulaParticleDensity = useOrbitalStore((s) => s.nebulaParticleDensity);
  const nebulaInfoVisible = useOrbitalStore((s) => s.nebulaInfoVisible);
  const nebulaLoading = useOrbitalStore((s) => s.nebulaLoading);
  const setActiveNebula = useOrbitalStore((s) => s.setActiveNebula);
  const setNebulaFilter = useOrbitalStore((s) => s.setNebulaFilter);
  const setNebulaBrightness = useOrbitalStore((s) => s.setNebulaBrightness);
  const setNebulaStarDensity = useOrbitalStore((s) => s.setNebulaStarDensity);
  const setNebulaParticleDensity = useOrbitalStore((s) => s.setNebulaParticleDensity);
  const setNebulaInfoVisible = useOrbitalStore((s) => s.setNebulaInfoVisible);
  const resetNebulaExploration = useOrbitalStore((s) => s.resetNebulaExploration);

  const activeMwId = useOrbitalStore((s) => s.activeMilkyWayRegionId);
  const setActiveMw = useOrbitalStore((s) => s.setActiveMilkyWayRegion);

  const activeDsId = useOrbitalStore((s) => s.activeDeepSpaceId);
  const setActiveDs = useOrbitalStore((s) => s.setActiveDeepSpace);

  if (introVisible || activePanel !== 'none') return null;
  if (
    mode !== 'solar-system' &&
    mode !== 'nebulas' &&
    mode !== 'milky-way' &&
    mode !== 'deep-space'
  ) {
    return null;
  }

  const activeNebula =
    mode === 'nebulas' ? NEBULA_CATALOG.find((n) => n.id === activeNebulaId) : undefined;

  const renderNebulaContent = (isMobile: boolean) => (
    <>
      {!isMobile && (
        <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#EC4899]">
          Nebula Catalog (8 Objects)
        </div>
      )}
      <div className={isMobile ? 'grid grid-cols-1 gap-1.5' : 'space-y-1'}>
        {NEBULA_CATALOG.map((n) => {
          const active = activeNebulaId === n.id;
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                playSubtleTone(520, 0.06);
                setActiveNebula(n.id);
              }}
              className={`w-full text-left border transition-all duration-200 cursor-pointer flex items-center gap-2.5 ${
                isMobile ? 'px-3 py-2.5 min-h-[48px] rounded-md' : 'px-2.5 py-2'
              }`}
              style={{
                borderColor: active
                  ? `${n.accentColor}99`
                  : isMobile
                    ? 'rgba(234,242,255,0.08)'
                    : 'transparent',
                background: active
                  ? `linear-gradient(90deg, ${n.primaryColor}38 0%, rgba(16,43,85,0.22) 100%)`
                  : isMobile
                    ? 'rgba(8,13,32,0.52)'
                    : 'transparent',
                color: active ? '#EAF2FF' : 'rgba(234,242,255,0.78)',
              }}
            >
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${n.accentColor}, ${n.secondaryColor})`,
                  boxShadow: active ? `0 0 8px ${n.accentColor}` : 'none',
                }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium truncate">{n.name}</div>
                <div className="text-[10px] text-[#EAF2FF]/54 truncate">
                  {n.designation} · {n.distanceLy}
                </div>
              </div>
              {isMobile && active && (
                <span className="text-[9px] font-mono uppercase tracking-[0.08em] text-[#39CFFF] shrink-0">
                  Active
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="border-t border-[#EAF3FF]/10 pt-3 space-y-2">
        <div className="text-[10px] uppercase tracking-[0.08em] text-[#EAF3FF]/50">
          Spectral Filter
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {NEBULA_FILTER_MODES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setNebulaFilter(f.id)}
              title={f.hint}
              className={`px-2 ${isMobile ? 'py-2.5 min-h-[40px] rounded-md' : 'py-1'} text-[10px] border cursor-pointer transition-colors ${
                nebulaFilter === f.id
                  ? 'border-[#A855F7]/70 bg-[#8057FF]/22 text-[#EAF2FF]'
                  : 'border-[#EAF2FF]/12 text-[#EAF2FF]/66 hover:border-[#8057FF]/45 hover:text-[#C4B5FD]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="text-[9px] text-[#EAF3FF]/42">
          Real JWST/HST Infrared on Eagle, Crab, Ring &amp; Horsehead
        </div>
      </div>

      <div className="border-t border-[#EAF3FF]/10 pt-3 space-y-3">
        <label className="block space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-[#EAF3FF]/65">
            <span className="uppercase tracking-[0.06em]">Brightness</span>
            <span className="font-mono tabular-nums text-[#EAF3FF]/85">
              {Math.round(nebulaBrightness * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={1.6}
            step={0.05}
            value={nebulaBrightness}
            onChange={(e) => setNebulaBrightness(parseFloat(e.target.value))}
            className="w-full h-1.5 accent-[#55C7FF] bg-[#EAF3FF]/14 cursor-pointer"
            aria-label="Nebula brightness"
          />
        </label>

        <label className="block space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-[#EAF3FF]/65">
            <span className="uppercase tracking-[0.06em]">Star Density</span>
            <span className="font-mono tabular-nums text-[#EAF3FF]/85">
              {Math.round(nebulaStarDensity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.4}
            max={1.6}
            step={0.05}
            value={nebulaStarDensity}
            onChange={(e) => setNebulaStarDensity(parseFloat(e.target.value))}
            className="w-full h-1.5 accent-[#55C7FF] bg-[#EAF3FF]/14 cursor-pointer"
            aria-label="Star density"
          />
        </label>

        <label className="block space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-[#EAF3FF]/65">
            <span className="uppercase tracking-[0.06em]">Cloud Density</span>
            <span className="font-mono tabular-nums text-[#EAF3FF]/85">
              {Math.round(nebulaParticleDensity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.4}
            max={1.6}
            step={0.05}
            value={nebulaParticleDensity}
            onChange={(e) => setNebulaParticleDensity(parseFloat(e.target.value))}
            className="w-full h-1.5 accent-[#55C7FF] bg-[#EAF3FF]/14 cursor-pointer"
            aria-label="Volumetric relief and gas veil density"
          />
        </label>
      </div>

      <div className="border-t border-[#EAF3FF]/10 pt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            playSubtleTone(460, 0.06);
            resetNebulaExploration();
            if (isMobile) setMobileDrawer('none');
          }}
          className={`flex items-center justify-center gap-1.5 px-2 ${
            isMobile ? 'py-2.5 min-h-[42px] rounded-md' : 'py-1.5'
          } text-[10px] uppercase tracking-[0.05em] border border-[#EAF3FF]/16 text-[#EAF3FF]/78 hover:border-[#55C7FF]/55 hover:text-[#55C7FF] cursor-pointer`}
        >
          <RotateCcw className="h-3 w-3" />
          Reset View
        </button>
        <button
          type="button"
          onClick={() => {
            playSubtleTone(420, 0.05);
            if (isMobile) {
              setNebulaInfoVisible(true);
              setMobileDrawer('info');
            } else {
              setNebulaInfoVisible(!nebulaInfoVisible);
            }
          }}
          className={`flex items-center justify-center gap-1.5 px-2 ${
            isMobile ? 'py-2.5 min-h-[42px] rounded-md' : 'py-1.5'
          } text-[10px] uppercase tracking-[0.05em] border cursor-pointer ${
            !isMobile && nebulaInfoVisible
              ? 'border-[#55C7FF]/55 bg-[#55C7FF]/14 text-[#55C7FF]'
              : 'border-[#EAF3FF]/16 text-[#EAF3FF]/78 hover:border-[#55C7FF]/55 hover:text-[#55C7FF]'
          }`}
        >
          <Info className="h-3 w-3" />
          {isMobile ? 'Open Info' : nebulaInfoVisible ? 'Hide Info' : 'Show Info'}
        </button>
      </div>
    </>
  );

  const renderMilkyWayContent = (isMobile: boolean) => (
    <>
      {!isMobile && (
        <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#39CFFF]">
          Milky Way Structure
        </div>
      )}
      <div className={isMobile ? 'space-y-1.5' : 'space-y-1'}>
        {MILKY_WAY_REGIONS.map((r) => {
          const active = activeMwId === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                playSubtleTone(480, 0.06);
                setActiveMw(r.id);
              }}
              className={`w-full text-left border transition-all duration-200 cursor-pointer flex items-center gap-2.5 ${
                isMobile ? 'px-3 py-2.5 min-h-[48px] rounded-md' : 'px-2.5 py-2'
              }`}
              style={{
                borderColor: active
                  ? `${r.accentColor}99`
                  : isMobile
                    ? 'rgba(234,242,255,0.08)'
                    : 'transparent',
                background: active
                  ? `linear-gradient(90deg, ${r.accentColor}26 0%, rgba(16,43,85,0.22) 100%)`
                  : isMobile
                    ? 'rgba(8,13,32,0.52)'
                    : 'transparent',
                color: active ? '#EAF2FF' : 'rgba(234,242,255,0.78)',
              }}
            >
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{
                  backgroundColor: r.accentColor,
                  boxShadow: active ? `0 0 8px ${r.accentColor}` : 'none',
                }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium truncate">{r.name}</div>
                <div className="text-[10px] text-[#EAF2FF]/54 truncate">{r.distanceFromCenterLy}</div>
              </div>
              {isMobile && active && (
                <span className="text-[9px] font-mono uppercase tracking-[0.08em] text-[#39CFFF] shrink-0">
                  Viewing
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="border-t border-[#8057FF]/18 pt-2.5 text-[10px] leading-snug text-[#EAF2FF]/54">
        Scientific 3D reconstruction — our galaxy cannot be photographed directly from outside.
      </div>
    </>
  );

  const renderDeepSpaceContent = (isMobile: boolean) => (
    <>
      {!isMobile && (
        <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#A855F7]">
          Deep Space Environments
        </div>
      )}
      <div className={isMobile ? 'space-y-1.5' : 'space-y-1'}>
        {DEEP_SPACE_REGIONS.map((d) => {
          const active = activeDsId === d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                playSubtleTone(420, 0.07);
                setActiveDs(d.id);
              }}
              className={`w-full text-left border transition-all duration-200 cursor-pointer flex items-center gap-2.5 ${
                isMobile ? 'px-3 py-2.5 min-h-[48px] rounded-md' : 'px-2.5 py-2'
              }`}
              style={{
                borderColor: active
                  ? `${d.accentColor}99`
                  : isMobile
                    ? 'rgba(234,242,255,0.08)'
                    : 'transparent',
                background: active
                  ? `linear-gradient(90deg, ${d.accentColor}26 0%, rgba(128,87,255,0.16) 100%)`
                  : isMobile
                    ? 'rgba(8,13,32,0.52)'
                    : 'transparent',
                color: active ? '#EAF2FF' : 'rgba(234,242,255,0.78)',
              }}
            >
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{
                  backgroundColor: d.accentColor,
                  boxShadow: active ? `0 0 8px ${d.accentColor}` : 'none',
                }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium truncate">{d.name}</div>
                <div className="text-[10px] text-[#EAF2FF]/54 truncate">
                  {d.category} · {d.distance}
                </div>
              </div>
              {isMobile && active && (
                <span className="text-[9px] font-mono uppercase tracking-[0.08em] text-[#A855F7] shrink-0">
                  Active
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );

  const mobileSheetTitle =
    mode === 'solar-system'
      ? 'Solar System Worlds'
      : mode === 'nebulas'
        ? 'Nebula Catalog'
        : mode === 'milky-way'
          ? 'Milky Way Regions'
          : 'Deep Space Objects';

  const mobileSheetSubtitle =
    mode === 'solar-system'
      ? `${SOLAR_SYSTEM_BODIES.length} Celestial Bodies`
      : mode === 'nebulas'
        ? '8 Archive Reconstructions'
        : mode === 'milky-way'
          ? 'Barred Spiral Structure'
          : 'Extragalactic Phenomena';

  const mobileSheetAccent =
    mode === 'solar-system'
      ? '#FFD166'
      : mode === 'nebulas'
        ? '#EC4899'
        : mode === 'milky-way'
          ? '#39CFFF'
          : '#A855F7';

  return (
    <>
      {mode === 'nebulas' && nebulaLoading && activeNebula && (
        <div
          className="fixed top-[104px] lg:top-[68px] left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 border border-[#55C7FF]/35 text-[10px] uppercase tracking-[0.08em] text-[#EAF3FF]/85 pointer-events-none whitespace-nowrap"
          style={{ backgroundColor: 'rgba(8, 13, 32, 0.90)' }}
        >
          Loading {activeNebula.name} · Archive Imagery
        </div>
      )}

      {/* Desktop Left Panel (100% preserved) */}
      {(mode === 'nebulas' || mode === 'milky-way' || mode === 'deep-space') && (
        <aside className="hidden lg:block fixed top-[68px] left-6 z-20 w-[264px] max-h-[calc(100vh-11.5rem)] overflow-y-auto orbital-scroll orbital-panel">
          <div className="sticky top-0 z-10 h-[1.5px] w-full orbital-panel-accent-line opacity-75" />
          <div className="p-3 space-y-3">
            {mode === 'nebulas' && renderNebulaContent(false)}
            {mode === 'milky-way' && renderMilkyWayContent(false)}
            {mode === 'deep-space' && renderDeepSpaceContent(false)}
          </div>
        </aside>
      )}

      {/* Mobile Bottom Sheet (`lg:hidden`) */}
      <MobileSheet
        open={mobileDrawer === 'explorer'}
        onClose={() => setMobileDrawer('none')}
        title={mobileSheetTitle}
        subtitle={mobileSheetSubtitle}
        accentColor={mobileSheetAccent}
      >
        <div className="space-y-3.5">
          {mode === 'solar-system' && (
            <>
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(620, 0.08);
                  setMode('earth');
                }}
                className="flex w-full items-center justify-center gap-2 min-h-[44px] rounded-md px-3 text-xs font-medium uppercase tracking-[0.08em] bg-[#38D9C8]/14 border border-[#38D9C8]/55 text-[#38D9C8] cursor-pointer"
              >
                <Globe2 className="h-4 w-4" />
                Open Interactive Earth Globe
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                {SOLAR_SYSTEM_BODIES.map((b) => {
                  const active = selectedBodyId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        playSubtleTone(540, 0.06);
                        selectBody(b.id);
                      }}
                      className="flex items-center gap-2 px-3 py-2.5 min-h-[48px] rounded-md border text-left transition-colors cursor-pointer"
                      style={{
                        borderColor: active ? b.accentColor : 'rgba(234,242,255,0.10)',
                        backgroundColor: active ? `${b.accentColor}20` : 'rgba(8,13,32,0.58)',
                      }}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: b.accentColor,
                          boxShadow: active ? `0 0 8px ${b.accentColor}` : 'none',
                        }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#EAF2FF] truncate">{b.name}</div>
                        <div className="text-[9px] text-[#EAF2FF]/52 truncate capitalize">{b.category}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedBodyId && (
                <button
                  type="button"
                  onClick={() => {
                    playSubtleTone(440, 0.06);
                    selectBody(null);
                  }}
                  className="flex w-full items-center justify-center gap-2 min-h-[42px] rounded-md border border-[#EAF2FF]/18 text-xs font-medium text-[#EAF2FF]/82 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Solar System Overview
                </button>
              )}
            </>
          )}
          {mode === 'nebulas' && renderNebulaContent(true)}
          {mode === 'milky-way' && renderMilkyWayContent(true)}
          {mode === 'deep-space' && renderDeepSpaceContent(true)}
        </div>
      </MobileSheet>
    </>
  );
}
