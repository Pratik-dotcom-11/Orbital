import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Globe2, Eye, X, Info, Crosshair } from 'lucide-react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { getMoonsForBody, getSolarBodyById } from '@/src/data/solarSystemData';
import { getNebulaById, getNebulaStageAtProgress } from '@/src/data/nebulaData';
import { getDeepSpaceRegionById, getMilkyWayRegionById } from '@/src/data/galaxyData';
import { setLiveNebulaScrollProgress } from '@/src/utils/nebulaScrollState';
import {
  computeHeliocentricDistanceAU,
  daysSinceJ2000,
  formatDiameterKm,
  formatDistanceFromAU,
  formatTempC,
  TERMINOLOGY_TOOLTIPS,
} from '@/src/utils/orbitalMechanics';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import { MobileSheet } from '@/src/components/navigation/MobileSheet';

type InfoTab = 'overview' | 'physical' | 'orbital' | 'science' | 'sources';

function TermHint({ term }: { term: string }) {
  const tip = TERMINOLOGY_TOOLTIPS[term];
  if (!tip) return null;
  return (
    <span className="inline-flex items-center ml-1 text-[#EAF3FF]/38 hover:text-[#55C7FF]" title={tip}>
      <Info className="h-3 w-3" />
    </span>
  );
}

