import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SolarSystemScene } from './SolarSystemScene';
import { HomeHeroScene } from './HomeHeroScene';
import { EarthExplorerScene } from './EarthExplorerScene';
import { NebulaExplorerScene } from './NebulaExplorerScene';
import { MilkyWayScene } from './MilkyWayScene';
import { DeepSpace } from './DeepSpace';
import { CreatorObservatoryScene } from './CreatorObservatoryScene';
import { CameraController } from '@/src/systems/CameraController';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { DEFAULT_SOLAR_CAMERA } from '@/src/data/solarSystemData';
import {
  detectSoftwareGl,
  getQualitySettings,
  isMobileViewport,
  isWebGLAvailable,
} from '@/src/utils/webgl';
import {
  disposePlanetTextures,
  getDistantGalaxyTexture,
  getNebulaCloudTexture,
  getSoftGlowTexture,
  prewarmDeepSpaceSkyAsync,
} from '@/src/utils/proceduralTextures';
import {
  disposeScientificTextures,
  getScientificBodyTextures,
} from '@/src/utils/planetTextures';
import {
  disposeEarthTextures,
  prewarmEarthTexturesAsync,
} from '@/src/utils/earthTextures';
import { disposeNebulaEngineTextures } from '@/src/nebulae/nebulaEngine';
import { WebGLFallback } from '@/src/components/loading/WebGLFallback';
import { subscribeIntroDissolve } from '@/src/components/loading/OrbitalIntro';

const nextAnimationFrame = () =>
  new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });

