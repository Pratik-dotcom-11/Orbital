import { create } from 'zustand';
import type { VisualizationScaleMode } from '@/src/utils/orbitalMechanics';
import type { NebulaFilterMode } from '@/src/data/nebulaData';
import type { IdentifiedGeoPoint } from '@/src/data/earthGeographyData';
import { setLiveSimTimeMs } from '@/src/utils/simClock';
import { setLiveNebulaScrollProgress } from '@/src/utils/nebulaScrollState';

export type ExplorationMode = 'home' | 'solar-system' | 'earth' | 'nebulas' | 'milky-way' | 'deep-space' | 'creator';
export type QualityLevel = 'cinematic' | 'high' | 'balanced' | 'performance' | 'medium' | 'low';
export type ActivePanel = 'none' | 'discoveries' | 'settings';
export type MobileDrawer = 'none' | 'explorer' | 'info' | 'time' | 'layers' | 'places';
export type UnitSystem = 'metric' | 'imperial' | 'au';

export interface EarthLayerState {
  day: boolean;
  nightLights: boolean;
  clouds: boolean;
  atmosphere: boolean;
  terrain: boolean;
  political: boolean;
  grid: boolean;
  elevation: boolean;
}

export interface CameraCommand {
  type:
    | 'focus-body'
    | 'reset'
    | 'zoom-in'
    | 'zoom-out'
    | 'focus-region'
    | 'focus-earth-point'
    | 'focus-custom';
  targetId?: string;
  lat?: number;
  lon?: number;
  position?: [number, number, number];
  target?: [number, number, number];
  nonce: number;
}

interface StoredPrefs {
  quality: QualityLevel;
  showOrbits: boolean;
  parallaxEnabled: boolean;
  audioVolume: number;
  unitSystem: UnitSystem;
}

const PREFS_KEY = 'orbital_prefs_v2';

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

const DEFAULT_TIME_MS = Date.now();
setLiveSimTimeMs(DEFAULT_TIME_MS);

interface OrbitalState {
  // Primary exploration environment
  mode: ExplorationMode;
  selectedBodyId: string | null;
  hoveredBodyId: string | null;
  homeSelectedObjectId: string | null;
  activeNebulaId: string;
  nebulaFilter: NebulaFilterMode;
  nebulaBrightness: number;
  nebulaStarDensity: number;
  nebulaParticleDensity: number;
  nebulaInfoVisible: boolean;
  nebulaLoading: boolean;
  nebulaExploreMode: 'guided' | 'free';
  nebulaScrollProgress: number;
  nebulaGuidedPaused: boolean;
  selectedNebulaFeatureId: string | null;
  hoveredNebulaFeatureId: string | null;
  nebulaMarkersVisible: boolean;
  activeMilkyWayRegionId: string;
  activeDeepSpaceId: string;
  activePanel: ActivePanel;
  mobileDrawer: MobileDrawer;
  dockCollapsed: boolean;
  cinematicMode: boolean;

  // Solar System scientific vs cinematic mode & time simulation
  scaleMode: VisualizationScaleMode;
  trueScaleDistances: boolean;
  showLabels: boolean;
  showMinorBodies: boolean; // dwarf planets, Kuiper belt, comet
  venusSurfaceView: boolean;
  simPaused: boolean;
  simSpeedDaysPerSec: number; // simulation rate
  simDateMs: number; // throttled UI display timestamp

  // Earth Explorer layers & selected geographic point
  earthLayers: EarthLayerState;
  selectedGeoPoint: IdentifiedGeoPoint | null;

  // Intro state
  introVisible: boolean;
  introProgress: number;
  sceneReady: boolean;

  // Preferences
  quality: QualityLevel;
  showOrbits: boolean;
  parallaxEnabled: boolean;
  unitSystem: UnitSystem;

  // Audio state (disabled by default)
  audioEnabled: boolean;
  audioMuted: boolean;
  audioVolume: number;

  // Camera command trigger
  cameraCommand: CameraCommand | null;

