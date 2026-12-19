import { useCallback, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  SOLAR_SYSTEM_BODIES,
} from '@/src/data/solarSystemData';
import { SolarSun } from '@/src/objects/SolarSun';
import { SolarBody } from '@/src/objects/SolarBody';
import { Starfield } from '@/src/objects/Starfield';
import { Nebula } from '@/src/objects/Nebula';
import { AsteroidBelt } from '@/src/objects/AsteroidBelt';
import { ShootingStars } from '@/src/objects/ShootingStars';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { advanceLiveSimTimeMs } from '@/src/utils/simClock';
import { mapAUtoSceneRadius } from '@/src/utils/orbitalMechanics';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import type { getQualitySettings } from '@/src/utils/webgl';

interface SolarSystemSceneProps {
  qualityProfile: ReturnType<typeof getQualitySettings>;
}

export function SolarSystemScene({ qualityProfile }: SolarSystemSceneProps) {
  const selectedBodyId = useOrbitalStore((s) => s.selectedBodyId);
  const hoveredBodyId = useOrbitalStore((s) => s.hoveredBodyId);
  const scaleMode = useOrbitalStore((s) => s.scaleMode);
  const trueScaleDistances = useOrbitalStore((s) => s.trueScaleDistances);
  const showOrbits = useOrbitalStore((s) => s.showOrbits);
  const showLabels = useOrbitalStore((s) => s.showLabels);
  const showMinorBodies = useOrbitalStore((s) => s.showMinorBodies);
  const venusSurfaceView = useOrbitalStore((s) => s.venusSurfaceView);
  const selectBody = useOrbitalStore((s) => s.selectBody);
  const setHoveredBody = useOrbitalStore((s) => s.setHoveredBody);
  const setSimDateMs = useOrbitalStore((s) => s.setSimDateMs);

  const lastSyncRef = useRef(0);

  // Advance Keplerian simulation clock smoothly at 60fps; sync UI display date every ~220ms
  useFrame((state, delta) => {
    const store = useOrbitalStore.getState();
    if (!store.simPaused) {
      const dt = Math.min(delta, 0.05);
      const ms = advanceLiveSimTimeMs(dt * store.simSpeedDaysPerSec * 86_400_000);
      if (state.clock.elapsedTime - lastSyncRef.current > 0.22) {
        lastSyncRef.current = state.clock.elapsedTime;
        setSimDateMs(ms, false);
      }
    }
  });

  const handleSelect = useCallback(
    (id: string) => {
      playSubtleTone(600, 0.08);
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

  const sunRadius = scaleMode === 'scientific' ? (trueScaleDistances ? 3.2 : 4.2) : 5.2;

  // Asteroid Belt between Mars (1.52 AU) and Jupiter (5.20 AU): 2.2 - 3.3 AU
  const astInner = mapAUtoSceneRadius(2.2, scaleMode, trueScaleDistances);
  const astOuter = mapAUtoSceneRadius(3.3, scaleMode, trueScaleDistances);

  // Kuiper Belt beyond Neptune (30 AU): 31 - 50 AU
  const kuiperInner = mapAUtoSceneRadius(31.5, scaleMode, trueScaleDistances);
  const kuiperOuter = mapAUtoSceneRadius(49.5, scaleMode, trueScaleDistances);

  const orbitingBodies = SOLAR_SYSTEM_BODIES.filter((b) => {
    if (b.category === 'star') return false;
    if (!showMinorBodies && (b.category === 'dwarf' || b.category === 'comet')) return false;
    // Show moons when zoomed or when minor bodies/selected parent is active to avoid visual clutter
    if (b.category === 'moon') {
      return (
        selectedBodyId === b.id ||
        selectedBodyId === b.parentId ||
        b.id === 'moon' ||
        (scaleMode === 'cinematic' && showMinorBodies)
      );
    }
    return true;
  });

  return (
    <group>
      <ambientLight intensity={0.12} color="#5D7EB8" />
      <hemisphereLight args={['#3F69B5', '#080C1E', 0.26]} />

      <Starfield count={qualityProfile.starCount} spread={trueScaleDistances ? 1900 : 440} galacticBand />
      <Nebula
        layers={Math.min(12, qualityProfile.nebulaLayers)}
        dustCount={Math.floor(qualityProfile.dustCount * 0.65)}
        variant="universe"
        skyRadius={trueScaleDistances ? 3.2 : 1}
      />
      <ShootingStars enabled={qualityProfile.shootingStarsEnabled && !trueScaleDistances} count={3} />

      <SolarSun
        radius={sunRadius}
        onSelect={handleSelect}
        onHover={handleHover}
        isSelected={selectedBodyId === 'sun'}
        isHovered={hoveredBodyId === 'sun'}
      />

      {/* Main Asteroid Belt (2.2–3.3 AU) */}
      <AsteroidBelt
        count={qualityProfile.asteroidCount}
        innerRadius={astInner}
        outerRadius={astOuter}
      />

      {/* Outer Kuiper Belt (31.5–49.5 AU) */}
      {showMinorBodies && (
        <AsteroidBelt
          count={Math.max(120, Math.floor(qualityProfile.asteroidCount * 0.8))}
          innerRadius={kuiperInner}
          outerRadius={kuiperOuter}
        />
      )}

      {orbitingBodies.map((body) => (
        <SolarBody
          key={body.id}
          data={body}
          scaleMode={scaleMode}
          trueScaleDistances={trueScaleDistances}
          showOrbit={showOrbits}
          showLabel={showLabels}
          venusSurfaceView={venusSurfaceView}
          segments={Math.min(48, qualityProfile.sphereSegments)}
          onSelect={handleSelect}
          onHover={handleHover}
          isSelected={selectedBodyId === body.id}
          isHovered={hoveredBodyId === body.id}
        />
      ))}
    </group>
  );
}
