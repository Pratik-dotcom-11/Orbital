import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getNebulaById, type NebulaFilterMode } from '@/src/data/nebulaData';
import { getNebulaCloudTexture, getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import { Starfield } from '@/src/objects/Starfield';
import { DeepSpaceSky } from '@/src/objects/DeepSpaceSky';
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
 * Uses strictly camera-facing volumetric sprites + organic dark dust extinction clouds +
 * 3D ionized particle filaments so orbiting from ANY angle reveals seamless depth with zero planes.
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

  // Baked feathered volumetric cloud textures cached by palette & seed
  const cloudTexA = useMemo(() => getNebulaCloudTexture(c1, c2, spec.seed, false), [c1, c2, spec.seed]);
  const cloudTexB = useMemo(() => getNebulaCloudTexture(c2, c3, spec.seed + 3.1, false), [c2, c3, spec.seed]);
  const darkDustTex = useMemo(() => getNebulaCloudTexture('#050308', '#050308', spec.seed + 7.7, true), [spec.seed]);

  // Camera-facing volumetric sprite strata for seamless 3D parallax from every viewing angle
  const layers = useMemo(() => {
    const count = Math.min(16, Math.max(9, qualityProfile.nebulaLayers + 3));
    return Array.from({ length: count }, (_, i) => {
      const a = seeded(i * 3.1 + spec.seed);
      const b = seeded(i * 5.7 + spec.seed);
      const c = seeded(i * 7.3 + spec.seed);
      const z = (i / count - 0.5) * 16;
      return {
        key: i,
        pos: [(a - 0.5) * 15, (b - 0.5) * 9.5, z] as [number, number, number],
        scale: [17 + a * 16, 14 + b * 13, 1] as [number, number, number],
        rotation: c * Math.PI * 2,
        useB: i % 2 === 1,
        opacity: 0.19 + (1 - Math.abs(z) / 12) * 0.16,
      };
    });
  }, [qualityProfile.nebulaLayers, spec.seed]);

  const layerMaterials = useMemo(
    () =>
      layers.map(
        (l) =>
          new THREE.SpriteMaterial({
            map: l.useB ? cloudTexB : cloudTexA,
            transparent: true,
            opacity: l.opacity,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            rotation: l.rotation,
          }),
      ),
    [layers, cloudTexA, cloudTexB],
  );

  // Soft dark molecular dust extinction puffs for Eagle Pillars / Carina / Horsehead (no cones/cylinders!)
  const dustPuffs = useMemo(() => {
    if (spec.archetype === 'pillars') {
      return [
        // Three sweeping dust columns built from soft feathered dark clouds
        { pos: [-3.4, -2.5, 2.2] as [number, number, number], scale: [5.4, 7.6, 1] as [number, number, number], op: 0.72, rot: -0.2 },
        { pos: [-2.8, 0.9, 2.4] as [number, number, number], scale: [4.2, 6.2, 1] as [number, number, number], op: 0.68, rot: -0.15 },
        { pos: [-2.3, 3.3, 2.5] as [number, number, number], scale: [2.8, 4.2, 1] as [number, number, number], op: 0.62, rot: -0.1 },
        { pos: [0.3, -2.8, 2.7] as [number, number, number], scale: [4.8, 6.8, 1] as [number, number, number], op: 0.7, rot: -0.12 },
        { pos: [0.8, 0.2, 2.8] as [number, number, number], scale: [3.4, 5.2, 1] as [number, number, number], op: 0.64, rot: -0.08 },
        { pos: [3.3, -2.9, 1.9] as [number, number, number], scale: [4.2, 5.6, 1] as [number, number, number], op: 0.66, rot: -0.22 },
        { pos: [3.8, -0.8, 2.0] as [number, number, number], scale: [2.9, 4.0, 1] as [number, number, number], op: 0.6, rot: -0.18 },
      ];
    }
    if (spec.archetype === 'dark-silhouette') {
      return [
        // Organic Barnard 33 dark nebula silhouette
        { pos: [-1.1, -3.1, 3.1] as [number, number, number], scale: [7.4, 6.2, 1] as [number, number, number], op: 0.84, rot: -0.15 },
        { pos: [-0.6, -0.5, 3.2] as [number, number, number], scale: [5.2, 5.8, 1] as [number, number, number], op: 0.86, rot: -0.1 },
        { pos: [-0.1, 2.1, 3.3] as [number, number, number], scale: [4.4, 4.0, 1] as [number, number, number], op: 0.84, rot: -0.4 },
        { pos: [1.6, 2.4, 3.3] as [number, number, number], scale: [3.8, 2.9, 1] as [number, number, number], op: 0.82, rot: -0.85 },
      ];
    }
    return [];
  }, [spec.archetype]);

  const darkDustMaterials = useMemo(
    () =>
      dustPuffs.map(
        (d) =>
          new THREE.SpriteMaterial({
            map: darkDustTex,
            color: '#060308',
            transparent: true,
            opacity: d.op,
            depthWrite: false,
            blending: THREE.NormalBlending,
            rotation: d.rot,
          }),
      ),
    [dustPuffs, darkDustTex],
  );

  // 3D ionized gas & dust particle cloud matching archetype
  const { particleGeo, particleMat, shellGeo, shellMat } = useMemo(() => {
    const pCount = Math.max(1200, Math.floor(qualityProfile.dustCount * 1.6));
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
        const ringR =
          (spec.archetype === 'eye-helix' ? 6.2 : 4.8) +
          (r2 - 0.5) * (spec.archetype === 'eye-helix' ? 4.4 : 2.8);
        const depth = (r3 - 0.5) * (spec.archetype === 'eye-helix' ? 4.0 : 5.6);
        positions[i * 3] = Math.cos(theta) * ringR;
        positions[i * 3 + 1] = Math.sin(theta) * ringR;
        positions[i * 3 + 2] = depth;
        const t = Math.abs(r2 - 0.5) * 2;
        tmp.copy(colC).lerp(colB, t);
      } else if (spec.archetype === 'supernova-web') {
        const theta = r1 * Math.PI * 2;
        const phi = Math.acos(2 * r2 - 1);
        const rad = 3.6 + Math.pow(r3, 0.45) * 9.5;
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
      size: spec.archetype === 'ring-torus' ? 0.52 : 0.68,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    // Subtle dense ionized torus ring shell built from soft particle clouds (no hard mesh rim)
    let sGeo: THREE.BufferGeometry | null = null;
    let sMat: THREE.PointsMaterial | null = null;
    if (spec.archetype === 'ring-torus' || spec.archetype === 'eye-helix') {
      const sCount = 900;
      const sPos = new Float32Array(sCount * 3);
      const sCol = new Float32Array(sCount * 3);
      const R = spec.archetype === 'eye-helix' ? 6.2 : 4.8;
      for (let i = 0; i < sCount; i++) {
        const u = seeded(i * 5.3 + spec.seed) * Math.PI * 2;
        const v = seeded(i * 9.1 + spec.seed) * Math.PI * 2;
        const tube = 0.8 + seeded(i * 3.7 + spec.seed) * 1.15;
        sPos[i * 3] = (R + tube * Math.cos(v)) * Math.cos(u);
        sPos[i * 3 + 1] = (R + tube * Math.cos(v)) * Math.sin(u);
        sPos[i * 3 + 2] = tube * Math.sin(v) * 1.35;
        tmp.copy(colB).lerp(colC, (Math.cos(v) + 1) * 0.5);
        sCol[i * 3] = tmp.r;
        sCol[i * 3 + 1] = tmp.g;
        sCol[i * 3 + 2] = tmp.b;
      }
      sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
      sGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
      sMat = new THREE.PointsMaterial({
        size: 1.45,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
    }

    return { particleGeo: pGeo, particleMat: pMat, shellGeo: sGeo, shellMat: sMat };
  }, [c1, c2, c3, qualityProfile.dustCount, spec.archetype, spec.seed, glowTex]);

  useEffect(() => {
    return () => {
      layerMaterials.forEach((m) => m.dispose());
      darkDustMaterials.forEach((m) => m.dispose());
      particleGeo.dispose();
      particleMat.dispose();
      shellGeo?.dispose();
      shellMat?.dispose();
    };
  }, [layerMaterials, darkDustMaterials, particleGeo, particleMat, shellGeo, shellMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (groupRef.current) {
      groupRef.current.rotation.y += dt * 0.012;
    }
    if (pulsarRef.current && spec.id === 'crab-m1') {
      const pulse = 0.8 + 0.35 * Math.sin(state.clock.elapsedTime * 10.5);
      pulsarRef.current.scale.set(2.8 * pulse, 2.8 * pulse, 1);
    }
  });

  return (
    <group>
      <DeepSpaceSky />
      <Starfield count={qualityProfile.starCount} spread={260} galacticBand />

      <group ref={groupRef}>
        {/* Strictly camera-facing volumetric gas clouds */}
        {layers.map((l, idx) => (
          <sprite
            key={l.key}
            material={layerMaterials[idx]}
            position={l.pos}
            scale={l.scale}
            renderOrder={1}
            raycast={noopRaycast}
          />
        ))}

        {/* Dense ionized particle filaments */}
        <points geometry={particleGeo} material={particleMat} renderOrder={2} raycast={noopRaycast} />

        {/* Soft particle-based luminous shell (M57 Ring / NGC 7293 Helix) */}
        {shellGeo && shellMat && (
          <points geometry={shellGeo} material={shellMat} rotation={[0.25, 0.2, 0]} renderOrder={2} raycast={noopRaycast} />
        )}

        {/* Organic dark molecular dust columns / Barnard 33 silhouette */}
        {dustPuffs.map((d, idx) => (
          <sprite
            key={`dust-${idx}`}
            material={darkDustMaterials[idx]}
            position={d.pos}
            scale={d.scale}
            renderOrder={3}
            raycast={noopRaycast}
          />
        ))}

        {/* Central energizing star cluster / white dwarf / pulsar */}
        <sprite ref={pulsarRef} scale={[3.4, 3.4, 1]} renderOrder={4} raycast={noopRaycast}>
          <spriteMaterial
            map={glowTex}
            color={spec.coreColor}
            transparent
            opacity={0.9}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <sprite scale={[12, 12, 1]} renderOrder={2} raycast={noopRaycast}>
          <spriteMaterial
            map={glowTex}
            color={c3}
            transparent
            opacity={0.25}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      </group>
    </group>
  );
}
