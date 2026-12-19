import { VolumetricNebulaCore } from './VolumetricNebulaCore';
import type { NebulaEnvProps } from './nebulaEngine';

/**
 * Carina Nebula (NGC 3372 / Caldwell 92) — "Cosmic Cliffs":
 * Genuine NASA/ESA/CSA JWST NIRCam release (weic2205a) in native 1.727:1 widescreen aspect.
 * The towering golden-amber molecular dust wall steps forward below a deeply recessed
 * upper cobalt ionized star-forming cavity.
 */
export function CarinaNebula(props: NebulaEnvProps) {
  return (
    <VolumetricNebulaCore
      {...props}
      baseWidth={21.6}
      depthAmplitude={2.6}
      tilt={[0.04, 0, 0]}
      swayAmplitude={0.035}
      embeddedStarCount={160}
    />
  );
}
