import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import { VolumetricNebulaCore } from './VolumetricNebulaCore';
import { noopRaycast, type NebulaEnvProps } from './nebulaEngine';

/**
 * Crab Nebula (M1 / NGC 1952) — Pulsar Wind Supernova Remnant:
 * Genuine NASA/ESA Hubble mosaic (heic0515a) with real-time Infrared cross-fade to
 * JWST NIRCam (weic2326a). Rendered as a dome-shaped expanding ellipsoidal filament web
 * over a recessed blue synchrotron heart with a delicate pulsing Crab Pulsar accent.
 */
export function CrabNebula(props: NebulaEnvProps) {
  const pulsarRef = useRef<THREE.Sprite>(null);
  const glowTex = getSoftGlowTexture();

  useFrame((state) => {
    if (pulsarRef.current) {
      const t = state.clock.elapsedTime;
      const pulse = 0.82 + 0.34 * Math.pow(Math.sin(t * 7.2) * 0.5 + 0.5, 4.0);
      pulsarRef.current.scale.set(0.75 * pulse, 0.75 * pulse, 1);
    }
  });

  return (
    <VolumetricNebulaCore
      {...props}
      baseWidth={16.0}
      depthAmplitude={2.5}
      tilt={[0.02, 0.02, 0]}
      swayAmplitude={0.045}
      embeddedStarCount={110}
    >
      {/* Subtle pinpoint pulse at the Crab Pulsar location inside the blue synchrotron core */}
      <sprite
        ref={pulsarRef}
        position={[0.18, -0.05, -0.2]}
        scale={[0.75, 0.75, 1]}
        renderOrder={5}
        raycast={noopRaycast}
      >
        <spriteMaterial
          map={glowTex}
          color="#DFF6FF"
          transparent
          opacity={0.72 * Math.min(1.2, props.brightness)}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </VolumetricNebulaCore>
  );
}
