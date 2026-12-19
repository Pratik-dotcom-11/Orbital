import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sunFragmentShader, sunVertexShader } from '@/src/shaders/spaceShaders';
import { getSoftGlowTexture } from '@/src/utils/proceduralTextures';

export const SUN_POSITION: [number, number, number] = [68, 28, -52];
const noopRaycast = () => null;

export function DistantSun() {
  const { sunGeo, sunMat, glowTex } = useMemo(() => {
    const geo = new THREE.SphereGeometry(5.6, 36, 36);
    const mat = new THREE.ShaderMaterial({
      vertexShader: sunVertexShader,
      fragmentShader: sunFragmentShader,
      uniforms: {
        uTime: { value: 0 },
      },
    });
    const tex = getSoftGlowTexture();
    return { sunGeo: geo, sunMat: mat, glowTex: tex };
  }, []);

  useEffect(() => {
    return () => {
      sunGeo.dispose();
      sunMat.dispose();
    };
  }, [sunGeo, sunMat]);

  useFrame((state) => {
    sunMat.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <group position={SUN_POSITION}>
      <mesh geometry={sunGeo} material={sunMat} raycast={noopRaycast} />
      <sprite scale={[32, 32, 1]} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#FFD8A8"
          transparent
          opacity={0.72}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[64, 64, 1]} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#8AB4FF"
          transparent
          opacity={0.18}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}
