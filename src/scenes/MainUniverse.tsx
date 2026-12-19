import { useCallback } from 'react';
import { CELESTIAL_BODIES } from '@/src/data/celestialData';
import { Planet } from '@/src/objects/Planet';
import { Moon } from '@/src/objects/Moon';
import { Starfield } from '@/src/objects/Starfield';
import { Nebula } from '@/src/objects/Nebula';
import { DistantSun } from '@/src/objects/DistantSun';
import { AsteroidBelt } from '@/src/objects/AsteroidBelt';
import { ShootingStars } from '@/src/objects/ShootingStars';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import type { getQualitySettings } from '@/src/utils/webgl';

interface MainUniverseProps {
  qualityProfile: ReturnType<typeof getQualitySettings>;
}

export function MainUniverse({ qualityProfile }: MainUniverseProps) {
  const selectedBodyId = useOrbitalStore((s) => s.selectedBodyId);
  const hoveredBodyId = useOrbitalStore((s) => s.hoveredBodyId);
  const showOrbits = useOrbitalStore((s) => s.showOrbits);
  const selectBody = useOrbitalStore((s) => s.selectBody);
  const setHoveredBody = useOrbitalStore((s) => s.setHoveredBody);

  const handleSelect = useCallback(
    (id: string) => {
      playSubtleTone(620, 0.11);
      selectBody(id);
    },
    [selectBody],
  );

  const handleHover = useCallback(
    (id: string | null) => {
      setHoveredBody(id);
    },
    [setHoveredBody],
  );

  return (
    <group>
      <Starfield count={qualityProfile.starCount} spread={250} galacticBand />
      <Nebula
        layers={qualityProfile.nebulaLayers}
        dustCount={qualityProfile.dustCount}
        variant="universe"
      />
      <ShootingStars enabled={qualityProfile.shootingStarsEnabled} count={4} />
      <DistantSun />
      <AsteroidBelt count={qualityProfile.asteroidCount} innerRadius={23.5} outerRadius={28.5} />

      {CELESTIAL_BODIES.map((body) =>
        body.kind === 'moon' ? (
          <Moon
            key={body.id}
            data={body}
            segments={Math.max(32, Math.floor(qualityProfile.sphereSegments * 0.72))}
            textureSize={Math.min(512, qualityProfile.textureSize)}
            showOrbit={showOrbits}
            onSelect={handleSelect}
            onHover={handleHover}
            isSelected={selectedBodyId === body.id}
            isHovered={hoveredBodyId === body.id}
          />
        ) : (
          <Planet
            key={body.id}
            data={body}
            segments={qualityProfile.sphereSegments}
            textureSize={qualityProfile.textureSize}
            showOrbit={showOrbits}
            onSelect={handleSelect}
            onHover={handleHover}
            isSelected={selectedBodyId === body.id}
            isHovered={hoveredBodyId === body.id}
          />
        ),
      )}
    </group>
  );
}
