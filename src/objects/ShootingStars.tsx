import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface ShootingStarsProps {
  enabled?: boolean;
  count?: number;
}

interface StreakState {
  origin: THREE.Vector3;
  dir: THREE.Vector3;
  speed: number;
  length: number;
  life: number;
  maxLife: number;
  cooldown: number;
}

function randRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

/**
 * Lightweight occasional shooting star streaks crossing the distant deep-space shell.
 * Automatically disabled on Low quality and software WebGL.
 */
const noopRaycast = () => null;

export function ShootingStars({ enabled = true, count = 4 }: ShootingStarsProps) {
  const linesRef = useRef<THREE.LineSegments>(null);

  const statesRef = useRef<StreakState[]>([]);

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 2 * 3);
    const colors = new Float32Array(count * 2 * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    statesRef.current = Array.from({ length: count }, (_, idx) => ({
      origin: new THREE.Vector3(),
      dir: new THREE.Vector3(1, -0.3, 0).normalize(),
      speed: randRange(48, 78),
      length: randRange(9, 17),
      life: 0,
      maxLife: randRange(1.1, 1.8),
      cooldown: randRange(1.5 + idx * 1.8, 5.5 + idx * 2.4),
    }));

    return { geometry: geo, material: mat };
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, delta) => {
    if (!enabled) return;
    const dt = Math.min(delta, 0.05);
    const posAttr = geometry.attributes.position as THREE.BufferAttribute;
    const colAttr = geometry.attributes.color as THREE.BufferAttribute;
    const states = statesRef.current;

    for (let i = 0; i < states.length; i++) {
      const s = states[i];
      const vIdx = i * 2;

      if (s.cooldown > 0) {
        s.cooldown -= dt;
        // Park invisible degenerate segment
        posAttr.setXYZ(vIdx, 0, -999, 0);
        posAttr.setXYZ(vIdx + 1, 0, -999, 0);
        if (s.cooldown <= 0) {
          const radius = randRange(78, 128);
          const theta = randRange(0, Math.PI * 2);
          const y = randRange(10, 56);
          s.origin.set(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
          s.dir
            .set(randRange(-1, 1), randRange(-0.48, -0.18), randRange(-1, 1))
            .normalize();
          s.speed = randRange(46, 76);
          s.length = randRange(8, 15);
          s.life = 0;
          s.maxLife = randRange(0.95, 1.65);
        }
        continue;
      }

      s.life += dt;
      if (s.life >= s.maxLife) {
        s.cooldown = randRange(4.0, 11.5);
        posAttr.setXYZ(vIdx, 0, -999, 0);
        posAttr.setXYZ(vIdx + 1, 0, -999, 0);
        continue;
      }

      const progress = s.life / s.maxLife;
      const fade = Math.sin(progress * Math.PI);
      const headDist = s.speed * s.life;
      const tailDist = Math.max(0, headDist - s.length);

      const hx = s.origin.x + s.dir.x * headDist;
      const hy = s.origin.y + s.dir.y * headDist;
      const hz = s.origin.z + s.dir.z * headDist;
      const tx = s.origin.x + s.dir.x * tailDist;
      const ty = s.origin.y + s.dir.y * tailDist;
      const tz = s.origin.z + s.dir.z * tailDist;

      posAttr.setXYZ(vIdx, hx, hy, hz);
      posAttr.setXYZ(vIdx + 1, tx, ty, tz);

      // Bright ice-white head fading to cool cosmic blue tail
      colAttr.setXYZ(vIdx, 0.92 * fade, 0.96 * fade, 1.0 * fade);
      colAttr.setXYZ(vIdx + 1, 0.1 * fade, 0.25 * fade, 0.55 * fade);
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  });

  if (!enabled) return null;

  return (
    <lineSegments
      ref={linesRef}
      geometry={geometry}
      material={material}
      frustumCulled={false}
      raycast={noopRaycast}
    />
  );
}
