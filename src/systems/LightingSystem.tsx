import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SUN_POSITION } from '@/src/objects/DistantSun';

interface LightingSystemProps {
  enableShadows?: boolean;
}

export function LightingSystem({ enableShadows = true }: LightingSystemProps) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.22; // Subtle cosmic bounce so night sides remain dramatic

    return () => {
      scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return (
    <>
      {/* Warm directional key sunlight from the distant star */}
      <directionalLight
        position={SUN_POSITION}
        intensity={3.1}
        color="#FFF1DC"
        castShadow={enableShadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-near={10}
        shadow-camera-far={160}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />

      {/* Cool cosmic fill hemisphere so dark sides retain faint astronomical silhouette */}
      <hemisphereLight args={['#3A66B8', '#0D132B', 0.36]} />

      {/* Subtle violet-cyan nebula rim backlight for depth separation */}
      <directionalLight position={[-55, -18, -40]} intensity={0.48} color="#7A65C2" />
    </>
  );
}
