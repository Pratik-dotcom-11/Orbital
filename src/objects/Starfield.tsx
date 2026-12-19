import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { starfieldFragmentShader, starfieldVertexShader } from '@/src/shaders/spaceShaders';

interface StarfieldProps {
  count?: number;
  spread?: number;
  galacticBand?: boolean;
}

// Enriched stellar spectral tint palette (O/B blue-white, electric cyan, violet, soft white, solar gold, pale rose, amber)
const SPECTRAL_COLORS = [
  new THREE.Color('#BFE4FF'),
  new THREE.Color('#8EE6FF'),
  new THREE.Color('#EAF2FF'),
  new THREE.Color('#DFD2FF'),
  new THREE.Color('#FFF4DA'),
  new THREE.Color('#FFD166'),
  new THREE.Color('#FFB347'),
  new THREE.Color('#FFD0E6'),
];

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const noopRaycast = () => null;

export function Starfield({ count = 5200, spread = 240, galacticBand = true }: StarfieldProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const { gl } = useThree();

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);
    const heroes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r1 = seededRandom(i * 1.13 + 1);
      const r2 = seededRandom(i * 2.37 + 3);
      const r3 = seededRandom(i * 3.91 + 7);
      const r4 = seededRandom(i * 5.17 + 11);
      const r5 = seededRandom(i * 7.29 + 13);

      // 42% clustered softly toward the tilted galactic band for authentic sky structure
      const inBand = galacticBand && r4 < 0.42;
      const radius = spread * (0.34 + Math.pow(r3, 0.55) * 0.66);
      const theta = r1 * Math.PI * 2;
      let phi = Math.acos(2 * r2 - 1);

      if (inBand) {
        const bandSpread = (r2 - 0.5) * 0.36;
        phi = Math.PI * 0.5 + bandSpread;
      }

      let x = radius * Math.sin(phi) * Math.cos(theta);
      let y = radius * Math.cos(phi);
      let z = radius * Math.sin(phi) * Math.sin(theta);

      if (inBand) {
        // Tilt galactic plane ~27.5 deg to match DeepSpaceSky.tsx
        const tilt = 0.48;
        const ny = y * Math.cos(tilt) - z * Math.sin(tilt);
        const nz = y * Math.sin(tilt) + z * Math.cos(tilt);
        y = ny;
        z = nz;
      }

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const colorIdx = Math.floor(r5 * SPECTRAL_COLORS.length);
      const col = SPECTRAL_COLORS[colorIdx];
      const brightness = inBand ? 0.68 + r3 * 0.32 : 0.44 + Math.pow(r3, 0.8) * 0.56;

      colors[i * 3] = col.r * brightness;
      colors[i * 3 + 1] = col.g * brightness;
      colors[i * 3 + 2] = col.b * brightness;

      // Occasional crisp bright hero stars with delicate optical cross-spikes
      const isHero = r4 > 0.992;
      const isBright = r4 > 0.96;
      heroes[i] = isHero ? 1.0 : 0.0;
      sizes[i] = isHero
        ? 5.2 + r5 * 2.8
        : isBright
          ? 2.8 + r5 * 1.6
          : 0.78 + Math.pow(r5, 2.4) * 1.9;
      phases[i] = r1 * Math.PI * 2;
      speeds[i] = 0.42 + r2 * 1.1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aHero', new THREE.BufferAttribute(heroes, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: starfieldVertexShader,
      fragmentShader: starfieldFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: gl.getPixelRatio() },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { geometry: geo, material: mat };
  }, [count, spread, galacticBand, gl]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    const dpr = gl.getPixelRatio();
    if (material.uniforms.uPixelRatio.value !== dpr) {
      material.uniforms.uPixelRatio.value = dpr;
    }
    if (pointsRef.current) {
      pointsRef.current.rotation.y = state.clock.elapsedTime * 0.0012;
    }
  });

  return (
    <points
      ref={pointsRef}
      geometry={geometry}
      material={material}
      renderOrder={-10}
      frustumCulled={false}
      raycast={noopRaycast}
    />
  );
}
