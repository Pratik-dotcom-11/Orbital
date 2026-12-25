import {
  ChevronDown,
  Clock,
  Globe2,
  Info,
  Layers,
  List,
  MapPin,
  Orbit,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { getSolarBodyById } from '@/src/data/solarSystemData';
import { getNebulaById } from '@/src/data/nebulaData';
import { getDeepSpaceRegionById, getMilkyWayRegionById } from '@/src/data/galaxyData';
import { formatSimDateDisplay } from '@/src/utils/orbitalMechanics';
import { playSubtleTone } from '@/src/systems/AudioSystem';

/**
 * Clean, single-row mobile action strip (`lg:hidden`) anchored right below TopNav.
 * Replaces simultaneously overlapping desktop left/right panels with clear, labeled,
 * thumb-friendly drawer buttons so the 3D scene stays wide open by default.
 */
export function MobileSectionBar() {
  const mode = useOrbitalStore((s) => s.mode);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const mobileDrawer = useOrbitalStore((s) => s.mobileDrawer);
  const toggleMobileDrawer = useOrbitalStore((s) => s.toggleMobileDrawer);

  const selectedBodyId = useOrbitalStore((s) => s.selectedBodyId);
  const activeNebulaId = useOrbitalStore((s) => s.activeNebulaId);
  const activeMwId = useOrbitalStore((s) => s.activeMilkyWayRegionId);
  const activeDsId = useOrbitalStore((s) => s.activeDeepSpaceId);
  const selectedGeoPoint = useOrbitalStore((s) => s.selectedGeoPoint);

  const simPaused = useOrbitalStore((s) => s.simPaused);
  const simDateMs = useOrbitalStore((s) => s.simDateMs);
  const toggleSimPaused = useOrbitalStore((s) => s.toggleSimPaused);
  const scaleMode = useOrbitalStore((s) => s.scaleMode);

  if (introVisible || mode === 'home' || mode === 'creator' || activePanel !== 'none') return null;

  const selectedBody = mode === 'solar-system' ? getSolarBodyById(selectedBodyId) : undefined;
  const activeNebula = mode === 'nebulas' ? getNebulaById(activeNebulaId) : undefined;
  const activeMw = mode === 'milky-way' ? getMilkyWayRegionById(activeMwId) : undefined;
  const activeDs = mode === 'deep-space' ? getDeepSpaceRegionById(activeDsId) : undefined;

  return (
    <div
      data-nebula-ui="true"
      className="lg:hidden fixed top-14 left-0 right-0 z-20 px-3 pt-2 pointer-events-none"
    >
      <div className="flex items-center gap-1.5 overflow-x-auto orbital-no-scrollbar pointer-events-auto">
        {/* ================= SOLAR SYSTEM ================= */}
        {mode === 'solar-system' && (
          <>
            <button
              type="button"
              onClick={() => {
                playSubtleTone(480, 0.04);
                toggleSimPaused();
              }}
              aria-label={simPaused ? 'Resume orbital simulation' : 'Pause orbital simulation'}
              className={`shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-md border cursor-pointer ${
                simPaused
                  ? 'border-[#FFB347]/65 bg-[#12162A]/92 text-[#FFB347]'
                  : 'border-[#39CFFF]/45 bg-[#080D20]/90 text-[#39CFFF]'
              }`}
            >
              {simPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                playSubtleTone(500, 0.05);
                toggleMobileDrawer('time');
              }}
              className={`shrink-0 inline-flex h-9 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium cursor-pointer transition-colors ${
                mobileDrawer === 'time'
                  ? 'border-[#FFD166]/75 bg-[#FFD166]/18 text-[#FFD166]'
                  : 'border-[#EAF2FF]/16 bg-[#080D20]/90 text-[#EAF2FF]/90'
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-[#FFD166] shrink-0" />
              <span className="font-mono tabular-nums text-[10px] whitespace-nowrap">
                {formatSimDateDisplay(simDateMs)}
              </span>
              <span className="text-[9px] uppercase tracking-[0.06em] text-[#C4B5FD] hidden min-[410px]:inline">
                {scaleMode === 'scientific' ? 'Sci' : 'Cin'}
              </span>
              <ChevronDown className="h-3 w-3 opacity-60 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                playSubtleTone(520, 0.05);
                toggleMobileDrawer('explorer');
              }}
              className={`shrink-0 inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[11px] font-medium cursor-pointer transition-colors ${
                mobileDrawer === 'explorer'
                  ? 'border-[#39CFFF]/75 bg-[#39CFFF]/18 text-[#39CFFF]'
                  : 'border-[#EAF2FF]/16 bg-[#080D20]/90 text-[#EAF2FF]/90'
              }`}
            >
              <Orbit className="h-3.5 w-3.5 text-[#39CFFF] shrink-0" />
              <span>Worlds</span>
            </button>

            {selectedBody && (
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(540, 0.05);
                  toggleMobileDrawer('info');
                }}
                className={`shrink-0 inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[11px] font-medium cursor-pointer transition-colors ${
                  mobileDrawer === 'info'
                    ? 'border-[#39CFFF]/80 bg-[#39CFFF]/20 text-[#EAF2FF]'
                    : 'border-[#8057FF]/55 bg-[#0A1028]/92 text-[#EAF2FF]'
                }`}
                style={{ borderColor: mobileDrawer === 'info' ? selectedBody.accentColor : `${selectedBody.accentColor}77` }}
              >
                <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: selectedBody.accentColor }} />
                <span className="max-w-[84px] truncate">{selectedBody.name}</span>
                <Info className="h-3 w-3 shrink-0" style={{ color: selectedBody.accentColor }} />
              </button>
            )}
          </>
        )}

        {/* ================= EARTH ================= */}
        {mode === 'earth' && (
          <>
            <button
              type="button"
              onClick={() => {
                playSubtleTone(520, 0.05);
                toggleMobileDrawer('layers');
              }}
              className={`shrink-0 inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[11px] font-medium cursor-pointer transition-colors ${
                mobileDrawer === 'layers'
                  ? 'border-[#38D9C8]/75 bg-[#38D9C8]/18 text-[#38D9C8]'
                  : 'border-[#EAF2FF]/16 bg-[#080D20]/90 text-[#EAF2FF]/90'
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-[#38D9C8] shrink-0" />
              <span>Layers</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSubtleTone(540, 0.05);
                toggleMobileDrawer('places');
              }}
              className={`shrink-0 inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[11px] font-medium cursor-pointer transition-colors ${
                mobileDrawer === 'places'
                  ? 'border-[#39CFFF]/75 bg-[#39CFFF]/18 text-[#39CFFF]'
                  : 'border-[#EAF2FF]/16 bg-[#080D20]/90 text-[#EAF2FF]/90'
              }`}
            >
              <Globe2 className="h-3.5 w-3.5 text-[#39CFFF] shrink-0" />
              <span>Places</span>
            </button>

            {selectedGeoPoint && (
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(560, 0.05);
                  toggleMobileDrawer('info');
                }}
                className={`shrink-0 inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[11px] font-medium cursor-pointer transition-colors ${
                  mobileDrawer === 'info'
                    ? 'border-[#38D9C8]/80 bg-[#38D9C8]/20 text-[#EAF2FF]'
                    : 'border-[#38D9C8]/45 bg-[#080D20]/90 text-[#EAF2FF]/92'
                }`}
              >
                <MapPin className="h-3.5 w-3.5 text-[#38D9C8] shrink-0" />
                <span className="max-w-[120px] truncate">{selectedGeoPoint.name}</span>
              </button>
            )}
          </>
        )}

        {/* ================= NEBULAS ================= */}
        {mode === 'nebulas' && activeNebula && (
          <>
            <button
              type="button"
              onClick={() => {
                playSubtleTone(520, 0.05);
                toggleMobileDrawer('explorer');
              }}
              className={`flex-1 min-w-0 inline-flex h-9 items-center justify-between gap-2 rounded-md border px-3 text-[11px] font-medium cursor-pointer transition-colors ${
                mobileDrawer === 'explorer'
                  ? 'border-[#EC4899]/75 bg-[#EC4899]/18 text-[#EAF2FF]'
                  : 'border-[#EAF2FF]/16 bg-[#080D20]/90 text-[#EAF2FF]/92'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${activeNebula.accentColor}, ${activeNebula.secondaryColor})`,
                  }}
                />
                <span className="truncate">{activeNebula.name}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.06em] text-[#EC4899] shrink-0">
                <span>Catalog</span>
                <ChevronDown className="h-3 w-3" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSubtleTone(540, 0.05);
                toggleMobileDrawer('info');
              }}
              className={`shrink-0 inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[11px] font-medium cursor-pointer transition-colors ${
                mobileDrawer === 'info'
                  ? 'border-[#39CFFF]/75 bg-[#39CFFF]/20 text-[#39CFFF]'
                  : 'border-[#39CFFF]/40 bg-[#080D20]/90 text-[#EAF2FF]/92'
              }`}
            >
              <Info className="h-3.5 w-3.5 text-[#39CFFF] shrink-0" />
              <span>Info &amp; Sites</span>
            </button>
          </>
        )}

        {/* ================= MILKY WAY ================= */}
        {mode === 'milky-way' && activeMw && (
          <>
            <button
              type="button"
              onClick={() => {
                playSubtleTone(480, 0.05);
                toggleMobileDrawer('explorer');
              }}
              className={`flex-1 min-w-0 inline-flex h-9 items-center justify-between gap-2 rounded-md border px-3 text-[11px] font-medium cursor-pointer transition-colors ${
                mobileDrawer === 'explorer'
                  ? 'border-[#39CFFF]/75 bg-[#39CFFF]/18 text-[#EAF2FF]'
                  : 'border-[#EAF2FF]/16 bg-[#080D20]/90 text-[#EAF2FF]/92'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: activeMw.accentColor }}
                />
                <span className="truncate">{activeMw.name}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.06em] text-[#39CFFF] shrink-0">
                <List className="h-3 w-3" />
                <span>Regions</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSubtleTone(520, 0.05);
                toggleMobileDrawer('info');
              }}
              className={`shrink-0 inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[11px] font-medium cursor-pointer transition-colors ${
                mobileDrawer === 'info'
                  ? 'border-[#39CFFF]/75 bg-[#39CFFF]/20 text-[#39CFFF]'
                  : 'border-[#39CFFF]/40 bg-[#080D20]/90 text-[#EAF2FF]/92'
              }`}
            >
              <Info className="h-3.5 w-3.5 text-[#39CFFF] shrink-0" />
              <span>Overview</span>
            </button>
          </>
        )}

        {/* ================= DEEP SPACE ================= */}
        {mode === 'deep-space' && activeDs && (
          <>
            <button
              type="button"
              onClick={() => {
                playSubtleTone(460, 0.05);
                toggleMobileDrawer('explorer');
              }}
              className={`flex-1 min-w-0 inline-flex h-9 items-center justify-between gap-2 rounded-md border px-3 text-[11px] font-medium cursor-pointer transition-colors ${
                mobileDrawer === 'explorer'
                  ? 'border-[#A855F7]/75 bg-[#A855F7]/20 text-[#EAF2FF]'
                  : 'border-[#EAF2FF]/16 bg-[#080D20]/90 text-[#EAF2FF]/92'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: activeDs.accentColor }} />
                <span className="truncate">{activeDs.name}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.06em] text-[#A855F7] shrink-0">
                <span>Objects</span>
                <ChevronDown className="h-3 w-3" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSubtleTone(520, 0.05);
                toggleMobileDrawer('info');
              }}
              className={`shrink-0 inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[11px] font-medium cursor-pointer transition-colors ${
                mobileDrawer === 'info'
                  ? 'border-[#A855F7]/75 bg-[#A855F7]/20 text-[#EAF2FF]'
                  : 'border-[#A855F7]/45 bg-[#080D20]/90 text-[#EAF2FF]/92'
              }`}
            >
              <Info className="h-3.5 w-3.5 text-[#A855F7] shrink-0" />
              <span>Details</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
