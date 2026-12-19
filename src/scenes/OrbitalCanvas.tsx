import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MainUniverse } from './MainUniverse';
import { DeepSpace } from './DeepSpace';
import { LightingSystem } from '@/src/systems/LightingSystem';
import { CameraController } from '@/src/systems/CameraController';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { DEFAULT_UNIVERSE_CAMERA } from '@/src/data/celestialData';
import { detectSoftwareGl, getQualitySettings, isWebGLAvailable } from '@/src/utils/webgl';
import { disposePlanetTextures } from '@/src/utils/proceduralTextures';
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

function SceneReadySignal({ isSoftwareGl }: { isSoftwareGl: boolean }) {
  const { gl, scene, camera } = useThree();
  const setSceneReady = useOrbitalStore((s) => s.setSceneReady);

  useEffect(() => {
    if (!isSoftwareGl) {
      try {
        gl.compile(scene, camera);
      } catch {
        // continue gracefully if pre-compile is unsupported
      }
    }
    const timer = window.setTimeout(() => setSceneReady(true), 120);
    return () => window.clearTimeout(timer);
  }, [gl, scene, camera, isSoftwareGl, setSceneReady]);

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
          shadows={qualityProfile.shadowMapEnabled && !isSoftwareGl}
          camera={{
            position: DEFAULT_UNIVERSE_CAMERA.position,
            fov: 44,
            near: 0.1,
            far: 600,
          }}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.1,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          onPointerMissed={() => {
            if (mode === 'universe' && useOrbitalStore.getState().selectedBodyId) {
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
          <LightingSystem enableShadows={qualityProfile.shadowMapEnabled && !isSoftwareGl} />
          <CameraController isSoftwareGl={isSoftwareGl} />
          {mode === 'universe' ? (
            <MainUniverse qualityProfile={qualityProfile} />
          ) : (
            <DeepSpace qualityProfile={qualityProfile} />
          )}
          <SceneReadySignal isSoftwareGl={isSoftwareGl} />
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}