  // Actions
  setMode: (mode: ExplorationMode) => void;
  selectBody: (id: string | null, openEarthExplorer?: boolean) => void;
  setHoveredBody: (id: string | null) => void;
  setHomeSelectedObjectId: (id: string | null) => void;
  setActiveNebula: (id: string) => void;
  setNebulaFilter: (filter: NebulaFilterMode) => void;
  setNebulaBrightness: (value: number) => void;
  setNebulaStarDensity: (value: number) => void;
  setNebulaParticleDensity: (value: number) => void;
  setNebulaInfoVisible: (visible: boolean) => void;
  setNebulaLoading: (loading: boolean) => void;
  setNebulaExploreMode: (exploreMode: 'guided' | 'free') => void;
  setNebulaScrollProgress: (progress: number) => void;
  setNebulaGuidedPaused: (paused: boolean) => void;
  selectNebulaFeature: (featureId: string | null) => void;
  setHoveredNebulaFeature: (featureId: string | null) => void;
  setNebulaMarkersVisible: (visible: boolean) => void;
  resetNebulaExploration: () => void;
  setActiveMilkyWayRegion: (id: string) => void;
  setActiveDeepSpace: (id: string) => void;
  setActivePanel: (panel: ActivePanel) => void;
  togglePanel: (panel: ActivePanel) => void;
  setMobileDrawer: (drawer: MobileDrawer) => void;
  toggleMobileDrawer: (drawer: MobileDrawer) => void;
  setDockCollapsed: (collapsed: boolean) => void;
  toggleCinematicMode: () => void;
  setCinematicMode: (enabled: boolean) => void;

  setScaleMode: (mode: VisualizationScaleMode) => void;
  setTrueScaleDistances: (enabled: boolean) => void;
  setShowLabels: (show: boolean) => void;
  setShowMinorBodies: (show: boolean) => void;
  setVenusSurfaceView: (surface: boolean) => void;
  setSimPaused: (paused: boolean) => void;
  toggleSimPaused: () => void;
  setSimSpeed: (daysPerSec: number) => void;
  setSimDateMs: (ms: number, syncLive?: boolean) => void;
  resetSimDate: () => void;

  toggleEarthLayer: (key: keyof EarthLayerState) => void;
  setEarthLayer: (key: keyof EarthLayerState, value: boolean) => void;
  setSelectedGeoPoint: (point: IdentifiedGeoPoint | null) => void;

  setIntroProgress: (progress: number) => void;
  setSceneReady: (ready: boolean) => void;
  dismissIntro: () => void;
  replayIntro: () => void;

  setQuality: (quality: QualityLevel) => void;
  setShowOrbits: (show: boolean) => void;
  setParallaxEnabled: (enabled: boolean) => void;
  setUnitSystem: (unit: UnitSystem) => void;

  toggleAudio: () => void;
  setAudioMuted: (muted: boolean) => void;
  setAudioVolume: (volume: number) => void;

  triggerCamera: (command: Omit<CameraCommand, 'nonce'>) => void;
  clearCameraCommand: () => void;
}

const nonceNow = () => Date.now() + Math.random();

