import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getNebulaById, type NebulaFilterMode } from '@/src/data/nebulaData';
import { getNebulaCloudTexture, getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import { Starfield } from '@/src/objects/Starfield';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import type { getQualitySettings } from '@/src/utils/webgl';

const noopRaycast = () => null;

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function getFilterColors(
  primary: string,
  secondary: string,
  accent: string,
  filter: NebulaFilterMode,
): [string, string, string] {
  if (filter === 'h-alpha') return ['#7A1424', '#FF4F64', '#FFB3BA'];
  if (filter === 'o-iii') return ['#0C4F6B', '#28C9E8', '#9BF0FF'];
  if (filter === 'infrared') return ['#6B2B0F', '#E8823A', '#FFD38A'];
  return [primary, secondary, accent];
}

interface NebulaExplorerSceneProps {
  qualityProfile: ReturnType<typeof getQualitySettings>;
}

/**
 * High-depth Nebula Exploration environment supporting all 8 catalog objects:
 * Orion (M42), Eagle (M16), Carina (NGC 3372), Crab (M1), Ring (M57),
 * Helix (NGC 7293), Horsehead (IC 434), and Lagoon (M8).
 * Uses baked additive volumetric textures + dense 3D particle strata for silky 60fps.
 */
export function NebulaExplorerScene({ qualityProfile }: NebulaExplorerSceneProps) {
  const activeNebulaId = useOrbitalStore((s) => s.activeNebulaId);
  const nebulaFilter = useOrbitalStore((s) => s.nebulaFilter);
  const spec = useMemo(() => getNebulaById(activeNebulaId), [activeNebulaId]);

  const groupRef = useRef<THREE.Group>(null);
  const pulsarRef = useRef<THREE.Sprite>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const [c1, c2, c3] = useMemo(
    () => getFilterColors(spec.primaryColor, spec.secondaryColor, spec.accentColor, nebulaFilter),
    [spec.primaryColor, spec.secondaryColor, spec.accentColor, nebulaFilter],
  );

  // Baked volumetric cloud textures cached by palette & seed
  const cloudTexA = useMemo(() => getNebulaCloudTexture(c1, c2, spec.seed), [c1, c2, spec.seed]);
  const cloudTexB = useMemo(() => getNebulaCloudTexture(c2, c3, spec.seed + 3.1), [c2, c3, spec.seed]);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  // Layered cloud planes for volumetric parallax depth
  const layers = useMemo(() => {
    const count = Math.min(12, Math.max(7, qualityProfile.nebulaLayers));
    return Array.from({ length: count }, (_, i) => {
      const a = seeded(i * 3.1 + spec.seed);
      const b = seeded(i * 5.7 + spec.seed);
      const c = seeded(i * 7.3 + spec.seed);
      const z = (i / count - 0.5) * 18;
      return {
        key: i,
        pos: [(a - 0.5) * 16, (b - 0.5) * 10, z] as [number, number, number],
        rot: [(c - 0.5) * 0.4, (a - 0.5) * 0.5, b * Math.PI * 2] as [number, number, number],
        scale: [22 + a * 18, 16 + b * 14, 1] as [number, number, number],
        useB: i % 2 === 1,
        opacity: 0.24 + (1 - Math.abs(z) / 14) * 0.22,
      };
    });
  }, [qualityProfile.nebulaLayers, spec.seed]);

  // 3D ionized gas & dust particle cloud matching archetype
  const { particleGeo, particleMat, torusGeo, torusMat } = useMemo(() => {
    const pCount = Math.max(900, Math.floor(qualityProfile.dustCount * 1.4));
    const positions = new Float32Array(pCount * 3);
    const colors = new Float32Array(pCount * 3);
    const colA = new THREE.Color(c1);
    const colB = new THREE.Color(c2);
    const colC = new THREE.Color(c3);
    const tmp = new THREE.Color();

    for (let i = 0; i < pCount; i++) {
      const r1 = seeded(i * 1.31 + spec.seed);
      const r2 = seeded(i * 2.71 + spec.seed);
      const r3 = seeded(i * 4.19 + spec.seed);

      if (spec.archetype === 'ring-torus' || spec.archetype === 'eye-helix') {
        const theta = r1 * Math.PI * 2;
        const ringR = (spec.archetype === 'eye-helix' ? 6.2 : 4.8) + (r2 - 0.5) * (spec.archetype === 'eye-helix' ? 4.4 : 2.8);
        const depth = (r3 - 0.5) * (spec.archetype === 'eye-helix' ? 4.0 : 6.2);
        positions[i * 3] = Math.cos(theta) * ringR;
        positions[i * 3 + 1] = Math.sin(theta) * ringR;
        positions[i * 3 + 2] = depth;
        const t = Math.abs(r2 - 0.5) * 2;
        tmp.copy(colC).lerp(colB, t);
      } else if (spec.archetype === 'supernova-web') {
        const theta = r1 * Math.PI * 2;
        const phi = Math.acos(2 * r2 - 1);
        const rad = 3.5 + Math.pow(r3, 0.45) * 9.5;
        positions[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = rad * Math.cos(phi) * 0.78;
        positions[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
        tmp.copy(r3 > 0.65 ? colB : colC).lerp(colA, r2 * 0.45);
      } else {
        const rad = Math.pow(r1, 0.65) * 18;
        const ang = r2 * Math.PI * 2;
        positions[i * 3] = Math.cos(ang) * rad;
        positions[i * 3 + 1] = (r3 - 0.5) * 12;
        positions[i * 3 + 2] = Math.sin(ang) * rad * 0.72;
        tmp.copy(colA).lerp(colB, r2).lerp(colC, Math.max(0, r3 - 0.55) * 1.4);
      }

      const b = 0.55 + r3 * 0.45;
      colors[i * 3] = tmp.r * b;
      colors[i * 3 + 1] = tmp.g * b;
      colors[i * 3 + 2] = tmp.b * b;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pMat = new THREE.PointsMaterial({
      size: spec.archetype === 'ring-torus' ? 0.42 : 0.58,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    const tGeo =
      spec.archetype === 'ring-torus' || spec.archetype === 'eye-helix'
        ? new THREE.TorusGeometry(spec.archetype === 'eye-helix' ? 6.2 : 4.8, 1.35, 16, 64)
        : null;
    const tMat = tGeo
      ? new THREE.MeshBasicMaterial({
          color: c2,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      : null;

    return { particleGeo: pGeo, particleMat: pMat, torusGeo: tGeo, torusMat: tMat };
  }, [c1, c2, c3, qualityProfile.dustCount, spec.archetype, spec.seed, glowTex]);

  useEffect(() => {
    return () => {
      planeGeo.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      torusGeo?.dispose();
      torusMat?.dispose();
    };
  }, [planeGeo, particleGeo, particleMat, torusGeo, torusMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (groupRef.current) {
      groupRef.current.rotation.y += dt * 0.014;
    }
    if (pulsarRef.current && spec.id === 'crab-m1') {
      const pulse = 0.8 + 0.35 * Math.sin(state.clock.elapsedTime * 10.5);
      pulsarRef.current.scale.set(2.8 * pulse, 2.8 * pulse, 1);
    }
  });

  return (
    <group>
      <Starfield count={qualityProfile.starCount} spread={260} galacticBand />

      <group ref={groupRef}>
        {/* Volumetric-feel baked cloud strata */}
        {layers.map((l) => (
          <mesh
            key={l.key}
            geometry={planeGeo}
            position={l.pos}
            rotation={l.rot}
            scale={l.scale}
            raycast={noopRaycast}
          >
            <meshBasicMaterial
              map={l.useB ? cloudTexB : cloudTexA}
              transparent
              opacity={l.opacity}
              depthWrite={false}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}

        {/* Dense ionized particle cloud */}
        <points geometry={particleGeo} material={particleMat} raycast={noopRaycast} />

        {/* Archetype: Planetary nebula luminous torus shell (M57 Ring / NGC 7293 Helix) */}
        {torusGeo && torusMat && (
          <mesh geometry={torusGeo} material={torusMat} rotation={[0.25, 0.2, 0]} raycast={noopRaycast} />
        )}

        {/* Archetype: Dark molecular dust columns (M16 Eagle Pillars / Carina Cliffs) */}
        {spec.archetype === 'pillars' && (
          <group position={[0, -2.5, 2.2]}>
            <mesh position={[-3.2, 0.5, 0.5]} rotation={[0.05, 0.1, -0.18]} raycast={noopRaycast}>
              <coneGeometry args={[2.1, 10.5, 10]} />
              <meshBasicMaterial color="#0A060E" transparent opacity={0.78} />
            </mesh>
            <mesh position={[0.4, -0.6, 1.0]} rotation={[-0.08, 0.2, -0.12]} raycast={noopRaycast}>
              <coneGeometry args={[1.65, 8.2, 10]} />
              <meshBasicMaterial color="#09060D" transparent opacity={0.76} />
            </mesh>
            <mesh position={[3.3, -1.6, 0.2]} rotation={[0.04, -0.15, -0.22]} raycast={noopRaycast}>
              <coneGeometry args={[1.35, 6.2, 10]} />
              <meshBasicMaterial color="#0A060E" transparent opacity={0.74} />
            </mesh>
          </group>
        )}

        {/* Archetype: Dark Barnard 33 molecular silhouette (Horsehead Nebula) */}
        {spec.archetype === 'dark-silhouette' && (
          <group position={[-0.8, -1.5, 3.2]}>
            <mesh position={[0, 0, 0]} rotation={[0, 0, -0.15]} raycast={noopRaycast}>
              <cylinderGeometry args={[1.6, 2.7, 7.6, 12]} />
              <meshBasicMaterial color="#080408" transparent opacity={0.92} />
            </mesh>
            <mesh position={[1.45, 2.6, 0.1]} rotation={[0, 0, -0.95]} raycast={noopRaycast}>
              <coneGeometry args={[1.45, 4.2, 10]} />
              <meshBasicMaterial color="#080408" transparent opacity={0.92} />
            </mesh>
          </group>
        )}

        {/* Central energizing star cluster / white dwarf / pulsar */}
        <sprite ref={pulsarRef} scale={[3.4, 3.4, 1]} raycast={noopRaycast}>
          <spriteMaterial
            map={glowTex}
            color={spec.coreColor}
            transparent
            opacity={0.9}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <sprite scale={[12, 12, 1]} raycast={noopRaycast}>
          <spriteMaterial
            map={glowTex}
            color={c3}
            transparent
            opacity={0.28}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      </group>
    </group>
  );
}
