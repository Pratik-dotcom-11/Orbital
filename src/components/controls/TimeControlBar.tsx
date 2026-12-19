import { useState } from 'react';
import { Play, Pause, RotateCcw, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { formatSimDate, formatSimDateDisplay } from '@/src/utils/orbitalMechanics';
import { playSubtleTone } from '@/src/systems/AudioSystem';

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

  const setScaleMode = useOrbitalStore((s) => s.setScaleMode);
  const setTrueScaleDistances = useOrbitalStore((s) => s.setTrueScaleDistances);
  const toggleSimPaused = useOrbitalStore((s) => s.toggleSimPaused);
  const setSimSpeed = useOrbitalStore((s) => s.setSimSpeed);
  const setSimDateMs = useOrbitalStore((s) => s.setSimDateMs);
  const resetSimDate = useOrbitalStore((s) => s.resetSimDate);

  const [collapsed, setCollapsed] = useState(false);

  if (introVisible || mode !== 'solar-system') return null;

  return (
    <div className="fixed top-[68px] left-4 sm:left-6 z-20 flex flex-col items-start max-w-[calc(100vw-2rem)]">
      <div
        className="flex items-center gap-2 border border-[#EAF3FF]/14 px-2.5 py-1.5"
        style={{ backgroundColor: 'rgba(8, 13, 32, 0.88)' }}
      >
        <button
          type="button"
          onClick={() => {
            playSubtleTone(480, 0.04);
            toggleSimPaused();
          }}
          aria-label={simPaused ? 'Play orbital simulation' : 'Pause orbital simulation'}
          className="inline-flex h-6 w-6 items-center justify-center text-[#55C7FF] hover:bg-[#55C7FF]/12 cursor-pointer"
        >
          {simPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        </button>

        <span className="font-mono text-[11px] tabular-nums text-[#EAF3FF] whitespace-nowrap">
          {formatSimDateDisplay(simDateMs)}
        </span>

        <span className="text-[10px] tracking-[0.06em] uppercase text-[#EAF3FF]/45 hidden sm:inline">
          · {scaleMode === 'scientific' ? (trueScaleDistances ? 'True AU' : 'Scientific') : 'Cinematic'}
        </span>

        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? 'Expand simulation controls' : 'Collapse simulation controls'}
          className="inline-flex h-6 w-6 items-center justify-center text-[#EAF3FF]/55 hover:text-[#EAF3FF] cursor-pointer"
        >
          {collapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
        </button>
      </div>

      {!collapsed && (
        <div
          className="mt-1 border border-[#EAF3FF]/14 p-2.5 space-y-2 w-[268px] sm:w-[292px]"
          style={{ backgroundColor: 'rgba(8, 13, 32, 0.90)' }}
        >
          {/* Mode Switcher: Cinematic vs Scientific */}
          <div className="grid grid-cols-2 gap-1 bg-[#03040A]/75 p-0.5 border border-[#EAF3FF]/10">
            <button
              type="button"
              onClick={() => setScaleMode('cinematic')}
              className={`py-1 text-[10px] font-medium uppercase tracking-[0.06em] cursor-pointer ${
                scaleMode === 'cinematic' ? 'bg-[#55C7FF]/20 text-[#55C7FF]' : 'text-[#EAF3FF]/60 hover:text-[#EAF3FF]'
              }`}
            >
              Cinematic
            </button>
            <button
              type="button"
              onClick={() => setScaleMode('scientific')}
              className={`py-1 text-[10px] font-medium uppercase tracking-[0.06em] cursor-pointer ${
                scaleMode === 'scientific' ? 'bg-[#55C7FF]/20 text-[#55C7FF]' : 'text-[#EAF3FF]/60 hover:text-[#EAF3FF]'
              }`}
            >
              Scientific
            </button>
          </div>

          {scaleMode === 'scientific' && (
            <label className="flex items-center justify-between gap-2 text-[11px] text-[#EAF3FF]/78 cursor-pointer px-0.5">
              <span>True Linear AU Distances</span>
              <input
                type="checkbox"
                checked={trueScaleDistances}
                onChange={(e) => setTrueScaleDistances(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#55C7FF] cursor-pointer"
              />
            </label>
          )}

          {/* Simulation Speed Presets */}
          <div className="flex items-center justify-between gap-1">
            {SPEED_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setSimSpeed(p.value)}
                className={`flex-1 py-1 text-[10px] font-mono cursor-pointer border ${
                  simSpeedDaysPerSec === p.value
                    ? 'border-[#55C7FF]/55 bg-[#55C7FF]/15 text-[#55C7FF]'
                    : 'border-[#EAF3FF]/10 text-[#EAF3FF]/62 hover:text-[#EAF3FF]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Date Selector & Reset */}
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 flex items-center border border-[#EAF3FF]/14 bg-[#03040A]/75 px-2 h-7">
              <Calendar className="h-3 w-3 text-[#EAF3FF]/45 mr-1.5 shrink-0" />
              <input
                type="date"
                value={formatSimDate(simDateMs)}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const nextMs = Date.parse(`${e.target.value}T12:00:00Z`);
                  if (!Number.isNaN(nextMs)) setSimDateMs(nextMs, true);
                }}
                aria-label="Simulation date"
                className="w-full bg-transparent text-[11px] font-mono text-[#EAF3FF] focus:outline-none [color-scheme:dark]"
              />
            </div>
            <button
              type="button"
              onClick={resetSimDate}
              title="Reset to current date"
              aria-label="Reset simulation date"
              className="inline-flex h-7 w-7 items-center justify-center border border-[#EAF3FF]/14 text-[#EAF3FF]/72 hover:text-[#55C7FF] hover:border-[#55C7FF]/50 cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>

          <div className="text-[10px] leading-snug text-[#EAF3FF]/48">
            Approximate J2000 Keplerian simulation
            {!trueScaleDistances ? ' · Distances & sizes visually compressed' : ' · Linear AU spacing (planets enlarged slightly)'}
          </div>
        </div>
      )}
    </div>
  );
}
