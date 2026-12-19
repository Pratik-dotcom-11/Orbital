import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getNebulaCloudTexture, getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import {
  getFilterPalette,
  noopRaycast,
  seeded,
  type NebulaEnvProps,
} from './nebulaEngine';

interface PillarNode {
  pos: [number, number, number];
  scale: [number, number, number];
  op: number;
  rot: number;
  rimScale: number;
}

/**
 * Eagle Nebula (M16) — "Pillars of Creation":
 * Three towering, naturally eroded vertical molecular dust trunks rising from a dense shelf,
 * glowing amber/gold along UV-eroded ionization edges with emerging stellar EGGs at pillar tips,
 * backed by a deep luminous cyan [O III] cavity and hot young cluster stars above.
 */
export function EagleNebula({
  spec,
  filter,
  brightness,
  starDensity,
  particleDensity,
  dustBudget,
}: NebulaEnvProps) {
  const groupRef = useRef<THREE.Group>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const pal = useMemo(() => getFilterPalette(spec, filter), [spec, filter]);

  const { texCyan, texAmber, texDark } = useMemo(
    () => ({
      texCyan: getNebulaCloudTexture(pal.primary, pal.accent, spec.seed + 0.8, false),
      texAmber: getNebulaCloudTexture(pal.secondary, '#FFB86E', spec.seed + 3.9, false),
      texDark: getNebulaCloudTexture('#090506', '#090506', spec.seed + 9.2, true),
    }),
    [pal.primary, pal.accent, pal.secondary, spec.seed],
  );

  // Three iconic sculpted pillars with natural curves, varying heights, and 3D depth separation
  const pillarNodes = useMemo<PillarNode[]>(
    () => [
      // LEFT TALLEST PILLAR (~4-5 ly) leaning gently toward upper-right
      { pos: [-4.6, -5.0, 0.2], scale: [5.6, 5.2, 1], op: 0.9, rot: -0.2, rimScale: 6.4 },
      { pos: [-4.2, -2.5, 0.45], scale: [4.8, 5.0, 1], op: 0.88, rot: -0.15, rimScale: 5.7 },
      { pos: [-3.9, 0.0, 0.7], scale: [4.1, 4.5, 1], op: 0.86, rot: -0.12, rimScale: 5.0 },
      { pos: [-3.6, 2.2, 0.85], scale: [3.4, 3.9, 1], op: 0.85, rot: -0.24, rimScale: 4.3 },
      { pos: [-3.3, 4.0, 1.0], scale: [2.5, 3.1, 1], op: 0.82, rot: -0.18, rimScale: 3.4 },
      // Small evaporating finger protruding near left crown
      { pos: [-2.3, 3.1, 0.9], scale: [1.9, 2.2, 1], op: 0.78, rot: -0.6, rimScale: 2.6 },

      // CENTER MEDIUM PILLAR
      { pos: [-0.3, -4.9, 0.8], scale: [4.9, 4.8, 1], op: 0.88, rot: -0.1, rimScale: 5.6 },
      { pos: [-0.1, -2.5, 1.05], scale: [4.0, 4.4, 1], op: 0.86, rot: -0.06, rimScale: 4.8 },
      { pos: [0.2, -0.3, 1.25], scale: [3.2, 3.7, 1], op: 0.85, rot: -0.18, rimScale: 4.0 },
      { pos: [0.55, 1.6, 1.35], scale: [2.2, 2.8, 1], op: 0.82, rot: -0.22, rimScale: 3.0 },

      // RIGHT SHORTER PILLAR
      { pos: [3.5, -5.0, -0.3], scale: [4.4, 4.5, 1], op: 0.86, rot: -0.25, rimScale: 5.2 },
      { pos: [3.8, -2.9, -0.1], scale: [3.5, 3.8, 1], op: 0.84, rot: -0.16, rimScale: 4.3 },
      { pos: [4.1, -1.0, 0.1], scale: [2.5, 3.0, 1], op: 0.8, rot: -0.28, rimScale: 3.3 },

      // Broad dark dust shelf grounding the base of all three pillars
      { pos: [-6.0, -6.2, 0.0], scale: [10.0, 5.4, 1], op: 0.84, rot: 0.1, rimScale: 10.6 },
      { pos: [0.0, -6.6, 0.2], scale: [12.5, 5.6, 1], op: 0.86, rot: -0.05, rimScale: 12.8 },
      { pos: [5.8, -6.2, -0.4], scale: [9.5, 5.0, 1], op: 0.82, rot: -0.14, rimScale: 10.0 },
    ],
    [],
  );

  const bgClouds = useMemo(
    () => [
      { pos: [0, 2.5, -6.5] as [number, number, number], scale: [32, 24, 1] as [number, number, number], tex: 'c', op: 0.34, rot: 0.4 },
      { pos: [-6.5, 5.0, -5.2] as [number, number, number], scale: [20, 16, 1] as [number, number, number], tex: 'c', op: 0.28, rot: 1.9 },
      { pos: [7.2, 3.8, -5.0] as [number, number, number], scale: [21, 16, 1] as [number, number, number], tex: 'c', op: 0.26, rot: 3.6 },
      { pos: [-3.5, -1.5, -3.2] as [number, number, number], scale: [18, 16, 1] as [number, number, number], tex: 'a', op: 0.22, rot: 0.8 },
      { pos: [3.2, -2.8, -3.4] as [number, number, number], scale: [18, 14, 1] as [number, number, number], tex: 'a', op: 0.24, rot: 2.5 },
    ],
    [],
  );

  const darkMats = useMemo(
    () =>
      pillarNodes.map(
        (n) =>
          new THREE.SpriteMaterial({
            map: texDark,
            color: '#0D0706',
            transparent: true,
            opacity: n.op,
            depthWrite: false,
            blending: THREE.NormalBlending,
            rotation: n.rot,
          }),
      ),
    [pillarNodes, texDark],
  );

  const rimMats = useMemo(
    () =>
      pillarNodes.map(
        (n) =>
          new THREE.SpriteMaterial({
            map: texAmber,
            transparent: true,
            opacity: Math.min(0.75, 0.3 * brightness),
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            rotation: n.rot + 0.3,
          }),
      ),
    [pillarNodes, texAmber, brightness],
  );

  const bgMats = useMemo(
    () =>
      bgClouds.map(
        (c) =>
          new THREE.SpriteMaterial({
            map: c.tex === 'c' ? texCyan : texAmber,
            transparent: true,
            opacity: Math.min(0.75, c.op * brightness),
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            rotation: c.rot,
          }),
      ),
    [bgClouds, texCyan, texAmber, brightness],
  );

  // Emerging protostars / EGGs at pillar crowns + NGC 6611 ionizing cluster above
  const eggStars = useMemo(
    () => [
      { pos: [-3.2, 4.9, 1.1] as [number, number, number], scale: 1.5, color: '#FFD6A3' },
      { pos: [-2.1, 3.6, 1.05] as [number, number, number], scale: 1.2, color: '#FFC98E' },
      { pos: [0.65, 2.35, 1.45] as [number, number, number], scale: 1.4, color: '#FFE4BC' },
      { pos: [4.2, -0.25, 0.25] as [number, number, number], scale: 1.2, color: '#FFD29E' },
      // Hot OB stars illuminating from upper-right cavity
      { pos: [4.8, 6.2, -2.5] as [number, number, number], scale: 2.8, color: '#D4F2FF' },
      { pos: [-1.8, 6.8, -2.8] as [number, number, number], scale: 2.4, color: '#E2F5FF' },
    ],
    [],
  );

  const { dustGeo, dustMat, starGeo, starMat } = useMemo(() => {
    const pCount = Math.max(400, Math.floor(dustBudget * 1.25 * particleDensity));
    const pos = new Float32Array(pCount * 3);
    const col = new Float32Array(pCount * 3);
    const cC = new THREE.Color(pal.accent);
    const cA = new THREE.Color(pal.secondary);
    const tmp = new THREE.Color();
    for (let i = 0; i < pCount; i++) {
      const r1 = seeded(i * 1.9 + spec.seed);
      const r2 = seeded(i * 3.7 + spec.seed);
      const r3 = seeded(i * 6.3 + spec.seed);
      pos[i * 3] = (r1 - 0.5) * 26;
      pos[i * 3 + 1] = (r2 - 0.5) * 18;
      pos[i * 3 + 2] = -6 + r3 * 10;
      tmp.copy(r2 > 0.45 ? cC : cA);
      const lum = (0.35 + r3 * 0.55) * Math.min(1.3, brightness);
      col[i * 3] = tmp.r * lum;
      col[i * 3 + 1] = tmp.g * lum;
      col[i * 3 + 2] = tmp.b * lum;
    }
    const gG = new THREE.BufferGeometry();
    gG.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    gG.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const gM = new THREE.PointsMaterial({
      size: 0.58,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const sCount = Math.max(80, Math.floor(220 * starDensity));
    const sPos = new Float32Array(sCount * 3);
    const sCol = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      const a = seeded(i * 2.5 + 88);
      const b = seeded(i * 4.1 + 88);
      const c = seeded(i * 7.3 + 88);
      sPos[i * 3] = (a - 0.5) * 28;
      sPos[i * 3 + 1] = (b - 0.38) * 18;
      sPos[i * 3 + 2] = -7 + c * 9;
      sCol[i * 3] = c > 0.7 ? 1.0 : 0.85;
      sCol[i * 3 + 1] = c > 0.7 ? 0.88 : 0.94;
      sCol[i * 3 + 2] = c > 0.7 ? 0.72 : 1.0;
    }
    const sG = new THREE.BufferGeometry();
    sG.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    sG.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    const sM = new THREE.PointsMaterial({
      size: 0.32,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { dustGeo: gG, dustMat: gM, starGeo: sG, starMat: sM };
  }, [dustBudget, particleDensity, starDensity, brightness, pal, spec.seed, glowTex]);

  useEffect(() => {
    return () => {
      darkMats.forEach((m) => m.dispose());
      rimMats.forEach((m) => m.dispose());
      bgMats.forEach((m) => m.dispose());
      dustGeo.dispose();
      dustMat.dispose();
      starGeo.dispose();
      starMat.dispose();
    };
  }, [darkMats, rimMats, bgMats, dustGeo, dustMat, starGeo, starMat]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += Math.min(delta, 0.05) * 0.007;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Background luminous [O III] cyan cavity */}
      {bgClouds.map((c, i) => (
        <sprite
          key={`bg-${i}`}
          material={bgMats[i]}
          position={c.pos}
          scale={c.scale}
          renderOrder={1}
          raycast={noopRaycast}
        />
      ))}

      {/* Ionized ambient particles */}
      <points geometry={dustGeo} material={dustMat} renderOrder={2} raycast={noopRaycast} />
      <points geometry={starGeo} material={starMat} renderOrder={2} raycast={noopRaycast} />

      {/* Warm UV-eroded ionization halos directly behind each pillar segment */}
      {pillarNodes.map((n, i) => (
        <sprite
          key={`rim-${i}`}
          material={rimMats[i]}
          position={[n.pos[0], n.pos[1] + 0.35, n.pos[2] - 0.3]}
          scale={[n.rimScale, n.rimScale * 1.05, 1]}
          renderOrder={3}
          raycast={noopRaycast}
        />
      ))}

      {/* Dense dark sculpted molecular dust pillars */}
      {pillarNodes.map((n, i) => (
        <sprite
          key={`pil-${i}`}
          material={darkMats[i]}
          position={n.pos}
          scale={n.scale}
          renderOrder={4}
          raycast={noopRaycast}
        />
      ))}

      {/* Emerging protostars / EGG tips & ionizing cluster OB stars */}
      {eggStars.map((st, i) => (
        <sprite
          key={`egg-${i}`}
          position={st.pos}
          scale={[st.scale, st.scale, 1]}
          renderOrder={5}
          raycast={noopRaycast}
        >
          <spriteMaterial
            map={glowTex}
            color={st.color}
            transparent
            opacity={0.95}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}
