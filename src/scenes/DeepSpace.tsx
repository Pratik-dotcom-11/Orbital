import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Starfield } from '@/src/objects/Starfield';
import { ShootingStars } from '@/src/objects/ShootingStars';
import {
  lensingRingFragmentShader,
  lensingRingVertexShader,
  nebulaFragmentShader,
  nebulaVertexShader,
} from '@/src/shaders/spaceShaders';
import { getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import type { getQualitySettings } from '@/src/utils/webgl';

interface DeepSpaceProps {
  qualityProfile: ReturnType<typeof getQualitySettings>;
}

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function SpiralGalaxy({
  starCount,
  lensingEnabled,
}: {
  starCount: number;
  lensingEnabled: boolean;
}) {
  const ref = useRef<THREE.Points>(null);
  const lensRef = useRef<THREE.Mesh>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const { geometry, material, lensGeo, lensMat } = useMemo(() => {
    const count = Math.max(2600, Math.floor(starCount * 1.2));
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const coreCol = new THREE.Color('#FFF2DE');
    const midCol = new THREE.Color('#8FAEEB');
    const armCol = new THREE.Color('#673C9B');
    const cyanTip = new THREE.Color('#55C7FF');
    const tmp = new THREE.Color();

    const branches = 3;
    const radius = 29;
    const spin = 1.5;

    for (let i = 0; i < count; i++) {
      const r1 = seeded(i * 1.1 + 1);
      const r2 = seeded(i * 2.3 + 4);
      const r3 = seeded(i * 3.7 + 9);
      const r4 = seeded(i * 5.9 + 2);

      const dist = Math.pow(r1, 1.55) * radius;
      const branchAngle = ((i % branches) / branches) * Math.PI * 2;
      const spinAngle = dist * 0.24 * spin;

      const spread = (0.35 + (dist / radius) * 2.1) * 1.15;
      const randomX = Math.pow(r2, 2.2) * (r4 > 0.5 ? 1 : -1) * spread;
      const randomY = (r3 - 0.5) * (0.45 + Math.exp(-dist * 0.22) * 3.2);
      const randomZ =
        Math.pow(seeded(i * 7.1 + 5), 2.2) * (seeded(i * 8.3) > 0.5 ? 1 : -1) * spread;

      positions[i * 3] = Math.cos(branchAngle + spinAngle) * dist + randomX;
      positions[i * 3 + 1] = randomY;
      positions[i * 3 + 2] = Math.sin(branchAngle + spinAngle) * dist + randomZ;

      const t = dist / radius;
      if (t < 0.24) {
        tmp.copy(coreCol).lerp(midCol, t / 0.24);
      } else if (t < 0.65) {
        tmp.copy(midCol).lerp(armCol, (t - 0.24) / 0.41);
      } else {
        tmp.copy(armCol).lerp(cyanTip, (t - 0.65) / 0.35);
      }

      const bright = 0.62 + r2 * 0.38;
      colors[i * 3] = tmp.r * bright;
      colors[i * 3 + 1] = tmp.g * bright;
      colors[i * 3 + 2] = tmp.b * bright;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.28,
      vertexColors: true,
      map: glowTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    const lGeo = new THREE.PlaneGeometry(18, 18);
    const lMat = new THREE.ShaderMaterial({
      vertexShader: lensingRingVertexShader,
      fragmentShader: lensingRingFragmentShader,
      uniforms: {
        uTime: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    return { geometry: geo, material: mat, lensGeo: lGeo, lensMat: lMat };
  }, [starCount, glowTex]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      lensGeo.dispose();
      lensMat.dispose();
    };
  }, [geometry, material, lensGeo, lensMat]);

  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.rotation.y += Math.min(delta, 0.05) * 0.022;
    }
    if (lensingEnabled && lensRef.current) {
      lensMat.uniforms.uTime.value = state.clock.elapsedTime;
      lensRef.current.lookAt(state.camera.position);
    }
  });

  return (
    <group rotation={[0.38, 0.12, -0.18]}>
      <points ref={ref} geometry={geometry} material={material} />
      <sprite scale={[18, 12, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#FFDDB8"
          transparent
          opacity={0.48}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[32, 22, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#4F79C9"
          transparent
          opacity={0.18}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      {/* Subtle gravitational lensing halo around the galactic nucleus */}
      {lensingEnabled && <mesh ref={lensRef} geometry={lensGeo} material={lensMat} />}
    </group>
  );
}

function EmissionNebulaRegion() {
  const matsRef = useRef<THREE.ShaderMaterial[]>([]);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const clouds = useMemo(
    () => [
      { pos: [-44, 6, -18] as [number, number, number], rot: [0.1, 0.4, 0.2] as [number, number, number], scale: [46, 38, 1] as [number, number, number], cA: '#673C9B', cB: '#E06CA4', op: 0.48, seed: 2.1 },
      { pos: [-40, 9, -22] as [number, number, number], rot: [-0.2, 0.25, -0.3] as [number, number, number], scale: [38, 30, 1] as [number, number, number], cA: '#173B75', cB: '#55C7FF', op: 0.36, seed: 6.4 },
      { pos: [-48, 2, -14] as [number, number, number], rot: [0.15, 0.6, 0.45] as [number, number, number], scale: [42, 34, 1] as [number, number, number], cA: '#080D20', cB: '#673C9B', op: 0.42, seed: 10.8 },
    ],
    [],
  );

  const materials = useMemo(() => {
    const ms = clouds.map(
      (c) =>
        new THREE.ShaderMaterial({
          vertexShader: nebulaVertexShader,
          fragmentShader: nebulaFragmentShader,
          uniforms: {
            uTime: { value: 0 },
            uColorA: { value: new THREE.Color(c.cA) },
            uColorB: { value: new THREE.Color(c.cB) },
            uOpacity: { value: c.op },
            uSeed: { value: c.seed },
          },
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        }),
    );
    matsRef.current = ms;
    return ms;
  }, [clouds]);

  useEffect(() => {
    return () => {
      planeGeo.dispose();
      materials.forEach((m) => m.dispose());
    };
  }, [planeGeo, materials]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < matsRef.current.length; i++) {
      matsRef.current[i].uniforms.uTime.value = t;
    }
  });

  return (
    <group>
      {clouds.map((c, i) => (
        <mesh
          key={c.seed}
          geometry={planeGeo}
          material={materials[i]}
          position={c.pos}
          rotation={c.rot}
          scale={c.scale}
        />
      ))}
    </group>
  );
}

/**
 * Single draw-call batched OpenStarCluster (previously 42 separate sprite draw calls).
 */
function OpenStarCluster() {
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const { geometry, material } = useMemo(() => {
    const count = 88;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const cHero = new THREE.Color('#B5E2FF');
    const cMid = new THREE.Color('#55C7FF');
    const cSoft = new THREE.Color('#EAF3FF');

    for (let i = 0; i < count; i++) {
      const r1 = seeded(i * 4.1 + 12);
      const r2 = seeded(i * 7.3 + 21);
      const r3 = seeded(i * 9.7 + 33);
      const isHero = i < 9;
      const spread = isHero ? 12 : 28;

      positions[i * 3] = 42 + (r1 - 0.5) * spread;
      positions[i * 3 + 1] = 8 + (r2 - 0.5) * spread * 0.72;
      positions[i * 3 + 2] = -22 + (r3 - 0.5) * spread;

      const col = isHero ? cHero : i % 3 === 0 ? cMid : cSoft;
      const b = isHero ? 1.0 : 0.58 + r2 * 0.32;
      colors[i * 3] = col.r * b;
      colors[i * 3 + 1] = col.g * b;
      colors[i * 3 + 2] = col.b * b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 2.8,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    return { geometry: geo, material: mat };
  }, [glowTex]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  return (
    <group>
      <sprite position={[42, 8, -22]} scale={[38, 28, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#3A7BE0"
          transparent
          opacity={0.28}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <points geometry={geometry} material={material} />
    </group>
  );
}

/**
 * Faint distant field galaxies for authentic cosmic horizon depth.
 */
function DistantFieldGalaxies() {
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const items = useMemo(
    () => [
      { pos: [-80, 32, -120] as [number, number, number], scale: [18, 6, 1] as [number, number, number], color: '#A5BFFF', opacity: 0.24 },
      { pos: [74, -26, -115] as [number, number, number], scale: [14, 5, 1] as [number, number, number], color: '#D4B8FF', opacity: 0.2 },
      { pos: [12, 48, -135] as [number, number, number], scale: [20, 7, 1] as [number, number, number], color: '#FFE4C2', opacity: 0.18 },
      { pos: [-28, -42, -108] as [number, number, number], scale: [15, 5, 1] as [number, number, number], color: '#8DCFFF', opacity: 0.22 },
    ],
    [],
  );

  return (
    <group>
      {items.map((g, i) => (
        <sprite key={i} position={g.pos} scale={g.scale}>
          <spriteMaterial
            map={glowTex}
            color={g.color}
            transparent
            opacity={g.opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}

export function DeepSpace({ qualityProfile }: DeepSpaceProps) {
  return (
    <group>
      <Starfield count={qualityProfile.starCount} spread={280} galacticBand />
      <ShootingStars enabled={qualityProfile.shootingStarsEnabled} count={3} />
      <SpiralGalaxy
        starCount={qualityProfile.starCount}
        lensingEnabled={qualityProfile.lensingEnabled}
      />
      <EmissionNebulaRegion />
      <OpenStarCluster />
      <DistantFieldGalaxies />
    </group>
  );
}
