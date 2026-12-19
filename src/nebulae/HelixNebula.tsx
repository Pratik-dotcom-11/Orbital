import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import {
  getFilterPalette,
  noopRaycast,
  seeded,
  type NebulaEnvProps,
} from './nebulaEngine';

/**
 * Helix Nebula (NGC 7293) — "Eye of God":
 * Clearly distinct from the smaller Ring Nebula: vast concentric double-shell torus
 * framing a luminous aqua-blue cavity and central white dwarf, ringed by ~420 dense
 * radial *cometary knots* with bright cores and outward wind-swept dust tails.
 */
export function HelixNebula({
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

  const { shellGeo, shellMat, knotGeo, knotMat, tailGeo, tailMat, starGeo, starMat } = useMemo(() => {
    const pCount = Math.max(700, Math.floor(dustBudget * 1.65 * particleDensity));
    const sPos = new Float32Array(pCount * 3);
    const sCol = new Float32Array(pCount * 3);
    const cInner = new THREE.Color(pal.accent);
    const cMid = new THREE.Color(pal.primary);
    const cOuter = new THREE.Color(pal.secondary);
    const tmp = new THREE.Color();

    for (let i = 0; i < pCount; i++) {
      const u = seeded(i * 1.71 + spec.seed) * Math.PI * 2;
      const band = seeded(i * 3.19 + spec.seed);
      // Concentric double-ring halo: aqua center -> bright crimson-orange ring -> faint outer halo
      const rad =
        band < 0.25
          ? 2.2 + seeded(i * 5.1) * 2.8
          : band < 0.82
            ? 5.2 + (seeded(i * 7.3) - 0.5) * 3.2
            : 7.4 + seeded(i * 9.7) * 2.6;
      const z = (seeded(i * 11.1 + spec.seed) - 0.5) * (band < 0.25 ? 2.6 : 4.2);
      sPos[i * 3] = Math.cos(u) * rad * 1.06;
      sPos[i * 3 + 1] = Math.sin(u) * rad * 0.96;
      sPos[i * 3 + 2] = z;

      if (rad < 4.5) {
        tmp.copy(cInner).lerp(cMid, (rad - 2.0) / 2.5);
      } else if (rad < 7.2) {
        tmp.copy(cMid).lerp(cOuter, (rad - 4.5) / 2.7);
      } else {
        tmp.copy(cOuter).multiplyScalar(0.65);
      }
      const lum = (0.42 + seeded(i * 13.7) * 0.54) * Math.min(1.35, brightness);
      sCol[i * 3] = tmp.r * lum;
      sCol[i * 3 + 1] = tmp.g * lum;
      sCol[i * 3 + 2] = tmp.b * lum;
    }

    const shG = new THREE.BufferGeometry();
    shG.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    shG.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    const shM = new THREE.PointsMaterial({
      size: 1.05,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Signature radial COMETARY KNOTS (bright dense gas heads + outward-pointing wispy tails)
    const knotCount = Math.max(200, Math.floor(420 * particleDensity));
    const kPos = new Float32Array(knotCount * 3);
    const kCol = new Float32Array(knotCount * 3);
    const tPos = new Float32Array(knotCount * 2 * 3);
    const tCol = new Float32Array(knotCount * 2 * 3);

    for (let i = 0; i < knotCount; i++) {
      const ang = (i / knotCount) * Math.PI * 2 + (seeded(i * 2.9 + 3) - 0.5) * 0.08;
      const headR = 3.8 + seeded(i * 5.7 + 3) * 1.9;
      const tailLen = 1.2 + seeded(i * 7.9 + 3) * 2.1;
      const z = (seeded(i * 4.3 + 3) - 0.5) * 2.4;

      const hx = Math.cos(ang) * headR * 1.06;
      const hy = Math.sin(ang) * headR * 0.96;
      const tx = Math.cos(ang) * (headR + tailLen) * 1.06;
      const ty = Math.sin(ang) * (headR + tailLen) * 0.96;

      kPos[i * 3] = hx;
      kPos[i * 3 + 1] = hy;
      kPos[i * 3 + 2] = z;
      kCol[i * 3] = 1.0;
      kCol[i * 3 + 1] = 0.88;
      kCol[i * 3 + 2] = 0.72;

      tPos[i * 6] = hx;
      tPos[i * 6 + 1] = hy;
      tPos[i * 6 + 2] = z;
      tPos[i * 6 + 3] = tx;
      tPos[i * 6 + 4] = ty;
      tPos[i * 6 + 5] = z * 1.15;

      tCol[i * 6] = cOuter.r * 0.85;
      tCol[i * 6 + 1] = cOuter.g * 0.72;
      tCol[i * 6 + 2] = cOuter.b * 0.52;
      tCol[i * 6 + 3] = cOuter.r * 0.06;
      tCol[i * 6 + 4] = cOuter.g * 0.06;
      tCol[i * 6 + 5] = cOuter.b * 0.06;
    }

    const kG = new THREE.BufferGeometry();
    kG.setAttribute('position', new THREE.BufferAttribute(kPos, 3));
    kG.setAttribute('color', new THREE.BufferAttribute(kCol, 3));
    const kM = new THREE.PointsMaterial({
      size: 0.24,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: Math.min(0.95, 0.82 * brightness),
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const tG = new THREE.BufferGeometry();
    tG.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
    tG.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
    const tM = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: Math.min(0.75, 0.45 * brightness),
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const starCount = Math.max(90, Math.floor(240 * starDensity));
    const stPos = new Float32Array(starCount * 3);
    const stCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      stPos[i * 3] = (seeded(i * 2.1 + 71) - 0.5) * 34;
      stPos[i * 3 + 1] = (seeded(i * 3.9 + 71) - 0.5) * 26;
      stPos[i * 3 + 2] = (seeded(i * 6.5 + 71) - 0.5) * 24;
      stCol[i * 3] = 0.9;
      stCol[i * 3 + 1] = 0.94;
      stCol[i * 3 + 2] = 1.0;
    }
    const stG = new THREE.BufferGeometry();
    stG.setAttribute('position', new THREE.BufferAttribute(stPos, 3));
    stG.setAttribute('color', new THREE.BufferAttribute(stCol, 3));
    const stM = new THREE.PointsMaterial({
      size: 0.28,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { shellGeo: shG, shellMat: shM, knotGeo: kG, knotMat: kM, tailGeo: tG, tailMat: tM, starGeo: stG, starMat: stM };
  }, [dustBudget, particleDensity, starDensity, brightness, pal, spec.seed, glowTex]);

  useEffect(() => {
    return () => {
      shellGeo.dispose();
      shellMat.dispose();
      knotGeo.dispose();
      knotMat.dispose();
      tailGeo.dispose();
      tailMat.dispose();
      starGeo.dispose();
      starMat.dispose();
    };
  }, [shellGeo, shellMat, knotGeo, knotMat, tailGeo, tailMat, starGeo, starMat]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.z += Math.min(delta, 0.05) * 0.008;
    }
  });

  return (
    <group ref={groupRef} rotation={[0.18, 0.12, 0]}>
      {/* Luminous aqua-blue interior glow */}
      <sprite scale={[12.5, 11.4, 1]} renderOrder={1} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color={pal.accent}
          transparent
          opacity={Math.min(0.45, 0.24 * brightness)}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <points geometry={shellGeo} material={shellMat} renderOrder={2} raycast={noopRaycast} />
      <lineSegments geometry={tailGeo} material={tailMat} renderOrder={3} raycast={noopRaycast} />
      <points geometry={knotGeo} material={knotMat} renderOrder={4} raycast={noopRaycast} />
      <points geometry={starGeo} material={starMat} renderOrder={1} raycast={noopRaycast} />

      {/* Central white dwarf */}
      <sprite scale={[1.45, 1.45, 1]} renderOrder={5} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color={pal.core}
          transparent
          opacity={0.96}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}
