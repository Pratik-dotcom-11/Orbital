import { useState } from 'react';
import { Volume2, VolumeX, Menu, X } from 'lucide-react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { playSubtleTone } from '@/src/systems/AudioSystem';

export function TopNav() {
  const mode = useOrbitalStore((s) => s.mode);
  const activePanel = useOrbitalStore((s) => s.activePanel);
  const selectedBodyId = useOrbitalStore((s) => s.selectedBodyId);
  const audioEnabled = useOrbitalStore((s) => s.audioEnabled);
  const audioMuted = useOrbitalStore((s) => s.audioMuted);
  const introVisible = useOrbitalStore((s) => s.introVisible);

  const setMode = useOrbitalStore((s) => s.setMode);
  const selectBody = useOrbitalStore((s) => s.selectBody);
  const togglePanel = useOrbitalStore((s) => s.togglePanel);
  const setActivePanel = useOrbitalStore((s) => s.setActivePanel);
  const toggleAudio = useOrbitalStore((s) => s.toggleAudio);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (introVisible) return null;

  const navItems: Array<{ label: string; active: boolean; action: () => void }> = [
    {
      label: 'Home',
      active: mode === 'solar-system' && activePanel === 'none' && !selectedBodyId,
      action: () => {
        playSubtleTone(460, 0.06);
        setActivePanel('none');
        setMode('solar-system');
        selectBody(null);
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Solar System',
      active: mode === 'solar-system' && activePanel === 'none' && Boolean(selectedBodyId),
      action: () => {
        playSubtleTone(500, 0.06);
        setActivePanel('none');
        setMode('solar-system');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Earth',
      active: mode === 'earth' && activePanel === 'none',
      action: () => {
        playSubtleTone(540, 0.06);
        setActivePanel('none');
        setMode('earth');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Nebulas',
      active: mode === 'nebulas' && activePanel === 'none',
      action: () => {
        playSubtleTone(440, 0.07);
        setActivePanel('none');
        setMode('nebulas');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Milky Way',
      active: mode === 'milky-way' && activePanel === 'none',
      action: () => {
        playSubtleTone(400, 0.07);
        setActivePanel('none');
        setMode('milky-way');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Deep Space',
      active: mode === 'deep-space' && activePanel === 'none',
      action: () => {
        playSubtleTone(380, 0.08);
        setActivePanel('none');
        setMode('deep-space');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Discoveries',
      active: activePanel === 'discoveries',
      action: () => {
        playSubtleTone(560, 0.06);
        togglePanel('discoveries');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Settings',
      active: activePanel === 'settings',
      action: () => {
        playSubtleTone(420, 0.06);
        togglePanel('settings');
        setMobileMenuOpen(false);
      },
    },
  ];

  const soundOn = audioEnabled && !audioMuted;

  return (
    <header
      className="fixed top-0 left-0 right-0 z-30 border-b border-[#EAF3FF]/10"
      style={{ backgroundColor: 'rgba(3, 4, 10, 0.82)' }}
    >
      <div className="mx-auto flex h-14 max-w-[1680px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => {
            setActivePanel('none');
            setMode('solar-system');
            selectBody(null);
          }}
          className="text-base sm:text-lg font-medium tracking-[0.26em] text-[#EAF3FF] hover:text-[#55C7FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          ORBITAL
        </button>

        <nav className="hidden lg:flex items-center gap-5 xl:gap-6" aria-label="Primary">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className={`relative py-1 text-[11px] font-medium tracking-[0.08em] uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                item.active ? 'text-[#55C7FF]' : 'text-[#EAF3FF]/72 hover:text-[#EAF3FF]'
              }`}
            >
              {item.label}
              {item.active && (
                <span className="absolute -bottom-[17px] left-0 right-0 h-[1.5px] bg-[#55C7FF]" />
              )}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleAudio}
            aria-label={soundOn ? 'Disable ambient audio' : 'Enable ambient audio'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium tracking-[0.06em] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              soundOn
                ? 'border-[#55C7FF]/55 text-[#55C7FF] bg-[#55C7FF]/10'
                : 'border-[#EAF3FF]/16 text-[#EAF3FF]/75 hover:border-[#EAF3FF]/35 hover:text-[#EAF3FF]'
            }`}
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{soundOn ? 'Sound' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex lg:hidden items-center justify-center h-8 w-8 border border-[#EAF3FF]/16 text-[#EAF3FF]/80 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          className="lg:hidden border-t border-[#EAF3FF]/10 px-4 py-2 grid grid-cols-2 gap-1"
          style={{ backgroundColor: 'rgba(8, 13, 32, 0.96)' }}
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className={`py-2.5 px-3 text-left text-xs font-medium tracking-[0.06em] uppercase border border-[#EAF3FF]/8 ${
                item.active ? 'text-[#55C7FF] border-[#55C7FF]/45 bg-[#55C7FF]/10' : 'text-[#EAF3FF]/80'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
