import { motion, AnimatePresence } from 'framer-motion';
import { X, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useOrbitalStore, type QualityLevel, type UnitSystem } from '@/src/store/useOrbitalStore';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import { MobileSheet } from '@/src/components/navigation/MobileSheet';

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

  const renderSettingsBody = (isMobile: boolean) => (
    <>
      <div className={isMobile ? '' : 'mt-5 border-t border-[#8057FF]/22 pt-4'}>
        <div className="text-xs font-medium text-[#39CFFF]">Rendering Quality</div>
        <div className="mt-2 grid grid-cols-2 gap-1 bg-[#03040B]/70 p-1 border border-[#8057FF]/22">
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
                className={`${isMobile ? 'py-2.5 min-h-[40px]' : 'py-1.5'} text-xs font-medium cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[#8057FF]/28 text-[#39CFFF]'
                    : 'text-[#EAF2FF]/68 hover:text-[#C4B5FD]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[11px] text-[#EAF2FF]/52">
          {QUALITY_OPTIONS.find(
            (q) =>
              q.id === quality ||
              (quality === 'medium' && q.id === 'balanced') ||
              (quality === 'low' && q.id === 'performance'),
          )?.hint}
        </p>
      </div>

      <div className="mt-4 border-t border-[#8057FF]/22 pt-4">
        <div className="text-xs font-medium text-[#39CFFF]">Astronomical Units</div>
        <div className="mt-2 grid grid-cols-3 gap-1 bg-[#03040B]/70 p-1 border border-[#8057FF]/22">
          {([['metric', 'Metric'], ['imperial', 'Imperial'], ['au', 'AU']] as Array<[UnitSystem, string]>).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setUnitSystem(id)}
              className={`${isMobile ? 'py-2.5 min-h-[40px]' : 'py-1.5'} text-xs font-medium cursor-pointer transition-colors ${
                unitSystem === id
                  ? 'bg-[#39CFFF]/22 text-[#39CFFF]'
                  : 'text-[#EAF2FF]/68 hover:text-[#C4B5FD]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={`mt-4 border-t border-[#8057FF]/22 pt-4 ${isMobile ? 'space-y-1.5' : 'space-y-2.5'}`}>
        <label className={`flex items-center justify-between gap-3 cursor-pointer ${isMobile ? 'py-2 min-h-[42px]' : ''}`}>
          <span className="text-xs text-[#EAF2FF]/85">Show Orbital Paths</span>
          <input type="checkbox" checked={showOrbits} onChange={(e) => setShowOrbits(e.target.checked)} className="h-4 w-4 accent-[#39CFFF] cursor-pointer" />
        </label>
        <label className={`flex items-center justify-between gap-3 cursor-pointer ${isMobile ? 'py-2 min-h-[42px]' : ''}`}>
          <span className="text-xs text-[#EAF2FF]/85">Show 3D Labels</span>
          <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} className="h-4 w-4 accent-[#A855F7] cursor-pointer" />
        </label>
        <label className={`flex items-center justify-between gap-3 cursor-pointer ${isMobile ? 'py-2 min-h-[42px]' : ''}`}>
          <span className="text-xs text-[#EAF2FF]/85">Dwarf Planets, Kuiper &amp; Halley</span>
          <input type="checkbox" checked={showMinorBodies} onChange={(e) => setShowMinorBodies(e.target.checked)} className="h-4 w-4 accent-[#38D9C8] cursor-pointer" />
        </label>
        <label className={`flex items-center justify-between gap-3 cursor-pointer ${isMobile ? 'py-2 min-h-[42px]' : ''}`}>
          <span className="text-xs text-[#EAF2FF]/85">Cursor Parallax</span>
          <input type="checkbox" checked={parallaxEnabled} onChange={(e) => setParallaxEnabled(e.target.checked)} className="h-4 w-4 accent-[#EC4899] cursor-pointer" />
        </label>
      </div>

      <div className="mt-4 border-t border-[#8057FF]/22 pt-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#39CFFF]">Ambient Space Audio</span>
          <button
            type="button"
            onClick={toggleAudio}
            className={`px-3 ${isMobile ? 'py-2 min-h-[38px] rounded-md' : 'py-1'} text-[11px] font-medium border cursor-pointer transition-colors ${
              audioEnabled
                ? 'border-[#38D9C8]/65 text-[#38D9C8] bg-[#38D9C8]/14'
                : 'border-[#EAF2FF]/18 text-[#EAF2FF]/68 hover:border-[#8057FF]/50'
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
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center orbital-btn text-[#EAF2FF]/80 disabled:opacity-35 cursor-pointer"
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
          <span className="w-8 text-right text-[11px] font-mono tabular-nums text-[#39CFFF]">
            {Math.round(audioVolume * 100)}%
          </span>
        </div>
      </div>

      {!isMobile && (
        <div className="mt-4 border-t border-[#8057FF]/22 pt-4">
          <div className="text-xs font-medium text-[#C4B5FD] mb-2">Keyboard Shortcuts</div>
          <div className="grid grid-cols-2 gap-y-1 text-[11px] text-[#EAF2FF]/62">
            <span>1–8 · Mercury–Neptune</span>
            <span className="text-right font-mono text-[#38D9C8]">E · Earth Globe</span>
            <span>P · Play/Pause time</span>
            <span className="text-right font-mono text-[#39CFFF]">R · Reset view</span>
            <span>Space · Cinematic</span>
            <span className="text-right font-mono text-[#A855F7]">H · Toggle dock</span>
          </div>
        </div>
      )}

      <div className="mt-4 border-t border-[#8057FF]/22 pt-4">
        <button
          type="button"
          onClick={replayIntro}
          className={`flex w-full items-center justify-center gap-2 ${
            isMobile ? 'min-h-[44px] rounded-md' : 'py-2.5'
          } text-xs font-medium text-[#EAF2FF]/86 hover:text-[#39CFFF] orbital-btn cursor-pointer`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Replay Intro Sequence
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Settings Panel (100% preserved) */}
      <AnimatePresence>
        {activePanel === 'settings' && (
          <motion.aside
            key="settings-panel"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="hidden lg:block fixed top-[68px] right-6 z-30 w-[330px] max-h-[calc(100vh-10rem)] overflow-y-auto orbital-scroll orbital-panel"
            aria-label="Simulation settings"
          >
            <div className="sticky top-0 z-10 h-[1.5px] w-full orbital-panel-accent-line opacity-80" />
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-medium tracking-[0.04em] text-[#EAF2FF]" style={{ fontFamily: 'var(--font-display)' }}>
                    Settings
                  </h2>
                  <p className="mt-1 text-xs text-[#C4B5FD]/68">
                    Quality, astronomical units, display layers, and audio.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePanel('none')}
                  aria-label="Close settings panel"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#EAF2FF]/65 hover:text-[#39CFFF] hover:bg-[#39CFFF]/10 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderSettingsBody(false)}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile Settings Bottom Sheet (`lg:hidden`) */}
      <MobileSheet
        open={activePanel === 'settings'}
        onClose={() => setActivePanel('none')}
        title="Settings"
        subtitle="Quality, Units & Audio"
        accentColor="#8057FF"
        maxHeightClass="max-h-[78dvh]"
      >
        {renderSettingsBody(true)}
      </MobileSheet>
    </>
  );
}
