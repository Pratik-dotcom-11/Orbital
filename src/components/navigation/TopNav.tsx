import { useEffect, useState } from 'react';
import { Volume2, VolumeX, Menu, X, Search, Maximize2, Minimize2 } from 'lucide-react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { resetHomeScrollImmediate, subscribeHomeScroll } from '@/src/utils/homeScrollState';
import { resetCreatorScrollImmediate, subscribeCreatorScroll } from '@/src/utils/creatorScrollState';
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
  const setMobileDrawer = useOrbitalStore((s) => s.setMobileDrawer);
  const toggleAudio = useOrbitalStore((s) => s.toggleAudio);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [homeScrolled, setHomeScrolled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  useEffect(() => {
    if (mode !== 'home' && mode !== 'creator') {
      setHomeScrolled(false);
      return;
    }
    const sub = mode === 'home' ? subscribeHomeScroll : subscribeCreatorScroll;
    return sub((p) => {
      const next = p > 0.04;
      setHomeScrolled((prev) => (prev === next ? prev : next));
    });
  }, [mode]);

  const handleToggleFullscreen = () => {
    playSubtleTone(480, 0.05);
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    try {
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        const exitPromise = document.exitFullscreen?.() ?? doc.webkitExitFullscreen?.();
        if (exitPromise && typeof exitPromise.catch === 'function') {
          exitPromise.catch(() => {});
        }
      } else {
        const requestPromise = root.requestFullscreen?.() ?? root.webkitRequestFullscreen?.();
        if (requestPromise && typeof requestPromise.catch === 'function') {
          requestPromise.catch(() => {});
        }
      }
    } catch {
      // Ignore fullscreen rejections (e.g., restricted iframe or unsupported browser)
    }
  };

  if (introVisible) return null;

  const navItems: Array<{ label: string; hint: string; active: boolean; action: () => void }> = [
    {
      label: 'Home',
      hint: 'Cinematic journey',
      active: mode === 'home' && activePanel === 'none',
      action: () => {
        playSubtleTone(460, 0.06);
        setActivePanel('none');
        setMode('home');
        resetHomeScrollImmediate();
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Solar System',
      hint: 'Planets & orbits',
      active: mode === 'solar-system' && activePanel === 'none',
      action: () => {
        playSubtleTone(500, 0.06);
        setActivePanel('none');
        setMode('solar-system');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Earth',
      hint: '3D terrain globe',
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
      hint: '8 Hubble/JWST clouds',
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
      hint: 'Barred spiral galaxy',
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
      hint: 'Black hole & beyond',
      active: mode === 'deep-space' && activePanel === 'none',
      action: () => {
        playSubtleTone(380, 0.08);
        setActivePanel('none');
        setMode('deep-space');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Creator',
      hint: 'Mind behind ORBITAL',
      active: mode === 'creator' && activePanel === 'none',
      action: () => {
        playSubtleTone(540, 0.07);
        setActivePanel('none');
        setMode('creator');
        resetCreatorScrollImmediate();
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Discoveries',
      hint: 'Search all objects',
      active: activePanel === 'discoveries',
      action: () => {
        playSubtleTone(560, 0.06);
        togglePanel('discoveries');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Settings',
      hint: 'Quality & audio',
      active: activePanel === 'settings',
      action: () => {
        playSubtleTone(420, 0.06);
        togglePanel('settings');
        setMobileMenuOpen(false);
      },
    },
  ];

  const soundOn = audioEnabled && !audioMuted;

  const isTransparentHero =
    (mode === 'home' || mode === 'creator') &&
    !homeScrolled &&
    !mobileMenuOpen &&
    activePanel === 'none';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-30 transition-all duration-300 ${
        isTransparentHero
          ? 'border-b border-transparent'
          : 'border-b border-[#8057FF]/22'
      }`}
      style={{
        background: isTransparentHero
          ? 'linear-gradient(180deg, rgba(3, 4, 11, 0.55) 0%, rgba(3, 4, 11, 0) 100%)'
          : 'linear-gradient(180deg, rgba(16, 43, 85, 0.34) 0%, rgba(5, 8, 22, 0.90) 100%)',
      }}
    >
      <div className="mx-auto flex h-14 max-w-[1680px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => {
            setActivePanel('none');
            setMode('home');
            resetHomeScrollImmediate();
            setMobileMenuOpen(false);
          }}
          className="inline-flex items-center gap-2 text-base sm:text-lg font-medium tracking-[0.26em] text-[#EAF2FF] hover:text-[#39CFFF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full shrink-0"
            style={{
              background: 'linear-gradient(135deg, #39CFFF, #8057FF 55%, #EC4899)',
              boxShadow: '0 0 8px rgba(57, 207, 255, 0.55)',
            }}
            aria-hidden="true"
          />
          ORBITAL
        </button>

        <nav className="hidden lg:flex items-center gap-3.5 xl:gap-5" aria-label="Primary">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className={`relative py-1 text-[11px] font-medium tracking-[0.08em] uppercase transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                item.active
                  ? 'text-[#39CFFF]'
                  : 'text-[#EAF2FF]/76 hover:text-[#C4B5FD]'
              }`}
            >
              {item.label}
              {item.active && (
                <span
                  className="absolute -bottom-[17px] left-0 right-0 h-[2px]"
                  style={{
                    background: 'linear-gradient(90deg, #39CFFF 0%, #8057FF 75%, #EC4899 100%)',
                    boxShadow: '0 0 10px rgba(57, 207, 255, 0.48)',
                  }}
                />
              )}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSubtleTone(540, 0.05);
              togglePanel('discoveries');
              setMobileMenuOpen(false);
            }}
            aria-label="Search astronomical catalog"
            className={`inline-flex lg:hidden items-center justify-center h-8 w-8 border cursor-pointer transition-colors ${
              activePanel === 'discoveries'
                ? 'border-[#39CFFF]/65 text-[#39CFFF] bg-[#39CFFF]/14'
                : 'orbital-btn text-[#EAF2FF]/82'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleAudio}
            aria-label={soundOn ? 'Disable ambient audio' : 'Enable ambient audio'}
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-[11px] font-medium tracking-[0.06em] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer border ${
              soundOn
                ? 'border-[#38D9C8]/65 text-[#38D9C8] bg-[#38D9C8]/12'
                : 'orbital-btn text-[#EAF2FF]/80'
            }`}
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{soundOn ? 'Sound' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            aria-pressed={isFullscreen}
            className={`inline-flex items-center justify-center h-8 w-8 transition-all duration-200 shrink-0 cursor-pointer border ${
              isFullscreen
                ? 'border-[#39CFFF]/65 text-[#39CFFF] bg-[#39CFFF]/14'
                : 'orbital-btn text-[#EAF2FF]/80 hover:text-[#39CFFF]'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileDrawer('none');
              setMobileMenuOpen((v) => !v);
            }}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className={`inline-flex lg:hidden items-center justify-center h-8 w-8 border cursor-pointer ${
              mobileMenuOpen
                ? 'border-[#39CFFF]/65 text-[#39CFFF] bg-[#39CFFF]/14'
                : 'orbital-btn text-[#EAF2FF]/85'
            }`}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <div
        className={`h-[1px] w-full orbital-panel-accent-line pointer-events-none transition-opacity duration-300 ${
          isTransparentHero ? 'opacity-0' : 'opacity-65'
        }`}
      />

      {mobileMenuOpen && (
        <nav
          className="lg:hidden border-t border-[#8057FF]/28 px-4 py-3 grid grid-cols-2 gap-2 shadow-[0_18px_40px_rgba(2,3,12,0.82)]"
          style={{
            background:
              'linear-gradient(180deg, rgba(10, 16, 38, 0.98) 0%, rgba(4, 6, 18, 0.99) 100%)',
          }}
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className={`${item.label === 'Creator' ? 'col-span-2' : ''} min-h-[54px] py-2.5 px-3 text-left rounded-md border transition-all flex items-center justify-between gap-2 ${
                item.active
                  ? 'text-[#39CFFF] border-[#39CFFF]/60 bg-gradient-to-r from-[#39CFFF]/16 to-[#8057FF]/18'
                  : 'text-[#EAF2FF]/86 border-[#EAF2FF]/12 bg-[#070B1C]/72 hover:border-[#8057FF]/45 hover:text-[#C4B5FD]'
              }`}
            >
              <span className="min-w-0">
                <span className="block text-[11px] font-medium tracking-[0.08em] uppercase truncate">
                  {item.label}
                </span>
                <span className="block text-[10px] text-[#EAF2FF]/48 truncate mt-0.5">
                  {item.hint}
                </span>
              </span>
              {item.active && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#39CFFF] shrink-0" aria-hidden="true" />
              )}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
