import { VolumetricNebulaCore } from './VolumetricNebulaCore';
import type { NebulaEnvProps } from './nebulaEngine';

/**
 * Helix Nebula (NGC 7293 / Caldwell 63) — "Eye of God":
 * Genuine NASA/ESA Hubble ACS mosaic (opo0432d) rendered as a deep concentric eye cavity
 * showcasing the natural cometary knots lining the inner rim and the central white dwarf.
 */
export function HelixNebula(props: NebulaEnvProps) {
  return (
    <VolumetricNebulaCore
      {...props}
      baseWidth={15.6}
      depthAmplitude={2.6}
      tilt={[0.04, 0.02, 0]}
      swayAmplitude={0.045}
      embeddedStarCount={125}
      landmarkStars={[
        { pos: [0.1, -0.25, -0.76], scale: 0.58, color: '#E8F7FF', opacity: 0.52 },
      ]}
    />
  );
}