interface ErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };
  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function SceneReadySignal() {
  const { invalidate } = useThree();
  const setSceneReady = useOrbitalStore((s) => s.setSceneReady);
  useEffect(() => {
    // Schedule warm-up render on an animation frame so shader compiles don't hitch React's mount commit
    const rafId = window.requestAnimationFrame(() => {
      invalidate();
      setSceneReady(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [invalidate, setSceneReady]);
  return null;
}

/**
 * Keeps Three.js renderer DPR synced and silently scales internal resolution
 * down/up inside safe bounds whenever sustained frame times drift, eliminating
 * lag spikes on both integrated desktop GPUs and mobile devices with zero UI churn.
 */
function AdaptiveDprGovernor({ targetDpr, isMobile }: { targetDpr: number; isMobile: boolean }) {
  const { gl } = useThree();
  const currentDprRef = useRef(targetDpr);
  const accumTimeRef = useRef(0);
  const frameCountRef = useRef(0);
  const slowWindowsRef = useRef(0);
  const fastWindowsRef = useRef(0);

  useEffect(() => {
    currentDprRef.current = targetDpr;
    slowWindowsRef.current = 0;
    fastWindowsRef.current = 0;
    gl.setPixelRatio(targetDpr);
  }, [gl, targetDpr]);

  useFrame((_, delta) => {
    // Wait until the intro completes so shader warm-up never triggers a mid-intro DPR resize stall
    if (useOrbitalStore.getState().introVisible) {
      accumTimeRef.current = 0;
      frameCountRef.current = 0;
      return;
    }
    // Ignore tab-switch spikes
    if (delta > 0.25) return;
    accumTimeRef.current += delta;
    frameCountRef.current += 1;

    if (accumTimeRef.current < 1.1) return;
    const avgDt = accumTimeRef.current / Math.max(1, frameCountRef.current);
    accumTimeRef.current = 0;
    frameCountRef.current = 0;

    const minDpr = isMobile ? 0.72 : 0.85;
    if (avgDt > 0.026) {
      slowWindowsRef.current += 1;
      fastWindowsRef.current = 0;
      if (slowWindowsRef.current >= 1 && currentDprRef.current > minDpr) {
        const next = Math.max(minDpr, Number((currentDprRef.current - 0.14).toFixed(2)));
        if (next !== currentDprRef.current) {
          currentDprRef.current = next;
          gl.setPixelRatio(next);
        }
      }
    } else if (avgDt < 0.0175) {
      fastWindowsRef.current += 1;
      slowWindowsRef.current = 0;
      if (fastWindowsRef.current >= 3 && currentDprRef.current < targetDpr) {
        const next = Math.min(targetDpr, Number((currentDprRef.current + 0.1).toFixed(2)));
        if (next !== currentDprRef.current) {
          currentDprRef.current = next;
          gl.setPixelRatio(next);
        }
      }
    } else {
      slowWindowsRef.current = 0;
      fastWindowsRef.current = 0;
    }
  });

  return null;
}

export function OrbitalCanvas() {
  const mode = useOrbitalStore((s) => s.mode);
  const quality = useOrbitalStore((s) => s.quality);
  const selectBody = useOrbitalStore((s) => s.selectBody);
  const setSceneReady = useOrbitalStore((s) => s.setSceneReady);

  const [webglError, setWebglError] = useState(() => !isWebGLAvailable());
  const [contextLost, setContextLost] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [canvasReady, setCanvasReady] = useState(() => !useOrbitalStore.getState().introVisible);
  const [introOpaque, setIntroOpaque] = useState(() => useOrbitalStore.getState().introVisible);

  const listenerCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!introOpaque) return;
    return subscribeIntroDissolve(() => setIntroOpaque(false));
  }, [introOpaque]);

  useEffect(() => {
    if (canvasReady) return;
    let cancelled = false;
    const isMob = isMobileViewport();
    const aniso = isMob ? 1 : 4;

    if (!introOpaque || !useOrbitalStore.getState().introVisible) {
      setCanvasReady(true);
      return;
    }

    const runPrewarm = async () => {
      // Let OrbitalIntro's opening pop-up burst and ring entry play completely uncontested
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 260);
      });
      if (cancelled) return;

      // Slice heavy procedural sky & Earth generation across separate animation frames
      if (useOrbitalStore.getState().mode === 'home') {
        await prewarmDeepSpaceSkyAsync(aniso);
        if (cancelled) return;
        await nextAnimationFrame();
        if (cancelled) return;

        await prewarmEarthTexturesAsync(512, aniso);
        if (cancelled) return;
        await nextAnimationFrame();
        if (cancelled) return;

        getScientificBodyTextures('moon', aniso);
        getDistantGalaxyTexture();
        getSoftGlowTexture();
        await nextAnimationFrame();
        if (cancelled) return;

        getNebulaCloudTexture('#102B55', '#39CFFF', 1.7);
        await nextAnimationFrame();
        if (cancelled) return;

        getNebulaCloudTexture('#3B1D8C', '#8057FF', 3.4);
        await nextAnimationFrame();
        if (cancelled) return;

        getNebulaCloudTexture('#6B1B68', '#EC4899', 5.2);
        await nextAnimationFrame();
        if (cancelled) return;

        getNebulaCloudTexture('#0C4D6E', '#38D9C8', 7.9);
        await nextAnimationFrame();
      }

      if (!cancelled) setCanvasReady(true);
    };

    void runPrewarm();
    return () => {
      cancelled = true;
    };
  }, [canvasReady, introOpaque]);

  useEffect(() => {
    return () => {
      listenerCleanupRef.current?.();
      listenerCleanupRef.current = null;
    };
  }, []);

  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);
  const isMobile = useMemo(() => isMobileViewport(), []);
  const qualityProfile = useMemo(
    () => getQualitySettings(quality, isSoftwareGl),
    [quality, isSoftwareGl],
  );

  const handleRetry = () => {
    listenerCleanupRef.current?.();
    listenerCleanupRef.current = null;
    disposePlanetTextures();
    disposeScientificTextures();
    disposeEarthTextures();
    disposeNebulaEngineTextures();
    setWebglError(!isWebGLAvailable());
    setContextLost(false);
    setSceneReady(false);
    setRetryKey((k) => k + 1);
  };

  if (webglError || contextLost) {
    return <WebGLFallback reason={contextLost ? 'lost' : 'unavailable'} onRetry={handleRetry} />;
  }

  return (
    <div className="relative h-full w-full bg-[#03040A]">
      {canvasReady && (
      <SceneErrorBoundary onError={() => setWebglError(true)}>
        <Canvas
          key={retryKey}
          frameloop={introOpaque ? 'demand' : 'always'}
          dpr={qualityProfile.dpr}
          shadows={false}
          camera={{
            position: DEFAULT_SOLAR_CAMERA.position,
            fov: 44,
            near: 0.1,
            far: 850,
          }}
          gl={{
            antialias: !isSoftwareGl && !isMobile,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          onPointerMissed={() => {
            if (mode === 'solar-system' && useOrbitalStore.getState().selectedBodyId) {
              selectBody(null);
            }
          }}
          onCreated={({ gl }) => {
            listenerCleanupRef.current?.();
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => {
              setContextLost(false);
            };
            canvas.addEventListener('webglcontextlost', handleLost, false);
            canvas.addEventListener('webglcontextrestored', handleRestored, false);
            listenerCleanupRef.current = () => {
              canvas.removeEventListener('webglcontextlost', handleLost);
              canvas.removeEventListener('webglcontextrestored', handleRestored);
            };
          }}
        >
          <color attach="background" args={['#03040A']} />
          <AdaptiveDprGovernor targetDpr={qualityProfile.dpr} isMobile={isMobile} />
          {mode !== 'home' && mode !== 'creator' && <CameraController isSoftwareGl={isSoftwareGl} />}

          {/* Lazy-mount ONLY the active environment for maximum GPU/RAM efficiency */}
          {mode === 'home' && <HomeHeroScene qualityProfile={qualityProfile} />}
          {mode === 'solar-system' && <SolarSystemScene qualityProfile={qualityProfile} />}
          {mode === 'earth' && <EarthExplorerScene qualityProfile={qualityProfile} />}
          {mode === 'nebulas' && <NebulaExplorerScene qualityProfile={qualityProfile} />}
          {mode === 'milky-way' && <MilkyWayScene qualityProfile={qualityProfile} />}
          {mode === 'deep-space' && <DeepSpace qualityProfile={qualityProfile} />}
          {mode === 'creator' && <CreatorObservatoryScene qualityProfile={qualityProfile} />}

          <SceneReadySignal />
        </Canvas>
      </SceneErrorBoundary>
      )}
    </div>
  );
}