export function BodyInfoPanel() {
  const mode = useOrbitalStore((s) => s.mode);
  const selectedBodyId = useOrbitalStore((s) => s.selectedBodyId);
  const activeNebulaId = useOrbitalStore((s) => s.activeNebulaId);
  const activeMwId = useOrbitalStore((s) => s.activeMilkyWayRegionId);
  const activeDsId = useOrbitalStore((s) => s.activeDeepSpaceId);
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const mobileDrawer = useOrbitalStore((s) => s.mobileDrawer);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const unitSystem = useOrbitalStore((s) => s.unitSystem);
  const simDateMs = useOrbitalStore((s) => s.simDateMs);
  const venusSurfaceView = useOrbitalStore((s) => s.venusSurfaceView);
  const nebulaInfoVisible = useOrbitalStore((s) => s.nebulaInfoVisible);

  const selectBody = useOrbitalStore((s) => s.selectBody);
  const setMode = useOrbitalStore((s) => s.setMode);
  const setUnitSystem = useOrbitalStore((s) => s.setUnitSystem);
  const setVenusSurfaceView = useOrbitalStore((s) => s.setVenusSurfaceView);
  const setNebulaInfoVisible = useOrbitalStore((s) => s.setNebulaInfoVisible);
  const setMobileDrawer = useOrbitalStore((s) => s.setMobileDrawer);
  const selectedNebulaFeatureId = useOrbitalStore((s) => s.selectedNebulaFeatureId);
  const nebulaScrollProgress = useOrbitalStore((s) => s.nebulaScrollProgress);
  const selectNebulaFeature = useOrbitalStore((s) => s.selectNebulaFeature);
  const setNebulaExploreMode = useOrbitalStore((s) => s.setNebulaExploreMode);
  const setNebulaScrollProgress = useOrbitalStore((s) => s.setNebulaScrollProgress);
  const setNebulaGuidedPaused = useOrbitalStore((s) => s.setNebulaGuidedPaused);
  const resetNebulaExploration = useOrbitalStore((s) => s.resetNebulaExploration);
  const triggerCamera = useOrbitalStore((s) => s.triggerCamera);

  const [tab, setTab] = useState<InfoTab>('overview');

  if (introVisible || activePanel !== 'none' || mode === 'earth' || mode === 'home' || mode === 'creator') return null;

  const body = mode === 'solar-system' ? getSolarBodyById(selectedBodyId) : undefined;
  const nebulaDesktop = mode === 'nebulas' && nebulaInfoVisible ? getNebulaById(activeNebulaId) : undefined;
  const nebulaMobile = mode === 'nebulas' ? getNebulaById(activeNebulaId) : undefined;
  const mwRegion = mode === 'milky-way' ? getMilkyWayRegionById(activeMwId) : undefined;
  const dsRegion = mode === 'deep-space' ? getDeepSpaceRegionById(activeDsId) : undefined;

  const showDesktopPanel = Boolean(body || nebulaDesktop || mwRegion || dsRegion);
  const panelKey = body?.id ?? nebulaDesktop?.id ?? mwRegion?.id ?? dsRegion?.id ?? 'none';

  const moons = body ? getMoonsForBody(body.id) : [];
  const liveDistAU =
    body && body.orbit && body.category !== 'moon'
      ? computeHeliocentricDistanceAU(body.orbit, daysSinceJ2000(simDateMs))
      : null;

  const panelAccent =
    body?.accentColor ??
    nebulaMobile?.accentColor ??
    mwRegion?.accentColor ??
    dsRegion?.accentColor ??
    '#39CFFF';

  const mobileTargetTitle =
    body?.name ?? nebulaMobile?.name ?? mwRegion?.name ?? dsRegion?.name ?? 'Object Info';
  const mobileTargetSubtitle = body
    ? `${body.classification} · ${body.designation}`
    : nebulaMobile
      ? `${nebulaMobile.classification} · ${nebulaMobile.designation}`
      : mwRegion
        ? mwRegion.category
        : dsRegion
          ? `${dsRegion.category} · ${dsRegion.catalog}`
          : undefined;

  const hasMobileContent = Boolean(body || nebulaMobile || mwRegion || dsRegion);

  const renderBodyDetails = (isMobile: boolean) => {
    if (!body) return null;
    return (
      <>
        {!isMobile && (
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] uppercase tracking-[0.08em]" style={{ color: body.accentColor }}>
                {body.classification} · {body.designation}
              </div>
              <h2
                className="mt-1 text-2xl font-medium tracking-[0.02em] text-[#EAF2FF]"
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
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#EAF3FF]/65 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Dedicated contextual actions */}
        {body.id === 'earth' && (
          <button
            type="button"
            onClick={() => {
              playSubtleTone(620, 0.08);
              setMode('earth');
            }}
            className={`${isMobile ? '' : 'mt-3'} flex w-full items-center justify-center gap-2 ${
              isMobile ? 'min-h-[42px] rounded-md' : 'py-2'
            } px-3 text-xs font-medium tracking-[0.06em] uppercase bg-[#55C7FF]/18 border border-[#55C7FF]/55 text-[#55C7FF] hover:bg-[#55C7FF]/28 cursor-pointer`}
          >
            <Globe2 className="h-3.5 w-3.5" />
            Open Interactive Earth Globe
          </button>
        )}

        {body.id === 'venus' && (
          <button
            type="button"
            onClick={() => setVenusSurfaceView(!venusSurfaceView)}
            className={`${isMobile ? '' : 'mt-3'} flex w-full items-center justify-center gap-2 ${
              isMobile ? 'min-h-[42px] rounded-md' : 'py-2'
            } px-3 text-xs font-medium border border-[#EAF3FF]/20 text-[#EAF3FF]/85 hover:border-[#55C7FF]/55 hover:text-[#55C7FF] cursor-pointer`}
          >
            <Eye className="h-3.5 w-3.5" />
            {venusSurfaceView ? 'Show Cloud Deck (Visible)' : 'Reveal Radar Surface View'}
          </button>
        )}

        {/* Tab Navigation */}
        <div
          className={`${isMobile ? 'mt-3' : 'mt-4'} flex border-b border-[#8057FF]/22 gap-1 overflow-x-auto orbital-no-scrollbar`}
        >
          {(['overview', 'physical', 'orbital', 'science', 'sources'] as InfoTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`${
                isMobile ? 'px-2.5 py-2.5 min-h-[38px]' : 'px-2 py-1.5'
              } text-[10px] font-medium uppercase tracking-[0.08em] whitespace-nowrap cursor-pointer border-b-2 transition-colors shrink-0`}
              style={{
                borderBottomColor: tab === t ? body.accentColor : 'transparent',
                color: tab === t ? body.accentColor : 'rgba(234,242,255,0.56)',
              }}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {tab === 'overview' && (
            <>
              <p className="text-[13px] leading-relaxed text-[#EAF3FF]/80">{body.description}</p>
              <div className="grid grid-cols-2 gap-3 border-t border-[#EAF3FF]/10 pt-3">
                <div>
                  <div className="text-[10px] text-[#EAF3FF]/48">Mean Diameter</div>
                  <div className="text-sm font-mono tabular-nums text-[#EAF3FF]">
                    {formatDiameterKm(body.diameterKm, unitSystem)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#EAF3FF]/48">
                    Orbital Period<TermHint term="Sidereal Period" />
                  </div>
                  <div className="text-sm font-mono tabular-nums text-[#EAF3FF]">
                    {body.orbitalPeriodLabel}
                  </div>
                </div>
                {liveDistAU !== null && (
                  <div>
                    <div className="text-[10px] text-[#EAF3FF]/48">
                      Current Sun Dist.<TermHint term="AU" />
                    </div>
                    <div className="text-sm font-mono tabular-nums text-[#55C7FF]">
                      {formatDistanceFromAU(liveDistAU, unitSystem)}
                    </div>
                  </div>
                )}
                <div>
                  <div className="text-[10px] text-[#EAF3FF]/48">
                    Axial Tilt<TermHint term="Axial Tilt" />
                  </div>
                  <div className="text-sm font-mono tabular-nums text-[#EAF3FF]">
                    {body.axialTiltDeg.toFixed(2)}°
                  </div>
                </div>
              </div>

              {moons.length > 0 && (
                <div className="border-t border-[#EAF3FF]/10 pt-3">
                  <div className="text-[10px] uppercase tracking-[0.08em] text-[#EAF3FF]/50 mb-1.5">
                    Major Moons ({moons.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {moons.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => selectBody(m.id)}
                        className={`${
                          isMobile ? 'px-3 py-2 min-h-[38px] rounded-md' : 'px-2 py-1'
                        } text-[11px] border border-[#EAF3FF]/16 text-[#EAF3FF]/82 hover:border-[#55C7FF]/55 hover:text-[#55C7FF] cursor-pointer`}
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'physical' && (
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-end gap-1 pb-1">
                {(['metric', 'imperial', 'au'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnitSystem(u)}
                    className={`px-2.5 py-1 text-[10px] uppercase border cursor-pointer ${
                      unitSystem === u ? 'border-[#55C7FF]/60 text-[#55C7FF]' : 'border-[#EAF3FF]/14 text-[#EAF3FF]/55'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] text-[#EAF3FF]/48">Diameter</div>
                  <div className="font-mono tabular-nums">{formatDiameterKm(body.diameterKm, unitSystem)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#EAF3FF]/48">Mass</div>
                  <div className="font-mono tabular-nums">{body.massDisplay}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#EAF3FF]/48">Bulk Density</div>
                  <div className="font-mono tabular-nums">{body.densityGcm3} g/cm³</div>
                </div>
                {body.gravityMs2 !== undefined && (
                  <div>
                    <div className="text-[10px] text-[#EAF3FF]/48">Surface Gravity</div>
                    <div className="font-mono tabular-nums">{body.gravityMs2} m/s²</div>
                  </div>
                )}
                {body.meanTempC !== undefined && (
                  <div>
                    <div className="text-[10px] text-[#EAF3FF]/48">Mean Temperature</div>
                    <div className="font-mono tabular-nums">{formatTempC(body.meanTempC, unitSystem)}</div>
                  </div>
                )}
                {body.albedo !== undefined && (
                  <div>
                    <div className="text-[10px] text-[#EAF3FF]/48">
                      Albedo<TermHint term="Albedo" />
                    </div>
                    <div className="font-mono tabular-nums">{body.albedo}</div>
                  </div>
                )}
              </div>
              <div className="border-t border-[#EAF3FF]/10 pt-2.5">
                <div className="text-[10px] text-[#EAF3FF]/48">Composition</div>
                <p className="mt-0.5 text-[#EAF3FF]/78 leading-relaxed">{body.composition}</p>
              </div>
              <div>
                <div className="text-[10px] text-[#EAF3FF]/48">Atmosphere</div>
                <p className="mt-0.5 text-[#EAF3FF]/78 leading-relaxed">{body.atmosphereSummary}</p>
              </div>
            </div>
          )}

          {tab === 'orbital' && (
            <div className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] text-[#EAF3FF]/48">
                    Orbital Distance<TermHint term="Semi-Major Axis" />
                  </div>
                  <div className="font-mono tabular-nums">{body.orbitalDistanceLabel}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#EAF3FF]/48">Orbital Period</div>
                  <div className="font-mono tabular-nums">{body.orbitalPeriodLabel}</div>
                </div>
                {body.orbit && (
                  <>
                    <div>
                      <div className="text-[10px] text-[#EAF3FF]/48">
                        Eccentricity<TermHint term="Eccentricity" />
                      </div>
                      <div className="font-mono tabular-nums">{body.orbit.eccentricity.toFixed(4)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#EAF3FF]/48">
                        Inclination<TermHint term="Inclination" />
                      </div>
                      <div className="font-mono tabular-nums">{body.orbit.inclinationDeg.toFixed(2)}°</div>
                    </div>
                  </>
                )}
                <div>
                  <div className="text-[10px] text-[#EAF3FF]/48">
                    Rotation<TermHint term="Retrograde" />
                  </div>
                  <div className="font-mono tabular-nums">{body.rotationLabel}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#EAF3FF]/48">Axial Tilt</div>
                  <div className="font-mono tabular-nums">{body.axialTiltDeg.toFixed(2)}°</div>
                </div>
              </div>
            </div>
          )}

          {tab === 'science' && (
            <div className="space-y-3 text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-[0.08em] text-[#EAF3FF]/48">Key Highlights</div>
                <ul className="mt-1.5 space-y-1.5 text-[#EAF3FF]/78 leading-relaxed">
                  {body.highlights.map((h, i) => (
                    <li key={i}>• {h}</li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-[#EAF3FF]/10 pt-2.5">
                <div className="text-[10px] uppercase tracking-[0.08em] text-[#EAF3FF]/48">Discovery</div>
                <p className="mt-1 text-[#EAF3FF]/76 leading-relaxed">{body.discoveryHistory}</p>
              </div>
              <div className="border-t border-[#EAF3FF]/10 pt-2.5">
                <div className="text-[10px] uppercase tracking-[0.08em] text-[#EAF3FF]/48">Notable Missions</div>
                <p className="mt-1 text-[#EAF3FF]/76">{body.notableMissions.join(' · ')}</p>
              </div>
            </div>
          )}

          {tab === 'sources' && (
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="text-[10px] text-[#EAF3FF]/48">Primary Data Source</div>
                <div className="mt-0.5 text-[#55C7FF]/90">{body.dataSource}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#EAF3FF]/48">Reference Epoch / Date</div>
                <div className="mt-0.5 font-mono text-[#EAF3FF]/80">{body.dataDate}</div>
              </div>
              <div className="border-t border-[#EAF3FF]/10 pt-2.5">
                <div className="text-[10px] text-[#EAF3FF]/48">Model Limitations &amp; Visual Notes</div>
                <p className="mt-1 text-[#EAF3FF]/68 leading-relaxed">{body.modelLimitations}</p>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            playSubtleTone(440, 0.08);
            selectBody(null);
          }}
          className={`mt-5 flex w-full items-center justify-center gap-2 ${
            isMobile ? 'min-h-[42px] rounded-md' : 'py-2'
          } px-4 text-xs font-medium tracking-[0.06em] text-[#EAF3FF] border border-[#EAF3FF]/20 hover:border-[#55C7FF]/60 hover:text-[#55C7FF] cursor-pointer`}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Solar System Overview
        </button>
      </>
    );
  };

  const renderNebulaDetails = (nebula: NonNullable<typeof nebulaMobile>, isMobile: boolean) => (
    <>
      {!isMobile && (
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#55C7FF]">
              {nebula.classification} · {nebula.designation}
            </div>
            <h2 className="mt-1 text-2xl font-medium text-[#EAF3FF]" style={{ fontFamily: 'var(--font-display)' }}>
              {nebula.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              playSubtleTone(400, 0.05);
              setNebulaInfoVisible(false);
            }}
            aria-label="Hide nebula info"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#EAF3FF]/65 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      <p className={`${isMobile ? '' : 'mt-3'} text-[13px] leading-relaxed text-[#EAF3FF]/78`}>{nebula.description}</p>

      {(() => {
        const selectedFeature = selectedNebulaFeatureId
          ? nebula.features.find((f) => f.id === selectedNebulaFeatureId)
          : undefined;

        if (!selectedFeature) return null;

        return (
          <div className="mt-3 border border-[#55C7FF]/45 bg-[#55C7FF]/8 p-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[9px] uppercase tracking-[0.08em] text-[#55C7FF]">
                  Stage {selectedFeature.stage} · {selectedFeature.kind}
                </div>
                <div className="text-sm font-medium text-[#EAF3FF]">
                  {selectedFeature.label}
                </div>
              </div>
              <button
                type="button"
                onClick={() => selectNebulaFeature(null)}
                aria-label="Close feature details"
                className="text-[#EAF3FF]/55 hover:text-[#EAF3FF] cursor-pointer p-1"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-[#EAF3FF]/82">
              {selectedFeature.description}
            </p>
            <p className="text-[10px] leading-relaxed text-[#EAF3FF]/62 border-t border-[#EAF3FF]/10 pt-1.5">
              <span className="uppercase tracking-[0.06em] text-[#55C7FF]/80">Significance: </span>
              {selectedFeature.significance}
            </p>
            <div className="flex items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(560, 0.06);
                  triggerCamera({
                    type: 'focus-custom',
                    position: selectedFeature.cameraPosition,
                    target: selectedFeature.position,
                  });
                  if (isMobile) setMobileDrawer('none');
                }}
                className={`flex-1 flex items-center justify-center gap-1.5 px-2 ${
                  isMobile ? 'min-h-[40px] rounded-md' : 'py-1.5'
                } text-[10px] uppercase tracking-[0.05em] border border-[#55C7FF]/60 bg-[#55C7FF]/18 text-[#EAF3FF] hover:bg-[#55C7FF]/28 cursor-pointer`}
              >
                <Crosshair className="h-3 w-3 text-[#55C7FF]" />
                {isMobile ? 'Fly to Feature' : 'Explore Feature'}
              </button>
              <button
                type="button"
                onClick={() => {
                  playSubtleTone(440, 0.06);
                  resetNebulaExploration();
                  if (isMobile) setMobileDrawer('none');
                }}
                className={`px-3 ${
                  isMobile ? 'min-h-[40px] rounded-md' : 'py-1.5'
                } text-[10px] uppercase tracking-[0.05em] border border-[#EAF3FF]/20 text-[#EAF3FF]/78 hover:border-[#55C7FF]/55 hover:text-[#55C7FF] cursor-pointer`}
              >
                Overview
              </button>
            </div>
          </div>
        );
      })()}

      {isMobile && nebula.explorationStages.length > 0 && (() => {
        const currentStage = getNebulaStageAtProgress(nebula, nebulaScrollProgress);
        return (
          <div className="mt-4 border-t border-[#EAF3FF]/10 pt-3.5">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="text-[10px] uppercase tracking-[0.08em]" style={{ color: nebula.accentColor }}>
                Guided Tour · {nebula.explorationStages.length} Stages
              </div>
              <span className="text-[9px] font-mono text-[#EAF3FF]/50 uppercase tracking-[0.06em]">
                Scroll &amp; tap stage
              </span>
            </div>

            <div className="relative pl-5 space-y-2">
              {/* Vertical connecting rail with live progress highlight */}
              <div className="absolute left-[7px] top-2 bottom-2 w-[2px] bg-[#EAF2FF]/12 overflow-hidden rounded-full">
                <motion.div
                  className="w-full rounded-full"
                  initial={false}
                  animate={{ height: `${Math.max(8, Math.round(nebulaScrollProgress * 100))}%` }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    background: `linear-gradient(180deg, ${nebula.accentColor} 0%, #8057FF 65%, #EC4899 100%)`,
                  }}
                />
              </div>

              {nebula.explorationStages.map((st, idx) => {
                const isActive = currentStage.id === st.id;
                const isPassed = nebulaScrollProgress >= st.progressStart;
                const targetProgress =
                  idx === 0
                    ? 0
                    : idx === nebula.explorationStages.length - 1
                      ? 1
                      : (st.progressStart + st.progressEnd) / 2;

                return (
                  <motion.button
                    key={st.id}
                    type="button"
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.25 }}
                    transition={{
                      duration: 0.32,
                      delay: Math.min(idx * 0.04, 0.16),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => {
                      playSubtleTone(460 + idx * 32, 0.06);
                      setNebulaExploreMode('guided');
                      setNebulaGuidedPaused(false);
                      setLiveNebulaScrollProgress(targetProgress, true);
                      setNebulaScrollProgress(targetProgress);
                      if (st.focusFeatureId && st.id >= 2 && st.id <= 5) {
                        selectNebulaFeature(st.focusFeatureId);
                      } else if (st.id === 1) {
                        selectNebulaFeature(null);
                      }
                      setMobileDrawer('none');
                    }}
                    className="relative w-full text-left rounded-lg border px-3 py-2.5 transition-colors cursor-pointer"
                    style={{
                      borderColor: isActive
                        ? `${nebula.accentColor}AA`
                        : isPassed
                          ? 'rgba(234, 242, 255, 0.16)'
                          : 'rgba(234, 242, 255, 0.08)',
                      background: isActive
                        ? `linear-gradient(90deg, ${nebula.accentColor}22 0%, rgba(12, 18, 42, 0.72) 100%)`
                        : 'rgba(8, 13, 32, 0.52)',
                    }}
                  >
                    {/* Rail node marker */}
                    <span
                      className="absolute -left-[19px] top-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full border transition-all"
                      style={{
                        backgroundColor: isPassed ? nebula.accentColor : '#080D20',
                        borderColor: isActive ? '#EAF2FF' : isPassed ? nebula.accentColor : 'rgba(234,242,255,0.32)',
                        boxShadow: isActive ? `0 0 10px ${nebula.accentColor}` : 'none',
                      }}
                      aria-hidden="true"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[9px] font-mono uppercase tracking-[0.1em]"
                        style={{ color: isActive ? nebula.accentColor : 'rgba(234,242,255,0.5)' }}
                      >
                        Stage {String(st.id).padStart(2, '0')}
                      </span>
                      {isActive && (
                        <span
                          className="text-[9px] font-mono uppercase tracking-[0.08em]"
                          style={{ color: nebula.accentColor }}
                        >
                          Viewing
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[13px] font-medium text-[#EAF2FF] leading-snug">
                      {st.label}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#EAF2FF]/64">
                      {st.summary}
                    </p>
                  </motion.button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {nebula.features.length > 0 && (
        <div className="mt-3 border-t border-[#EAF3FF]/10 pt-3">
          <div className="text-[10px] uppercase tracking-[0.08em] text-[#EAF3FF]/50 mb-1.5">
            Interactive Structures ({nebula.features.length})
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {nebula.features.map((f) => {
              const active = selectedNebulaFeatureId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  title={f.hint}
                  onClick={() => {
                    playSubtleTone(540, 0.06);
                    selectNebulaFeature(f.id);
                    triggerCamera({
                      type: 'focus-custom',
                      position: f.cameraPosition,
                      target: f.position,
                    });
                    if (isMobile) setMobileDrawer('none');
                  }}
                  className={`flex items-center justify-start gap-1.5 px-2.5 ${
                    isMobile ? 'py-2.5 min-h-[42px] rounded-md' : 'py-1.5'
                  } text-[11px] border cursor-pointer transition-colors ${
                    active
                      ? 'border-[#55C7FF]/85 bg-[#55C7FF]/22 text-[#EAF3FF]'
                      : 'border-[#55C7FF]/28 bg-[#55C7FF]/8 text-[#EAF3FF]/88 hover:border-[#55C7FF]/65 hover:bg-[#55C7FF]/18 hover:text-[#55C7FF]'
                  }`}
                >
                  <Crosshair className="h-3 w-3 shrink-0 text-[#55C7FF]" />
                  <span className="truncate">{f.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#EAF3FF]/10 pt-3 text-xs">
        <div>
          <div className="text-[10px] text-[#EAF3FF]/48">Constellation</div>
          <div className="text-[#EAF3FF]">{nebula.constellation}</div>
        </div>
        <div>
          <div className="text-[10px] text-[#EAF3FF]/48">Distance</div>
          <div className="font-mono text-[#EAF3FF]">{nebula.distanceLy}</div>
        </div>
        <div>
          <div className="text-[10px] text-[#EAF3FF]/48">Angular Size</div>
          <div className="font-mono text-[#EAF3FF]">{nebula.angularSize}</div>
        </div>
        <div>
          <div className="text-[10px] text-[#EAF3FF]/48">Physical Span</div>
          <div className="font-mono text-[#EAF3FF]">{nebula.physicalSpan}</div>
        </div>
        <div className="col-span-2">
          <div className="text-[10px] text-[#EAF3FF]/48">Coordinates</div>
          <div className="font-mono text-[10px] text-[#EAF3FF]/80">{nebula.coordinates}</div>
        </div>
      </div>
      <ul className="mt-3 border-t border-[#EAF3FF]/10 pt-3 space-y-1.5 text-xs text-[#EAF3FF]/70">
        {nebula.physicalCharacteristics.map((c, i) => <li key={i}>• {c}</li>)}
      </ul>
      <div className="mt-3 border-t border-[#EAF3FF]/10 pt-2.5 text-[11px] leading-relaxed text-[#EAF3FF]/62">
        <span className="text-[#EAF3FF]/45">Discovery: </span>
        {nebula.discoveryInfo}
      </div>
      <div className="mt-2.5 text-[10px] leading-relaxed text-[#EAF3FF]/52">
        <span className="uppercase tracking-[0.06em] text-[#EAF3FF]/40">Image Credit: </span>
        {nebula.sourceCredit}
      </div>
      {nebula.irSourceCredit && (
        <div className="mt-1 text-[10px] leading-relaxed text-[#EAF3FF]/48">
          <span className="uppercase tracking-[0.06em] text-[#EAF3FF]/38">IR Credit: </span>
          {nebula.irSourceCredit}
        </div>
      )}
      <div className="mt-2 text-[10px] text-[#EAF3FF]/50">
        <span className="uppercase tracking-[0.06em] text-[#EAF3FF]/40">References: </span>
        {nebula.referenceSources.join(' · ')}
      </div>
      <div className="mt-2.5 border-t border-[#EAF3FF]/10 pt-2.5 text-[11px] text-[#55C7FF]/75">
        {nebula.imageryDisclaimer}
      </div>
    </>
  );

  const renderMilkyWayDetails = (isMobile: boolean) => {
    if (!mwRegion) return null;
    return (
      <>
        {!isMobile && (
          <>
            <div
              className="text-[10px] uppercase tracking-[0.08em]"
              style={{ color: mwRegion.id === 'sgr-a-star' ? '#FFB347' : mwRegion.accentColor }}
            >
              {mwRegion.category}
            </div>
            <h2 className="mt-1 text-2xl font-medium text-[#EAF2FF]" style={{ fontFamily: 'var(--font-display)' }}>
              {mwRegion.name}
            </h2>
          </>
        )}
        <p className={`${isMobile ? '' : 'mt-3'} text-[13px] leading-relaxed text-[#EAF3FF]/78`}>{mwRegion.description}</p>
        <div className="mt-4 space-y-2.5 border-t border-[#EAF3FF]/10 pt-3">
          {mwRegion.classification && (
            <div>
              <div className="text-[10px] uppercase tracking-[0.06em] text-[#EAF3FF]/48">Classification</div>
              <div className="text-xs text-[#EAF3FF]/90">{mwRegion.classification}</div>
            </div>
          )}
          {mwRegion.locationInGalaxy && (
            <div>
              <div className="text-[10px] uppercase tracking-[0.06em] text-[#EAF3FF]/48">Location in Galaxy</div>
              <div className="text-xs text-[#EAF3FF]/88">{mwRegion.locationInGalaxy}</div>
            </div>
          )}
          <div>
            <div className="text-[10px] uppercase tracking-[0.06em] text-[#EAF3FF]/48">Galactocentric Distance</div>
            <div className="text-sm font-mono text-[#EAF3FF]">{mwRegion.distanceFromCenterLy}</div>
          </div>
        </div>
        {mwRegion.physicalCharacteristics && mwRegion.physicalCharacteristics.length > 0 && (
          <ul className="mt-3 border-t border-[#EAF3FF]/10 pt-3 space-y-1.5 text-xs text-[#EAF3FF]/74">
            {mwRegion.physicalCharacteristics.map((c, i) => <li key={i}>• {c}</li>)}
          </ul>
        )}
        <ul className="mt-3 border-t border-[#EAF3FF]/10 pt-3 space-y-1.5 text-xs text-[#EAF3FF]/68">
          {mwRegion.facts.map((f, i) => <li key={i}>• {f}</li>)}
        </ul>
        <div className="mt-4 border-t border-[#EAF3FF]/10 pt-2.5 text-[11px] leading-relaxed text-[#55C7FF]/78">
          {mwRegion.uncertaintyNote ??
            'Scientific 3D reconstruction synthesized from radio (21-cm H I), Spitzer/2MASS infrared, and Gaia astrometric surveys.'}
        </div>
      </>
    );
  };

  const renderDeepSpaceDetails = (isMobile: boolean) => {
    if (!dsRegion) return null;
    return (
      <>
        {!isMobile && (
          <>
            <div
              className="text-[10px] uppercase tracking-[0.08em]"
              style={{ color: dsRegion.id === 'black-hole' ? '#FFB347' : dsRegion.accentColor }}
            >
              {dsRegion.category} · {dsRegion.catalog}
            </div>
            <h2 className="mt-1 text-2xl font-medium text-[#EAF2FF]" style={{ fontFamily: 'var(--font-display)' }}>
              {dsRegion.name}
            </h2>
          </>
        )}
        <p className={`${isMobile ? '' : 'mt-3'} text-[13px] leading-relaxed text-[#EAF2FF]/80`}>{dsRegion.description}</p>
        <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#8057FF]/22 pt-3 text-xs">
          <div>
            <span className="text-[#EAF2FF]/50">Distance: </span>
            <span className="font-mono text-[#EAF2FF]">{dsRegion.distance}</span>
          </div>
          <div>
            <span className="text-[#EAF2FF]/50">Scale: </span>
            <span className="font-mono text-[#EAF2FF]">{dsRegion.scale}</span>
          </div>
          <div>
            <span className="text-[#EAF2FF]/50">Coordinates: </span>
            <span className="font-mono text-[#EAF2FF]/84">{dsRegion.coordinates}</span>
          </div>
          <div>
            <span className="text-[#EAF2FF]/50">Composition: </span>
            <span className="text-[#EAF2FF]/78">{dsRegion.composition}</span>
          </div>
        </div>
        <div className="mt-3 border-t border-[#8057FF]/22 pt-2.5 text-[11px]" style={{ color: dsRegion.accentColor }}>
          {dsRegion.referenceNote}
        </div>
      </>
    );
  };

  return (
    <>
      {/* Desktop Right Info Panel (100% preserved) */}
      <AnimatePresence>
        {showDesktopPanel && (
          <motion.aside
            key={panelKey}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="hidden lg:block fixed top-[68px] right-6 z-20 w-[356px] max-h-[calc(100vh-11.5rem)] overflow-y-auto orbital-scroll orbital-panel"
            style={{
              borderColor: `${panelAccent}44`,
            }}
            aria-label="Astronomical object information"
          >
            <div
              className="sticky top-0 z-10 h-[2px] w-full"
              style={{
                background: `linear-gradient(90deg, ${panelAccent} 0%, #8057FF 62%, transparent 100%)`,
              }}
            />
            <div className="p-5">
              {body && renderBodyDetails(false)}
              {nebulaDesktop && renderNebulaDetails(nebulaDesktop, false)}
              {mwRegion && renderMilkyWayDetails(false)}
              {dsRegion && renderDeepSpaceDetails(false)}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile Info Bottom Sheet (`lg:hidden`) */}
      <MobileSheet
        open={mobileDrawer === 'info' && hasMobileContent}
        onClose={() => setMobileDrawer('none')}
        title={mobileTargetTitle}
        subtitle={mobileTargetSubtitle}
        accentColor={panelAccent}
        maxHeightClass="max-h-[58dvh]"
      >
        {body && renderBodyDetails(true)}
        {nebulaMobile && renderNebulaDetails(nebulaMobile, true)}
        {mwRegion && renderMilkyWayDetails(true)}
        {dsRegion && renderDeepSpaceDetails(true)}
      </MobileSheet>
    </>
  );
}
