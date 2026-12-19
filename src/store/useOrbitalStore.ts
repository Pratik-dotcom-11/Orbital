import { create } from 'zustand';

export type ExplorationMode = 'universe' | 'deep-space';
export type QualityLevel = 'high' | 'medium' | 'low';
export type ActivePanel = 'none' | 'planets' | 'discover' | 'settings';

export interface CameraCommand {
  type: 'focus-body' | 'reset' | 'zoom-in' | 'zoom-out' | 'focus-region';
  targetId?: string;
  nonce: number;
}

interface StoredPrefs {
  quality: QualityLevel;
  showOrbits: boolean;
  parallaxEnabled: boolean;
  audioVolume: number;
}

const PREFS_KEY = 'orbital_prefs_v1';

function loadPrefs(): Partial<StoredPrefs> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<StoredPrefs>;
  } catch {
    return {};
  }
}

function savePrefs(prefs: StoredPrefs) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

const initialPrefs = loadPrefs();
const isNarrow = typeof window !== 'undefined' && window.innerWidth < 768;

interface OrbitalState {
  // Navigation & exploration state
  mode: ExplorationMode;
  selectedBodyId: string | null;
  hoveredBodyId: string | null;
  activeRegionId: string;
  activePanel: ActivePanel;
  dockCollapsed: boolean;
  cinematicMode: boolean;

  // Intro state
  introVisible: boolean;
  introProgress: number;
  sceneReady: boolean;

  // Visual / performance settings
  quality: QualityLevel;
  showOrbits: boolean;
  parallaxEnabled: boolean;

  // Audio state (always disabled by default per specification)
  audioEnabled: boolean;
  audioMuted: boolean;
  audioVolume: number;

  // Camera imperative command trigger
  cameraCommand: CameraCommand | null;

  // Dynamic body world positions shared between R3F and camera without triggering React re-renders
  // Stored outside store as a mutable map for 60fps safety, see utils/bodyPositions.ts

  // Actions
  setMode: (mode: ExplorationMode) => void;
  selectBody: (id: string | null) => void;
  setHoveredBody: (id: string | null) => void;
  setActiveRegion: (id: string) => void;
  setActivePanel: (panel: ActivePanel) => void;
  togglePanel: (panel: ActivePanel) => void;
  setDockCollapsed: (collapsed: boolean) => void;
  toggleCinematicMode: () => void;
  setCinematicMode: (enabled: boolean) => void;

  setIntroProgress: (progress: number) => void;
  setSceneReady: (ready: boolean) => void;
  dismissIntro: () => void;
  replayIntro: () => void;

  setQuality: (quality: QualityLevel) => void;
  setShowOrbits: (show: boolean) => void;
  setParallaxEnabled: (enabled: boolean) => void;

  toggleAudio: () => void;
  setAudioMuted: (muted: boolean) => void;
  setAudioVolume: (volume: number) => void;

  triggerCamera: (command: Omit<CameraCommand, 'nonce'>) => void;
  clearCameraCommand: () => void;
}

export const useOrbitalStore = create<OrbitalState>((set, get) => ({
  mode: 'universe',
  selectedBodyId: null,
  hoveredBodyId: null,
  activeRegionId: 'andromeda',
  activePanel: 'none',
  dockCollapsed: false,
  cinematicMode: false,

  introVisible: true,
  introProgress: 0,
  sceneReady: false,

  quality: initialPrefs.quality ?? (isNarrow ? 'medium' : 'high'),
  showOrbits: initialPrefs.showOrbits ?? true,
  parallaxEnabled: initialPrefs.parallaxEnabled ?? true,

  audioEnabled: false,
  audioMuted: false,
  audioVolume: initialPrefs.audioVolume ?? 0.38,

  cameraCommand: null,

  setMode: (mode) =>
    set({
      mode,
      selectedBodyId: null,
      hoveredBodyId: null,
      cinematicMode: false,
      cameraCommand: {
        type: mode === 'deep-space' ? 'focus-region' : 'reset',
        targetId: mode === 'deep-space' ? get().activeRegionId : undefined,
        nonce: Date.now() + Math.random(),
      },
    }),

  selectBody: (id) =>
    set((state) => {
      if (id === null) {
        return {
          selectedBodyId: null,
          cameraCommand: { type: 'reset', nonce: Date.now() + Math.random() },
        };
      }
      return {
        mode: 'universe',
        selectedBodyId: id,
        activePanel: state.activePanel === 'planets' ? 'none' : state.activePanel,
        cinematicMode: false,
        cameraCommand: { type: 'focus-body', targetId: id, nonce: Date.now() + Math.random() },
      };
    }),

  setHoveredBody: (id) => set({ hoveredBodyId: id }),

  setActiveRegion: (id) =>
    set({
      mode: 'deep-space',
      activeRegionId: id,
      selectedBodyId: null,
      cinematicMode: false,
      cameraCommand: { type: 'focus-region', targetId: id, nonce: Date.now() + Math.random() },
    }),

  setActivePanel: (panel) => set({ activePanel: panel }),

  togglePanel: (panel) =>
    set((state) => ({
      activePanel: state.activePanel === panel ? 'none' : panel,
    })),

  setDockCollapsed: (collapsed) => set({ dockCollapsed: collapsed }),

  toggleCinematicMode: () =>
    set((state) => ({
      cinematicMode: !state.cinematicMode,
    })),

  setCinematicMode: (enabled) => set({ cinematicMode: enabled }),

  setIntroProgress: (progress) => set({ introProgress: progress }),
  setSceneReady: (ready) => set({ sceneReady: ready }),
  dismissIntro: () => set({ introVisible: false }),
  replayIntro: () =>
    set({
      introVisible: true,
      introProgress: 0,
      selectedBodyId: null,
      mode: 'universe',
      activePanel: 'none',
      cinematicMode: false,
      cameraCommand: { type: 'reset', nonce: Date.now() + Math.random() },
    }),

  setQuality: (quality) => {
    const s = get();
    savePrefs({
      quality,
      showOrbits: s.showOrbits,
      parallaxEnabled: s.parallaxEnabled,
      audioVolume: s.audioVolume,
    });
    set({ quality });
  },

  setShowOrbits: (showOrbits) => {
    const s = get();
    savePrefs({
      quality: s.quality,
      showOrbits,
      parallaxEnabled: s.parallaxEnabled,
      audioVolume: s.audioVolume,
    });
    set({ showOrbits });
  },

  setParallaxEnabled: (parallaxEnabled) => {
    const s = get();
    savePrefs({
      quality: s.quality,
      showOrbits: s.showOrbits,
      parallaxEnabled,
      audioVolume: s.audioVolume,
    });
    set({ parallaxEnabled });
  },

  toggleAudio: () =>
    set((state) => ({
      audioEnabled: !state.audioEnabled,
      audioMuted: state.audioEnabled ? state.audioMuted : false,
    })),

  setAudioMuted: (audioMuted) => set({ audioMuted }),

  setAudioVolume: (audioVolume) => {
    const clamped = Math.max(0, Math.min(1, audioVolume));
    const s = get();
    savePrefs({
      quality: s.quality,
      showOrbits: s.showOrbits,
      parallaxEnabled: s.parallaxEnabled,
      audioVolume: clamped,
    });
    set({ audioVolume: clamped });
  },

  triggerCamera: (command) =>
    set({
      cameraCommand: { ...command, nonce: Date.now() + Math.random() },
    }),

  clearCameraCommand: () => set({ cameraCommand: null }),
}));