export const useOrbitalStore = create<OrbitalState>((set, get) => ({
  mode: 'home',
  selectedBodyId: null,
  hoveredBodyId: null,
  homeSelectedObjectId: null,
  activeNebulaId: 'orion-m42',
  nebulaFilter: 'visible',
  nebulaBrightness: 1.0,
  nebulaStarDensity: 1.0,
  nebulaParticleDensity: 1.0,
  nebulaInfoVisible: true,
  nebulaLoading: false,
  nebulaExploreMode: 'guided',
  nebulaScrollProgress: 0,
  nebulaGuidedPaused: false,
  selectedNebulaFeatureId: null,
  hoveredNebulaFeatureId: null,
  nebulaMarkersVisible: true,
  activeMilkyWayRegionId: 'mw-overview',
  activeDeepSpaceId: 'black-hole',
  activePanel: 'none',
  mobileDrawer: 'none',
  dockCollapsed: false,
  cinematicMode: false,

  scaleMode: 'cinematic',
  trueScaleDistances: false,
  showLabels: false,
  showMinorBodies: true,
  venusSurfaceView: false,
  simPaused: false,
  simSpeedDaysPerSec: 12,
  simDateMs: DEFAULT_TIME_MS,

  earthLayers: {
    day: true,
    nightLights: true,
    clouds: true,
    atmosphere: true,
    terrain: true,
    political: false,
    grid: false,
    elevation: false,
  },
  selectedGeoPoint: null,

  introVisible: true,
  introProgress: 0,
  sceneReady: false,

  quality: initialPrefs.quality ?? (isNarrow ? 'balanced' : 'high'),
  showOrbits: initialPrefs.showOrbits ?? true,
  parallaxEnabled: initialPrefs.parallaxEnabled ?? true,
  unitSystem: initialPrefs.unitSystem ?? 'metric',

  audioEnabled: false,
  audioMuted: false,
  audioVolume: initialPrefs.audioVolume ?? 0.36,

  cameraCommand: null,

  setMode: (mode) =>
    set({
      mode,
      selectedBodyId: null,
      hoveredBodyId: null,
      homeSelectedObjectId: null,
      cinematicMode: false,
      activePanel: 'none',
      mobileDrawer: 'none',
      cameraCommand:
        mode === 'home' || mode === 'creator'
          ? null
          : {
              type:
                mode === 'solar-system' || mode === 'earth'
                  ? 'reset'
                  : 'focus-region',
              targetId:
                mode === 'nebulas'
                  ? get().activeNebulaId
                  : mode === 'milky-way'
                    ? get().activeMilkyWayRegionId
                    : mode === 'deep-space'
                      ? get().activeDeepSpaceId
                      : undefined,
              nonce: nonceNow(),
            },
    }),

  selectBody: (id, openEarthExplorer = false) =>
    set(() => {
      if (id === null) {
        return {
          selectedBodyId: null,
          mobileDrawer: 'none',
          cameraCommand: { type: 'reset', nonce: nonceNow() },
        };
      }
      if (openEarthExplorer && id === 'earth') {
        return {
          mode: 'earth',
          selectedBodyId: 'earth',
          activePanel: 'none',
          mobileDrawer: 'none',
          cinematicMode: false,
          cameraCommand: { type: 'reset', nonce: nonceNow() },
        };
      }
      return {
        mode: 'solar-system',
        selectedBodyId: id,
        activePanel: 'none',
        mobileDrawer: 'info',
        cinematicMode: false,
        cameraCommand: { type: 'focus-body', targetId: id, nonce: nonceNow() },
      };
    }),

  setHoveredBody: (id) => set({ hoveredBodyId: id }),
  setHomeSelectedObjectId: (homeSelectedObjectId) => set({ homeSelectedObjectId }),

  setActiveNebula: (id) => {
    setLiveNebulaScrollProgress(0, false);
    set({
      mode: 'nebulas',
      activeNebulaId: id,
      selectedBodyId: null,
      cinematicMode: false,
      nebulaScrollProgress: 0,
      nebulaGuidedPaused: false,
      selectedNebulaFeatureId: null,
      hoveredNebulaFeatureId: null,
      mobileDrawer: 'none',
      cameraCommand: { type: 'focus-region', targetId: id, nonce: nonceNow() },
    });
  },

  setNebulaFilter: (nebulaFilter) => set({ nebulaFilter }),
  setNebulaBrightness: (nebulaBrightness) => set({ nebulaBrightness }),
  setNebulaStarDensity: (nebulaStarDensity) => set({ nebulaStarDensity }),
  setNebulaParticleDensity: (nebulaParticleDensity) => set({ nebulaParticleDensity }),
  setNebulaInfoVisible: (nebulaInfoVisible) => set({ nebulaInfoVisible }),
  setNebulaLoading: (nebulaLoading) => set({ nebulaLoading }),
  setNebulaExploreMode: (nebulaExploreMode) =>
    set({
      nebulaExploreMode,
      nebulaGuidedPaused: false,
    }),
  setNebulaScrollProgress: (progress) => {
    const clamped = Math.max(0, Math.min(1, progress));
    setLiveNebulaScrollProgress(clamped, true);
    set({ nebulaScrollProgress: clamped });
  },
  setNebulaGuidedPaused: (nebulaGuidedPaused) => set({ nebulaGuidedPaused }),
  selectNebulaFeature: (selectedNebulaFeatureId) => set({ selectedNebulaFeatureId }),
  setHoveredNebulaFeature: (hoveredNebulaFeatureId) => set({ hoveredNebulaFeatureId }),
  setNebulaMarkersVisible: (nebulaMarkersVisible) => set({ nebulaMarkersVisible }),
  resetNebulaExploration: () => {
    setLiveNebulaScrollProgress(0, false);
    set((s) => ({
      nebulaScrollProgress: 0,
      nebulaGuidedPaused: false,
      selectedNebulaFeatureId: null,
      hoveredNebulaFeatureId: null,
      cameraCommand: { type: 'focus-region', targetId: s.activeNebulaId, nonce: nonceNow() },
    }));
  },

  setActiveMilkyWayRegion: (id) =>
    set({
      mode: 'milky-way',
      activeMilkyWayRegionId: id,
      selectedBodyId: null,
      cinematicMode: false,
      mobileDrawer: 'none',
      cameraCommand: { type: 'focus-region', targetId: id, nonce: nonceNow() },
    }),

  setActiveDeepSpace: (id) =>
    set({
      mode: 'deep-space',
      activeDeepSpaceId: id,
      selectedBodyId: null,
      cinematicMode: false,
      mobileDrawer: 'none',
      cameraCommand: { type: 'focus-region', targetId: id, nonce: nonceNow() },
    }),

  setActivePanel: (panel) => set({ activePanel: panel, mobileDrawer: 'none' }),
  togglePanel: (panel) =>
    set((state) => ({
      activePanel: state.activePanel === panel ? 'none' : panel,
      mobileDrawer: 'none',
    })),
  setMobileDrawer: (mobileDrawer) => set({ mobileDrawer }),
  toggleMobileDrawer: (drawer) =>
    set((state) => ({
      mobileDrawer: state.mobileDrawer === drawer ? 'none' : drawer,
      activePanel: 'none',
    })),
  setDockCollapsed: (dockCollapsed) => set({ dockCollapsed }),
  toggleCinematicMode: () => set((s) => ({ cinematicMode: !s.cinematicMode })),
  setCinematicMode: (cinematicMode) => set({ cinematicMode }),

  setScaleMode: (scaleMode) =>
    set((s) => ({
      scaleMode,
      trueScaleDistances: scaleMode === 'cinematic' ? false : s.trueScaleDistances,
      cameraCommand: {
        type: s.selectedBodyId ? 'focus-body' : 'reset',
        targetId: s.selectedBodyId ?? undefined,
        nonce: nonceNow(),
      },
    })),

  setTrueScaleDistances: (trueScaleDistances) =>
    set((s) => ({
      trueScaleDistances,
      scaleMode: trueScaleDistances ? 'scientific' : s.scaleMode,
      cameraCommand: {
        type: s.selectedBodyId ? 'focus-body' : 'reset',
        targetId: s.selectedBodyId ?? undefined,
        nonce: nonceNow(),
      },
    })),

  setShowLabels: (showLabels) => set({ showLabels }),
  setShowMinorBodies: (showMinorBodies) => set({ showMinorBodies }),
  setVenusSurfaceView: (venusSurfaceView) => set({ venusSurfaceView }),

  setSimPaused: (simPaused) => set({ simPaused }),
  toggleSimPaused: () => set((s) => ({ simPaused: !s.simPaused })),
  setSimSpeed: (simSpeedDaysPerSec) => set({ simSpeedDaysPerSec }),
  setSimDateMs: (simDateMs, syncLive = true) => {
    if (syncLive) setLiveSimTimeMs(simDateMs);
    set({ simDateMs });
  },
  resetSimDate: () => {
    const now = Date.now();
    setLiveSimTimeMs(now);
    set({ simDateMs: now, simSpeedDaysPerSec: 12, simPaused: false });
  },

  toggleEarthLayer: (key) =>
    set((s) => ({
      earthLayers: { ...s.earthLayers, [key]: !s.earthLayers[key] },
    })),
  setEarthLayer: (key, value) =>
    set((s) => ({
      earthLayers: { ...s.earthLayers, [key]: value },
    })),
  setSelectedGeoPoint: (selectedGeoPoint) =>
    set((s) => ({
      selectedGeoPoint,
      mobileDrawer: selectedGeoPoint && s.mode === 'earth' ? 'info' : s.mobileDrawer === 'info' ? 'none' : s.mobileDrawer,
    })),

  setIntroProgress: (introProgress) => set({ introProgress }),
  setSceneReady: (sceneReady) => set({ sceneReady }),
  dismissIntro: () => set({ introVisible: false }),
  replayIntro: () =>
    set({
      introVisible: true,
      introProgress: 0,
      selectedBodyId: null,
      homeSelectedObjectId: null,
      mode: 'home',
      activePanel: 'none',
      cinematicMode: false,
      cameraCommand: null,
    }),

  setQuality: (quality) => {
    const s = get();
    savePrefs({ quality, showOrbits: s.showOrbits, parallaxEnabled: s.parallaxEnabled, audioVolume: s.audioVolume, unitSystem: s.unitSystem });
    set({ quality });
  },

  setShowOrbits: (showOrbits) => {
    const s = get();
    savePrefs({ quality: s.quality, showOrbits, parallaxEnabled: s.parallaxEnabled, audioVolume: s.audioVolume, unitSystem: s.unitSystem });
    set({ showOrbits });
  },

  setParallaxEnabled: (parallaxEnabled) => {
    const s = get();
    savePrefs({ quality: s.quality, showOrbits: s.showOrbits, parallaxEnabled, audioVolume: s.audioVolume, unitSystem: s.unitSystem });
    set({ parallaxEnabled });
  },

  setUnitSystem: (unitSystem) => {
    const s = get();
    savePrefs({ quality: s.quality, showOrbits: s.showOrbits, parallaxEnabled: s.parallaxEnabled, audioVolume: s.audioVolume, unitSystem });
    set({ unitSystem });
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
    savePrefs({ quality: s.quality, showOrbits: s.showOrbits, parallaxEnabled: s.parallaxEnabled, audioVolume: clamped, unitSystem: s.unitSystem });
    set({ audioVolume: clamped });
  },

  triggerCamera: (command) =>
    set({
      cameraCommand: { ...command, nonce: nonceNow() },
    }),
  clearCameraCommand: () => set({ cameraCommand: null }),
}));
