import { VolumetricNebulaCore } from './VolumetricNebulaCore';
import type { NebulaEnvProps } from './nebulaEngine';

/**
 * Orion Nebula (M42 / NGC 1976):
 * Genuine NASA/ESA Hubble Treasury mosaic (heic0601a) rendered as a concave 2.5D blister
 * cavern opening toward Earth, with recessed Trapezium Cluster starlight and raised dark
 * molecular dust ridges framing the glowing emission cavity.
 */
export function OrionNebula(props: NebulaEnvProps) {
  return (
    <VolumetricNebulaCore
      {...props}
      baseWidth={16.5}
      depthAmplitude={2.2}
      tilt={[0.02, -0.02, 0]}
      swayAmplitude={0.04}
      embeddedStarCount={150}
      landmarkStars={[
        // Trapezium OB quartet nestled cleanly inside the bright central cavern
        { pos: [-0.28, -0.82, -0.55], scale: 0.78, color: '#F0F7FF', opacity: 0.55 },
        { pos: [-0.08, -0.74, -0.52], scale: 0.52, color: '#CFE8FF', opacity: 0.45 },
        { pos: [-0.45, -0.92, -0.58], scale: 0.48, color: '#DCEEFF', opacity: 0.42 },
      ]}
    />
  );
}
