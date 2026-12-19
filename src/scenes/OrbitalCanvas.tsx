import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SolarSystemScene } from './SolarSystemScene';
import { HomeHeroScene } from './HomeHeroScene';
import { EarthExplorerScene } from './EarthExplorerScene';
import { NebulaExplorerScene } from './NebulaExplorerScene';
import { MilkyWayScene } from './MilkyWayScene';
import { DeepSpace } from './DeepSpace';
import { CameraController } from '@/src/systems/CameraController';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { DEFAULT_SOLAR_CAMERA } from '@/src/data/solarSystemData';
import { detectSoftwareGl, getQualitySettings, isWebGLAvailable } from '@/src/utils/webgl';
import { disposePlanetTextures } from '@/src/utils/proceduralTextures';
import { disposeScientificTextures } from '@/src/utils/planetTextures';
import { disposeEarthTextures } from '@/src/utils/earthTextures';
import { disposeNebulaEngineTextures } from '@/src/nebulae/nebulaEngine';
import { WebGLFallback } from '@/src/components/loading/WebGLFallback';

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
  const setSceneReady = useOrbitalStore((s) => s.setSceneReady);
  useEffect(() => {
    const timer = window.setTimeout(() => setSceneReady(true), 120);
    return () => window.clearTimeout(timer);
  }, [setSceneReady]);
  return null;
}

/** Keeps Three.js renderer DPR synced without forcing a Canvas remount */
function DynamicDpr({ dpr }: { dpr: number }) {
  const { gl } = useThree();
  useEffect(() => {
    gl.setPixelRatio(dpr);
  }, [gl, dpr]);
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

  const listenerCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      listenerCleanupRef.current?.();
      listenerCleanupRef.current = null;
    };
  }, []);

  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);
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
      <SceneErrorBoundary onError={() => setWebglError(true)}>
        <Canvas
          key={retryKey}
          dpr={qualityProfile.dpr}
          shadows={false}
          camera={{
            position: DEFAULT_SOLAR_CAMERA.position,
            fov: 44,
            near: 0.1,
            far: 850,
          }}
          gl={{
            antialias: !isSoftwareGl,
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
          <DynamicDpr dpr={qualityProfile.dpr} />
          {mode !== 'home' && <CameraController isSoftwareGl={isSoftwareGl} />}

          {/* Lazy-mount ONLY the active environment for maximum GPU/RAM efficiency */}
          {mode === 'home' && <HomeHeroScene qualityProfile={qualityProfile} />}
          {mode === 'solar-system' && <SolarSystemScene qualityProfile={qualityProfile} />}
          {mode === 'earth' && <EarthExplorerScene qualityProfile={qualityProfile} />}
          {mode === 'nebulas' && <NebulaExplorerScene qualityProfile={qualityProfile} />}
          {mode === 'milky-way' && <MilkyWayScene qualityProfile={qualityProfile} />}
          {mode === 'deep-space' && <DeepSpace qualityProfile={qualityProfile} />}

          <SceneReadySignal />
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}
