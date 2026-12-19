import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getNebulaById } from '@/src/data/nebulaData';
import { Starfield } from '@/src/objects/Starfield';
import { DeepSpaceSky } from '@/src/objects/DeepSpaceSky';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { OrionNebula } from '@/src/nebulae/OrionNebula';
import { EagleNebula } from '@/src/nebulae/EagleNebula';
import { CarinaNebula } from '@/src/nebulae/CarinaNebula';
import { CrabNebula } from '@/src/nebulae/CrabNebula';
import { RingNebula } from '@/src/nebulae/RingNebula';
import { HelixNebula } from '@/src/nebulae/HelixNebula';
import { HorseheadNebula } from '@/src/nebulae/HorseheadNebula';
import { LagoonNebula } from '@/src/nebulae/LagoonNebula';
import type { getQualitySettings } from '@/src/utils/webgl';

interface NebulaExplorerSceneProps {
  qualityProfile: ReturnType<typeof getQualitySettings>;
}

/**
 * Lazy-mounting Nebula Exploration environment loader.
 * Renders ONLY the active nebula's genuine NASA/ESA/Hubble/JWST/ESO 2.5D volumetric
 * reconstruction so GPU memory stays lean while every object preserves its exact
 * observatory morphology and depth.
 */
export function NebulaExplorerScene({ qualityProfile }: NebulaExplorerSceneProps) {
  const activeNebulaId = useOrbitalStore((s) => s.activeNebulaId);
  const nebulaFilter = useOrbitalStore((s) => s.nebulaFilter);
  const brightness = useOrbitalStore((s) => s.nebulaBrightness);
  const starDensity = useOrbitalStore((s) => s.nebulaStarDensity);
  const particleDensity = useOrbitalStore((s) => s.nebulaParticleDensity);

  const spec = useMemo(() => getNebulaById(activeNebulaId), [activeNebulaId]);
  const revealRef = useRef<THREE.Group>(null);
  const revealProgressRef = useRef(0);
  const lastIdRef = useRef(activeNebulaId);

  if (lastIdRef.current !== activeNebulaId) {
    lastIdRef.current = activeNebulaId;
    revealProgressRef.current = 0;
  }

  // Smooth gentle entrance settle when switching between nebulae
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (revealProgressRef.current < 1) {
      revealProgressRef.current = Math.min(1, revealProgressRef.current + dt * 1.6);
      const t = 1 - Math.pow(1 - revealProgressRef.current, 3);
      if (revealRef.current) {
        const s = 0.93 + 0.07 * t;
        revealRef.current.scale.set(s, s, s);
      }
    }
  });

  const envProps = {
    spec,
    filter: nebulaFilter,
    brightness,
    starDensity,
    particleDensity,
    dustBudget: qualityProfile.dustCount,
    reliefSegments: qualityProfile.reliefSegments,
    parallaxSteps: qualityProfile.parallaxSteps,
    veilLayers: qualityProfile.veilLayers,
  };

  return (
    <group>
      <DeepSpaceSky />
      <Starfield
        count={Math.max(1200, Math.floor(qualityProfile.starCount * starDensity))}
        spread={260}
        galacticBand
      />

      <group ref={revealRef} key={spec.id}>
        {spec.id === 'orion-m42' && <OrionNebula {...envProps} />}
        {spec.id === 'eagle-m16' && <EagleNebula {...envProps} />}
        {spec.id === 'carina-ngc3372' && <CarinaNebula {...envProps} />}
        {spec.id === 'crab-m1' && <CrabNebula {...envProps} />}
        {spec.id === 'ring-m57' && <RingNebula {...envProps} />}
        {spec.id === 'helix-ngc7293' && <HelixNebula {...envProps} />}
        {spec.id === 'horsehead-ic434' && <HorseheadNebula {...envProps} />}
        {spec.id === 'lagoon-m8' && <LagoonNebula {...envProps} />}
      </group>
    </group>
  );
}
