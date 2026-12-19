import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getNebulaCloudTexture, getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import {
  getFilterPalette,
  getHorseheadTextures,
  noopRaycast,
  seeded,
  type NebulaEnvProps,
} from './nebulaEngine';

/**
 * Horsehead Nebula (Barnard 33 & IC 434):
 * Unmistakable dark molecular Horsehead silhouette sculpted with 5 layered depth slices
 * and a delicate UV-eroded ridge rim glow, rising out of a dense dark dust shelf directly
 * in front of the glowing crimson H-alpha emission curtain of IC 434 lit by Sigma Orionis.
 */
export function HorseheadNebula({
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
  const { silhouette, rimGlow } = useMemo(() => getHorseheadTextures(), []);

  const { texCurtain, texPink, texDarkBase } = useMemo(
    () => ({
      texCurtain: getNebulaCloudTexture(pal.primary, pal.secondary, spec.seed + 1.2, false),
      texPink: getNebulaCloudTexture(pal.secondary, pal.accent, spec.seed + 4.8, false),
      texDarkBase: getNebulaCloudTexture('#070306', '#070306', spec.seed + 9.4, true),
    }),
    [pal.primary, pal.secondary, pal.accent, spec.seed],
  );

  // Luminous crimson IC 434 emission curtain behind the dark Horsehead pillar
  const backdrop = useMemo(
    () => [
      { pos: [-5.5, 4.2, -5.2] as [number, number, number], scale: [24, 15, 1] as [number, number, number], t: 'c', op: 0.48, rot: 0.12 },
      { pos: [4.2, 4.8, -5.8] as [number, number, number], scale: [25, 15, 1] as [number, number, number], t: 'c', op: 0.44, rot: -0.08 },
      { pos: [0.0, 2.5, -4.4] as [number, number, number], scale: [22, 13, 1] as [number, number, number], t: 'p', op: 0.42, rot: 0.05 },
      { pos: [-8.5, 1.8, -4.8] as [number, number, number], scale: [18, 14, 1] as [number, number, number], t: 'p', op: 0.36, rot: 1.4 },
      { pos: [8.8, 1.5, -4.9] as [number, number, number], scale: [18, 14, 1] as [number, number, number], t: 'p', op: 0.34, rot: 2.2 },
      // Broad dark molecular shelf anchoring Barnard 33 along the bottom
      { pos: [-5.8, -5.2, 0.8] as [number, number, number], scale: [16, 7.6, 1] as [number, number, number], t: 'd', op: 0.94, rot: 0.06 },
      { pos: [0.2, -5.4, 1.0] as [number, number, number], scale: [18, 7.8, 1] as [number, number, number], t: 'd', op: 0.95, rot: -0.04 },
      { pos: [6.4, -5.3, 0.7] as [number, number, number], scale: [16, 7.6, 1] as [number, number, number], t: 'd', op: 0.94, rot: -0.08 },
    ],
    [],
  );

  const bgMats = useMemo(
    () =>
      backdrop.map((b) =>
        new THREE.SpriteMaterial({
          map: b.t === 'd' ? texDarkBase : b.t === 'c' ? texCurtain : texPink,
          color: b.t === 'd' ? '#070306' : '#FFFFFF',
          transparent: true,
          opacity: b.t === 'd' ? b.op : Math.min(0.88, b.op * brightness),
          depthWrite: false,
          blending: b.t === 'd' ? THREE.NormalBlending : THREE.AdditiveBlending,
          rotation: b.rot,
        }),
      ),
    [backdrop, texCurtain, texPink, texDarkBase, brightness],
  );

  // 5 tightly spaced depth layers giving Barnard 33 subtle volumetric thickness from oblique angles
  const slices = useMemo(
    () => [
      { z: 0.55, s: 1.03, op: 0.72 },
      { z: 0.82, s: 1.01, op: 0.88 },
      { z: 1.08, s: 1.0, op: 0.98 },
      { z: 1.32, s: 0.985, op: 0.85 },
      { z: 1.54, s: 0.96, op: 0.55 },
    ],
    [],
  );

  const sliceMats = useMemo(
    () =>
      slices.map(
        (sl) =>
          new THREE.SpriteMaterial({
            map: silhouette,
            transparent: true,
            opacity: sl.op,
            depthWrite: false,
            blending: THREE.NormalBlending,
          }),
      ),
    [slices, silhouette],
  );

  const { stripeGeo, stripeMat, starGeo, starMat } = useMemo(() => {
    // Vertical ionized gas wisps behind Barnard 33 (classic IC 434 striations)
    const pCount = Math.max(420, Math.floor(dustBudget * 1.1 * particleDensity));
    const pos = new Float32Array(pCount * 3);
    const col = new Float32Array(pCount * 3);
    const cRed = new THREE.Color(pal.secondary);
    const cAcc = new THREE.Color(pal.accent);
    const tmp = new THREE.Color();
    for (let i = 0; i < pCount; i++) {
      const r1 = seeded(i * 1.9 + spec.seed);
      const r2 = seeded(i * 3.7 + spec.seed);
      const r3 = seeded(i * 6.1 + spec.seed);
      pos[i * 3] = (r1 - 0.5) * 28;
      pos[i * 3 + 1] = -2.2 + r2 * 11.2;
      pos[i * 3 + 2] = -6.0 + r3 * 4.5;
      tmp.copy(cRed).lerp(cAcc, r2 * 0.45);
      const lum = (0.35 + r2 * 0.55) * Math.min(1.3, brightness);
      col[i * 3] = tmp.r * lum;
      col[i * 3 + 1] = tmp.g * lum;
      col[i * 3 + 2] = tmp.b * lum;
    }
    const gG = new THREE.BufferGeometry();
    gG.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    gG.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const gM = new THREE.PointsMaterial({
      size: 0.72,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const sCount = Math.max(90, Math.floor(240 * starDensity));
    const sPos = new Float32Array(sCount * 3);
    const sCol = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      const a = seeded(i * 2.3 + 12);
      const b = seeded(i * 4.9 + 12);
      const c = seeded(i * 7.1 + 12);
      sPos[i * 3] = (a - 0.5) * 32;
      sPos[i * 3 + 1] = (b - 0.35) * 20;
      sPos[i * 3 + 2] = -7.5 + c * 6.5;
      sCol[i * 3] = c > 0.65 ? 1.0 : 0.85;
      sCol[i * 3 + 1] = c > 0.65 ? 0.88 : 0.94;
      sCol[i * 3 + 2] = c > 0.65 ? 0.78 : 1.0;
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

    return { stripeGeo: gG, stripeMat: gM, starGeo: sG, starMat: sM };
  }, [dustBudget, particleDensity, starDensity, brightness, pal, spec.seed, glowTex]);

  useEffect(() => {
    return () => {
      bgMats.forEach((m) => m.dispose());
      sliceMats.forEach((m) => m.dispose());
      stripeGeo.dispose();
      stripeMat.dispose();
      starGeo.dispose();
      starMat.dispose();
    };
  }, [bgMats, sliceMats, stripeGeo, stripeMat, starGeo, starMat]);

  useFrame((_, delta) => {
    // Keep rotation subtle so the iconic Horsehead silhouette remains immediately readable
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(performance.now() * 0.00018) * 0.08;
      groupRef.current.rotation.x += Math.min(delta, 0.05) * 0;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Background stars & crimson IC 434 emission curtain */}
      <points geometry={starGeo} material={starMat} renderOrder={0} raycast={noopRaycast} />
      {backdrop.map((b, i) => (
        <sprite
          key={`b-${i}`}
          material={bgMats[i]}
          position={b.pos}
          scale={b.scale}
          renderOrder={b.t === 'd' ? 4 : 1}
          raycast={noopRaycast}
        />
      ))}
      <points geometry={stripeGeo} material={stripeMat} renderOrder={2} raycast={noopRaycast} />

      {/* Warm subtle reflection nebula glow inspired by nearby NGC 2023 */}
      <sprite position={[-6.8, -3.2, -1.8]} scale={[7.2, 6.2, 1]} renderOrder={3} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#FFD699"
          transparent
          opacity={Math.min(0.45, 0.24 * brightness)}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* UV-eroded glowing crest rim directly behind Barnard 33 */}
      <sprite position={[0.1, 0.5, 0.45]} scale={[9.8, 10.6, 1]} renderOrder={3} raycast={noopRaycast}>
        <spriteMaterial
          map={rimGlow}
          transparent
          opacity={Math.min(0.95, 0.72 * brightness)}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Multi-slice 3D dark molecular Horsehead silhouette (Barnard 33) */}
      {slices.map((sl, i) => (
        <sprite
          key={`hh-${i}`}
          material={sliceMats[i]}
          position={[0.1, 0.45, sl.z]}
          scale={[9.6 * sl.s, 10.4 * sl.s, 1]}
          renderOrder={5}
          raycast={noopRaycast}
        />
      ))}

      {/* Sigma Orionis starlight illuminating the top edge from above */}
      <sprite position={[-3.2, 8.2, -2.5]} scale={[4.2, 4.2, 1]} renderOrder={6} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#E4F3FF"
          transparent
          opacity={0.94}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}
