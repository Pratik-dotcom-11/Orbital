import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getDeepSpaceSkyTexture } from '@/src/utils/proceduralTextures';

const noopRaycast = () => null;

/**
 * Seamless 360-degree spherical deep-space sky dome.
 * Anchored to the active camera position every frame so it never clips, never intersects
 * planets (even in True Linear AU mode), and completely replaces rigid tilted cloud planes.
 */
export function DeepSpaceSky() {
  const meshRef = useRef<THREE.Mesh>(null);
  const { gl } = useThree();

  const anisotropy = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy()), [gl]);
  const skyTex = useMemo(() => getDeepSpaceSkyTexture(anisotropy), [anisotropy]);

  const { geometry, material } = useMemo(() => {
    const geo = new THREE.SphereGeometry(50, 48, 32);
    const mat = new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      toneMapped: true,
    });
    return { geometry: geo, material: mat };
  }, [skyTex]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ camera, clock }) => {
    if (meshRef.current) {
      meshRef.current.position.copy(camera.position);
      meshRef.current.rotation.y = clock.elapsedTime * 0.0008;
    }
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      renderOrder={-20}
      frustumCulled={false}
      raycast={noopRaycast}
    />
  );
}
