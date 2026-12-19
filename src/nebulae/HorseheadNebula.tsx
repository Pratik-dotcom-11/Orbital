import { VolumetricNebulaCore } from './VolumetricNebulaCore';
import type { NebulaEnvProps } from './nebulaEngine';

/**
 * Horsehead Nebula (Barnard 33 & IC 434):
 * Genuine ESO/VLT FORS2 optical photograph (eso0202a) with real-time Infrared cross-fade
 * to NASA/ESA Hubble WFC3 infrared (heic1307a). The dark molecular horse-head silhouette
 * extrudes forward in 2.5D depth directly in front of the glowing crimson IC 434 emission wall.
 */
export function HorseheadNebula(props: NebulaEnvProps) {
  return (
    <VolumetricNebulaCore
      {...props}
      baseWidth={15.6}
      depthAmplitude={2.9}
      tilt={[0.01, 0, 0]}
      swayAmplitude={0.03}
      embeddedStarCount={115}
    />
  );
}
