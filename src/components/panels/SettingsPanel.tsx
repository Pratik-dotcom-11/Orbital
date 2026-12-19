import { motion, AnimatePresence } from 'framer-motion';
import { X, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useOrbitalStore, type QualityLevel, type UnitSystem } from '@/src/store/useOrbitalStore';
import { playSubtleTone } from '@/src/systems/AudioSystem';

const QUALITY_OPTIONS: Array<{ id: QualityLevel; label: string; hint: string }> = [
  { id: 'cinematic', label: 'Cinematic', hint: 'Maximum relief detail, 8-step parallax, 3 gas veils' },
  { id: 'high', label: 'High', hint: 'Detailed clouds, 6-step parallax, rich starfield' },
  { id: 'balanced', label: 'Balanced', hint: 'Optimized rendering for laptops and tablets' },
  { id: 'performance', label: 'Performance', hint: 'Reduced shader steps and lighter geometry' },
];

export function SettingsPanel() {
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const quality = useOrbitalStore((s) => s.quality);
  const unitSystem = useOrbitalStore((s) => s.unitSystem);
  const showOrbits = useOrbitalStore((s) => s.showOrbits);
  const showLabels = useOrbitalStore((s) => s.showLabels);
  const showMinorBodies = useOrbitalStore((s) => s.showMinorBodies);
  const parallaxEnabled = useOrbitalStore((s) => s.parallaxEnabled);
  const audioEnabled = useOrbitalStore((s) => s.audioEnabled);
  const audioMuted = useOrbitalStore((s) => s.audioMuted);
  const audioVolume = useOrbitalStore((s) => s.audioVolume);

  const setActivePanel = useOrbitalStore((s) => s.setActivePanel);
  const setQuality = useOrbitalStore((s) => s.setQuality);
  const setUnitSystem = useOrbitalStore((s) => s.setUnitSystem);
  const setShowOrbits = useOrbitalStore((s) => s.setShowOrbits);
  const setShowLabels = useOrbitalStore((s) => s.setShowLabels);
  const setShowMinorBodies = useOrbitalStore((s) => s.setShowMinorBodies);
  const setParallaxEnabled = useOrbitalStore((s) => s.setParallaxEnabled);
  const toggleAudio = useOrbitalStore((s) => s.toggleAudio);
  const setAudioMuted = useOrbitalStore((s) => s.setAudioMuted);
  const setAudioVolume = useOrbitalStore((s) => s.setAudioVolume);
  const replayIntro = useOrbitalStore((s) => s.replayIntro);

  return (
    <AnimatePresence>
      {activePanel === 'settings' && (
        <motion.aside
          key="settings-panel"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="fixed top-[68px] right-4 sm:right-6 z-30 w-[calc(100vw-2rem)] sm:w-[330px] max-h-[calc(100vh-10rem)] overflow-y-auto orbital-scroll border border-[#EAF3FF]/14 p-5"
          style={{ backgroundColor: 'rgba(8, 13, 32, 0.94)' }}
          aria-label="Simulation settings"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-medium tracking-[0.04em] text-[#EAF3FF]" style={{ fontFamily: 'var(--font-display)' }}>
                Settings
              </h2>
              <p className="mt-1 text-xs text-[#EAF3FF]/58">
                Quality, astronomical units, display layers, and audio.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel('none')}
              aria-label="Close settings panel"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#EAF3FF]/60 hover:text-[#EAF3FF] hover:bg-[#EAF3FF]/8 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 border-t border-[#EAF3FF]/10 pt-4">
            <div className="text-xs font-medium text-[#EAF3FF]/82">Rendering Quality</div>
            <div className="mt-2 grid grid-cols-2 gap-1 bg-[#03040A]/70 p-1 border border-[#EAF3FF]/10">
              {QUALITY_OPTIONS.map((opt) => {
                const isActive =
                  quality === opt.id ||
                  (quality === 'medium' && opt.id === 'balanced') ||
                  (quality === 'low' && opt.id === 'performance');
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      playSubtleTone(520, 0.05);
                      setQuality(opt.id);
                    }}
                    className={`py-1.5 text-xs font-medium cursor-pointer ${
                      isActive ? 'bg-[#55C7FF]/20 text-[#55C7FF]' : 'text-[#EAF3FF]/65 hover:text-[#EAF3FF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-[#EAF3FF]/48">
              {QUALITY_OPTIONS.find(
                (q) =>
                  q.id === quality ||
                  (quality === 'medium' && q.id === 'balanced') ||
                  (quality === 'low' && q.id === 'performance'),
              )?.hint}
            </p>
          </div>

          <div className="mt-4 border-t border-[#EAF3FF]/10 pt-4">
            <div className="text-xs font-medium text-[#EAF3FF]/82">Astronomical Units</div>
            <div className="mt-2 grid grid-cols-3 gap-1 bg-[#03040A]/70 p-1 border border-[#EAF3FF]/10">
              {([['metric', 'Metric'], ['imperial', 'Imperial'], ['au', 'AU']] as Array<[UnitSystem, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setUnitSystem(id)}
                  className={`py-1.5 text-xs font-medium cursor-pointer ${
                    unitSystem === id ? 'bg-[#55C7FF]/20 text-[#55C7FF]' : 'text-[#EAF3FF]/65 hover:text-[#EAF3FF]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-[#EAF3FF]/10 pt-4 space-y-2.5">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs text-[#EAF3FF]/82">Show Orbital Paths</span>
              <input type="checkbox" checked={showOrbits} onChange={(e) => setShowOrbits(e.target.checked)} className="h-4 w-4 accent-[#55C7FF] cursor-pointer" />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs text-[#EAF3FF]/82">Show 3D Labels</span>
              <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} className="h-4 w-4 accent-[#55C7FF] cursor-pointer" />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs text-[#EAF3FF]/82">Dwarf Planets, Kuiper &amp; Halley</span>
              <input type="checkbox" checked={showMinorBodies} onChange={(e) => setShowMinorBodies(e.target.checked)} className="h-4 w-4 accent-[#55C7FF] cursor-pointer" />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs text-[#EAF3FF]/82">Cursor Parallax</span>
              <input type="checkbox" checked={parallaxEnabled} onChange={(e) => setParallaxEnabled(e.target.checked)} className="h-4 w-4 accent-[#55C7FF] cursor-pointer" />
            </label>
          </div>

          <div className="mt-4 border-t border-[#EAF3FF]/10 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#EAF3FF]/82">Ambient Space Audio</span>
              <button
                type="button"
                onClick={toggleAudio}
                className={`px-3 py-1 text-[11px] font-medium border cursor-pointer ${
                  audioEnabled ? 'border-[#55C7FF]/60 text-[#55C7FF] bg-[#55C7FF]/10' : 'border-[#EAF3FF]/18 text-[#EAF3FF]/65'
                }`}
              >
                {audioEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={!audioEnabled}
                onClick={() => setAudioMuted(!audioMuted)}
                aria-label={audioMuted ? 'Unmute audio' : 'Mute audio'}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[#EAF3FF]/14 text-[#EAF3FF]/75 disabled:opacity-35 cursor-pointer"
              >
                {audioMuted || !audioEnabled ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={audioVolume}
                onChange={(e) => setAudioVolume(Number(e.target.value))}
                disabled={!audioEnabled}
                aria-label="Ambient volume"
                className="orbital-slider flex-1 disabled:opacity-40"
              />
              <span className="w-8 text-right text-[11px] font-mono tabular-nums text-[#EAF3FF]/60">
                {Math.round(audioVolume * 100)}%
              </span>
            </div>
          </div>

          <div className="mt-4 border-t border-[#EAF3FF]/10 pt-4">
            <div className="text-xs font-medium text-[#EAF3FF]/82 mb-2">Keyboard Shortcuts</div>
            <div className="grid grid-cols-2 gap-y-1 text-[11px] text-[#EAF3FF]/58">
              <span>1–8 · Mercury–Neptune</span>
              <span className="text-right font-mono">E · Earth Globe</span>
              <span>P · Play/Pause time</span>
              <span className="text-right font-mono">R · Reset view</span>
              <span>Space · Cinematic</span>
              <span className="text-right font-mono">H · Toggle dock</span>
            </div>
          </div>

          <div className="mt-4 border-t border-[#EAF3FF]/10 pt-4">
            <button
              type="button"
              onClick={replayIntro}
              className="flex w-full items-center justify-center gap-2 py-2.5 text-xs font-medium text-[#EAF3FF]/78 border border-[#EAF3FF]/18 hover:border-[#55C7FF]/55 hover:text-[#55C7FF] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay Intro Sequence
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
