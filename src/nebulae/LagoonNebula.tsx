import { VolumetricNebulaCore } from './VolumetricNebulaCore';
import type { NebulaEnvProps } from './nebulaEngine';

/**
 * Lagoon Nebula (M8 / NGC 6523):
 * Genuine NASA/ESA Hubble 28th Anniversary release (heic1808a) in native 0.793:1 portrait
 * aspect, showcasing towering dark/gold dust ridges wrapping the luminous Herschel 36 cavity.
 */
export function LagoonNebula(props: NebulaEnvProps) {
  return (
    <VolumetricNebulaCore
      {...props}
      baseWidth={13.4}
      depthAmplitude={2.5}
      tilt={[0.02, 0.02, 0]}
      swayAmplitude={0.04}
      embeddedStarCount={130}
      landmarkStars={[
        { pos: [-0.35, 0.45, -0.35], scale: 0.72, color: '#FFF7E8', opacity: 0.42 },
      ]}
    />
  );
}
