import { VolumetricNebulaCore } from './VolumetricNebulaCore';
import type { NebulaEnvProps } from './nebulaEngine';

/**
 * Ring Nebula (M57 / NGC 6720):
 * Genuine NASA/ESA Hubble Heritage release (heic1310a) with real-time Infrared cross-fade
 * to JWST NIRCam (weic2320b). Displaced as a hollow elliptical barrel torus opening toward
 * Earth with a recessed blue-green cavity and pinpoint central white dwarf starlight.
 */
export function RingNebula(props: NebulaEnvProps) {
  return (
    <VolumetricNebulaCore
      {...props}
      baseWidth={15.2}
      depthAmplitude={2.8}
      tilt={[0.1, -0.04, 0]}
      swayAmplitude={0.05}
      embeddedStarCount={120}
      landmarkStars={[
        { pos: [0.02, -0.08, -0.78], scale: 0.62, color: '#ECF9FF', opacity: 0.58 },
      ]}
    />
  );
}
