import { useState } from 'react';
import { Play, Pause, RotateCcw, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { formatSimDate, formatSimDateDisplay } from '@/src/utils/orbitalMechanics';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import { MobileSheet } from '@/src/components/navigation/MobileSheet';

const SPEED_PRESETS = [
  { label: '−1mo', value: -30 },
  { label: '1d/s', value: 1 },
  { label: '12d/s', value: 12 },
  { label: '1mo/s', value: 30 },
  { label: '1yr/s', value: 365 },
];

export function TimeControlBar() {
  const mode = useOrbitalStore((s) => s.mode);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const scaleMode = useOrbitalStore((s) => s.scaleMode);
  const trueScaleDistances = useOrbitalStore((s) => s.trueScaleDistances);
  const simPaused = useOrbitalStore((s) => s.simPaused);
  const simSpeedDaysPerSec = useOrbitalStore((s) => s.simSpeedDaysPerSec);
  const simDateMs = useOrbitalStore((s) => s.simDateMs);
  const mobileDrawer = useOrbitalStore((s) => s.mobileDrawer);

  const setScaleMode = useOrbitalStore((s) => s.setScaleMode);
  const setTrueScaleDistances = useOrbitalStore((s) => s.setTrueScaleDistances);
  const toggleSimPaused = useOrbitalStore((s) => s.toggleSimPaused);
  const setSimSpeed = useOrbitalStore((s) => s.setSimSpeed);
  const setSimDateMs = useOrbitalStore((s) => s.setSimDateMs);
  const resetSimDate = useOrbitalStore((s) => s.resetSimDate);
  const setMobileDrawer = useOrbitalStore((s) => s.setMobileDrawer);

  const [collapsed, setCollapsed] = useState(false);

  if (introVisible || mode !== 'solar-system') return null;

  const renderControls = (isMobile: boolean) => (
    <div className={isMobile ? 'space-y-4' : 'space-y-2'}>
      {isMobile && (
        <div className="flex items-center justify-between gap-2 pb-1">
          <div>
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#EAF2FF]/50">
              Current Simulation Date
            </div>
            <div className="text-base font-mono tabular-nums text-[#FFD166]">
              {formatSimDateDisplay(simDateMs)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playSubtleTone(480, 0.05);
              toggleSimPaused();
            }}
            className={`inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-md border text-xs font-medium uppercase tracking-[0.06em] cursor-pointer ${
              simPaused
                ? 'border-[#FFB347]/65 bg-[#FFB347]/16 text-[#FFB347]'
                : 'border-[#39CFFF]/60 bg-[#39CFFF]/16 text-[#39CFFF]'
            }`}
          >
            {simPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {simPaused ? 'Resume' : 'Pause'}
          </button>
        </div>
      )}

      {/* Mode Switcher: Cinematic vs Scientific */}
      <div className="grid grid-cols-2 gap-1 bg-[#03040B]/72 p-0.5 border border-[#8057FF]/22">
        <button
          type="button"
          onClick={() => setScaleMode('cinematic')}
          className={`${isMobile ? 'py-2.5 min-h-[40px]' : 'py-1'} text-[10px] font-medium uppercase tracking-[0.06em] cursor-pointer transition-colors ${
            scaleMode === 'cinematic'
              ? 'bg-[#8057FF]/28 text-[#39CFFF]'
              : 'text-[#EAF2FF]/62 hover:text-[#C4B5FD]'
          }`}
        >
          Cinematic
        </button>
        <button
          type="button"
          onClick={() => setScaleMode('scientific')}
          className={`${isMobile ? 'py-2.5 min-h-[40px]' : 'py-1'} text-[10px] font-medium uppercase tracking-[0.06em] cursor-pointer transition-colors ${
            scaleMode === 'scientific'
              ? 'bg-[#39CFFF]/22 text-[#39CFFF]'
              : 'text-[#EAF2FF]/62 hover:text-[#C4B5FD]'
          }`}
        >
          Scientific
        </button>
      </div>

      {scaleMode === 'scientific' && (
        <label className={`flex items-center justify-between gap-2 ${isMobile ? 'text-xs py-1' : 'text-[11px]'} text-[#EAF2FF]/82 cursor-pointer px-0.5`}>
          <span>True Linear AU Distances</span>
          <input
            type="checkbox"
            checked={trueScaleDistances}
            onChange={(e) => setTrueScaleDistances(e.target.checked)}
            className="h-4 w-4 accent-[#39CFFF] cursor-pointer"
          />
        </label>
      )}

      {/* Simulation Speed Presets */}
      <div className="space-y-1.5">
        {isMobile && (
          <div className="text-[10px] uppercase tracking-[0.08em] text-[#EAF2FF]/50">
            Simulation Rate
          </div>
        )}
        <div className="flex items-center justify-between gap-1">
          {SPEED_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setSimSpeed(p.value)}
              className={`flex-1 ${isMobile ? 'py-2.5 min-h-[40px] rounded-md' : 'py-1'} text-[10px] font-mono cursor-pointer border transition-all ${
                simSpeedDaysPerSec === p.value
                  ? 'border-[#39CFFF]/65 bg-[#39CFFF]/16 text-[#39CFFF]'
                  : 'border-[#EAF2FF]/12 text-[#EAF2FF]/68 hover:border-[#8057FF]/50 hover:text-[#C4B5FD]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Date Selector & Reset */}
      <div className="space-y-1.5">
        {isMobile && (
          <div className="text-[10px] uppercase tracking-[0.08em] text-[#EAF2FF]/50">
            Jump to Date
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <div className={`relative flex-1 flex items-center border border-[#8057FF]/28 bg-[#03040B]/75 px-2.5 ${isMobile ? 'h-10 rounded-md' : 'h-7'}`}>
            <Calendar className="h-3.5 w-3.5 text-[#FFB347] mr-2 shrink-0" />
            <input
              type="date"
              value={formatSimDate(simDateMs)}
              onChange={(e) => {
                if (!e.target.value) return;
                const nextMs = Date.parse(`${e.target.value}T12:00:00Z`);
                if (!Number.isNaN(nextMs)) setSimDateMs(nextMs, true);
              }}
              aria-label="Simulation date"
              className="w-full bg-transparent text-xs font-mono text-[#EAF2FF] focus:outline-none [color-scheme:dark]"
            />
          </div>
          <button
            type="button"
            onClick={resetSimDate}
            title="Reset to current date"
            aria-label="Reset simulation date"
            className={`inline-flex ${isMobile ? 'h-10 px-3 rounded-md gap-1.5 text-[10px] uppercase tracking-[0.05em]' : 'h-7 w-7'} items-center justify-center orbital-btn text-[#EAF2FF]/80 hover:text-[#39CFFF] cursor-pointer shrink-0`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isMobile && <span>Today</span>}
          </button>
        </div>
      </div>

      <div className="text-[10px] leading-snug text-[#EAF2FF]/54">
        Approximate J2000 Keplerian simulation
        {!trueScaleDistances ? ' · Distances & sizes visually compressed' : ' · Linear AU spacing (planets enlarged slightly)'}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Top-Left Time Bar (100% preserved) */}
      <div className="hidden lg:flex fixed top-[68px] left-6 z-20 flex-col items-start">
        <div className="orbital-panel flex items-center gap-2 px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => {
              playSubtleTone(480, 0.04);
              toggleSimPaused();
            }}
            aria-label={simPaused ? 'Play orbital simulation' : 'Pause orbital simulation'}
            className={`inline-flex h-6 w-6 items-center justify-center transition-colors cursor-pointer ${
              simPaused
                ? 'text-[#FFB347] hover:bg-[#FFB347]/14'
                : 'text-[#39CFFF] hover:bg-[#39CFFF]/14'
            }`}
          >
            {simPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>

          <span className="font-mono text-[11px] tabular-nums text-[#FFD166] whitespace-nowrap">
            {formatSimDateDisplay(simDateMs)}
          </span>

          <span className="text-[10px] tracking-[0.06em] uppercase text-[#C4B5FD]/72">
            · {scaleMode === 'scientific' ? (trueScaleDistances ? 'True AU' : 'Scientific') : 'Cinematic'}
          </span>

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand simulation controls' : 'Collapse simulation controls'}
            className="inline-flex h-6 w-6 items-center justify-center text-[#EAF2FF]/60 hover:text-[#39CFFF] transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>

        {!collapsed && (
          <div className="mt-1 orbital-panel overflow-hidden w-[292px]">
            <div className="h-[1px] w-full orbital-panel-accent-line opacity-65" />
            <div className="p-2.5">{renderControls(false)}</div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Sheet (`lg:hidden`) */}
      <MobileSheet
        open={mobileDrawer === 'time'}
        onClose={() => setMobileDrawer('none')}
        title="Time & Scale Controls"
        subtitle="Solar System Simulation"
        accentColor="#FFD166"
        maxHeightClass="max-h-[64dvh]"
      >
        {renderControls(true)}
      </MobileSheet>
    </>
  );
}
