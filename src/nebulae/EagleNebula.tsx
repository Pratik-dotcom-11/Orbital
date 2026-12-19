import { VolumetricNebulaCore } from './VolumetricNebulaCore';
import type { NebulaEnvProps } from './nebulaEngine';

/**
 * Eagle Nebula (M16 / NGC 6611) — "Pillars of Creation":
 * Genuine NASA/ESA Hubble HD (heic1501a) with real-time Infrared cross-fade to
 * JWST NIRCam (weic2216a). The three dark molecular pillars extrude prominently forward
 * in 2.5D depth against the recessed cyan [O III] cavity.
 */
export function EagleNebula(props: NebulaEnvProps) {
  return (
    <VolumetricNebulaCore
      {...props}
      baseWidth={15.2}
      depthAmplitude={2.85}
      tilt={[0.02, 0.03, 0]}
      swayAmplitude={0.045}
      embeddedStarCount={130}
      landmarkStars={[
        // Subtle ionizing starlight accent above the left pillar crown
        { pos: [-1.7, 4.75, 1.3], scale: 0.65, color: '#E8F6FF', opacity: 0.35 },
      ]}
    />
  );
}
