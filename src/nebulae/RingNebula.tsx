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
 * Ring Nebula (M57 / NGC 6720) — Planetary Nebula:
 * Recognizable hollow elliptical barrel-shaped ring viewed slightly angled so the viewer
 * sees straight into its glowing blue-green [O III] interior framing the 120,000 K central
 * white dwarf, bordered by crimson-amber [N II]/H-alpha outer rings and delicate radial filaments.
 */
export function RingNebula({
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

  const { innerGeo, innerMat, outerGeo, outerMat, spokeGeo, spokeMat, starGeo, starMat } = useMemo(() => {
    const innerCount = Math.max(480, Math.floor(dustBudget * 1.15 * particleDensity));
    const iPos = new Float32Array(innerCount * 3);
    const iCol = new Float32Array(innerCount * 3);
    const cCyan = new THREE.Color(pal.primary);
    const cAqua = new THREE.Color(pal.accent);
    const tmp = new THREE.Color();

    // Inner elliptical [O III] cavity shell — clearly hollow center!
    for (let i = 0; i < innerCount; i++) {
      const u = seeded(i * 2.13 + spec.seed) * Math.PI * 2;
      const v = seeded(i * 4.57 + spec.seed) * Math.PI * 2;
      const rMajor = 3.5 + (seeded(i * 6.91) - 0.5) * 0.9;
      const rMinor = 0.65 + seeded(i * 8.13) * 0.95;
      const wobble = 1.0 + Math.sin(u * 5 + 0.8) * 0.045;
      iPos[i * 3] = (rMajor + rMinor * Math.cos(v)) * Math.cos(u) * 1.18 * wobble;
      iPos[i * 3 + 1] = (rMajor + rMinor * Math.cos(v)) * Math.sin(u) * 0.92 * wobble;
      iPos[i * 3 + 2] = rMinor * Math.sin(v) * 2.1; // barrel depth along axis
      tmp.copy(cAqua).lerp(cCyan, (Math.cos(v) + 1) * 0.5);
      const lum = (0.48 + seeded(i * 3.1) * 0.5) * Math.min(1.35, brightness);
      iCol[i * 3] = tmp.r * lum;
      iCol[i * 3 + 1] = tmp.g * lum;
      iCol[i * 3 + 2] = tmp.b * lum;
    }
    const iG = new THREE.BufferGeometry();
    iG.setAttribute('position', new THREE.BufferAttribute(iPos, 3));
    iG.setAttribute('color', new THREE.BufferAttribute(iCol, 3));
    const iM = new THREE.PointsMaterial({
      size: 0.78,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Outer crimson-amber [N II] / H-alpha filamentary barrel ring
    const outerCount = Math.max(600, Math.floor(dustBudget * 1.45 * particleDensity));
    const oPos = new Float32Array(outerCount * 3);
    const oCol = new Float32Array(outerCount * 3);
    const cRed = new THREE.Color(pal.secondary);
    const cGold = new THREE.Color('#FFAA5C');
    for (let i = 0; i < outerCount; i++) {
      const u = seeded(i * 1.89 + spec.seed + 21) * Math.PI * 2;
      const v = seeded(i * 3.71 + spec.seed + 21) * Math.PI * 2;
      const R = 4.9 + (seeded(i * 5.23) - 0.5) * 1.3;
      const tube = 0.5 + seeded(i * 7.41) * 1.05;
      const wob = 1.0 + Math.sin(u * 7.0 - 0.4) * 0.055 + Math.cos(u * 3.0) * 0.04;
      oPos[i * 3] = (R + tube * Math.cos(v)) * Math.cos(u) * 1.18 * wob;
      oPos[i * 3 + 1] = (R + tube * Math.cos(v)) * Math.sin(u) * 0.92 * wob;
      oPos[i * 3 + 2] = tube * Math.sin(v) * 1.8;
      tmp.copy(cRed).lerp(cGold, Math.max(0, Math.cos(v)) * 0.55);
      const lum = (0.45 + seeded(i * 9.2) * 0.55) * Math.min(1.35, brightness);
      oCol[i * 3] = tmp.r * lum;
      oCol[i * 3 + 1] = tmp.g * lum;
      oCol[i * 3 + 2] = tmp.b * lum;
    }
    const oG = new THREE.BufferGeometry();
    oG.setAttribute('position', new THREE.BufferAttribute(oPos, 3));
    oG.setAttribute('color', new THREE.BufferAttribute(oCol, 3));
    const oM = new THREE.PointsMaterial({
      size: 0.92,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Subtle radial ionization spokes bridging inner/outer rims
    const spokeCount = 140;
    const spPos = new Float32Array(spokeCount * 2 * 3);
    const spCol = new Float32Array(spokeCount * 2 * 3);
    for (let i = 0; i < spokeCount; i++) {
      const ang = (i / spokeCount) * Math.PI * 2 + (seeded(i * 3.1) - 0.5) * 0.04;
      const r0 = 3.2 + seeded(i * 5.7) * 0.7;
      const r1 = 5.4 + seeded(i * 7.9) * 1.4;
      const z0 = (seeded(i * 2.3) - 0.5) * 1.2;
      spPos[i * 6] = Math.cos(ang) * r0 * 1.18;
      spPos[i * 6 + 1] = Math.sin(ang) * r0 * 0.92;
      spPos[i * 6 + 2] = z0;
      spPos[i * 6 + 3] = Math.cos(ang) * r1 * 1.18;
      spPos[i * 6 + 4] = Math.sin(ang) * r1 * 0.92;
      spPos[i * 6 + 5] = z0 * 1.3;
      spCol[i * 6] = cCyan.r * 0.5;
      spCol[i * 6 + 1] = cCyan.g * 0.5;
      spCol[i * 6 + 2] = cCyan.b * 0.5;
      spCol[i * 6 + 3] = cRed.r * 0.28;
      spCol[i * 6 + 4] = cRed.g * 0.28;
      spCol[i * 6 + 5] = cRed.b * 0.28;
    }
    const spG = new THREE.BufferGeometry();
    spG.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
    spG.setAttribute('color', new THREE.BufferAttribute(spCol, 3));
    const spM = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: Math.min(0.45, 0.28 * brightness),
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const sCount = Math.max(80, Math.floor(200 * starDensity));
    const sPos = new Float32Array(sCount * 3);
    const sCol = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      sPos[i * 3] = (seeded(i * 2.3 + 55) - 0.5) * 30;
      sPos[i * 3 + 1] = (seeded(i * 4.7 + 55) - 0.5) * 24;
      sPos[i * 3 + 2] = (seeded(i * 6.9 + 55) - 0.5) * 24;
      sCol[i * 3] = 0.88;
      sCol[i * 3 + 1] = 0.94;
      sCol[i * 3 + 2] = 1.0;
    }
    const sG = new THREE.BufferGeometry();
    sG.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    sG.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    const sM = new THREE.PointsMaterial({
      size: 0.28,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return {
      innerGeo: iG,
      innerMat: iM,
      outerGeo: oG,
      outerMat: oM,
      spokeGeo: spG,
      spokeMat: spM,
      starGeo: sG,
      starMat: sM,
    };
  }, [dustBudget, particleDensity, starDensity, brightness, pal, spec.seed, glowTex]);

  useEffect(() => {
    return () => {
      innerGeo.dispose();
      innerMat.dispose();
      outerGeo.dispose();
      outerMat.dispose();
      spokeGeo.dispose();
      spokeMat.dispose();
      starGeo.dispose();
      starMat.dispose();
    };
  }, [innerGeo, innerMat, outerGeo, outerMat, spokeGeo, spokeMat, starGeo, starMat]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.z += Math.min(delta, 0.05) * 0.01;
    }
  });

  return (
    <group ref={groupRef} rotation={[0.38, -0.18, 0.22]}>
      {/* Faint luminous cavity glow leaving center clearly hollow */}
      <sprite scale={[10.5, 8.2, 1]} renderOrder={1} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color={pal.primary}
          transparent
          opacity={Math.min(0.28, 0.14 * brightness)}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <points geometry={innerGeo} material={innerMat} renderOrder={2} raycast={noopRaycast} />
      <lineSegments geometry={spokeGeo} material={spokeMat} renderOrder={2} raycast={noopRaycast} />
      <points geometry={outerGeo} material={outerMat} renderOrder={3} raycast={noopRaycast} />
      <points geometry={starGeo} material={starMat} renderOrder={1} raycast={noopRaycast} />

      {/* Central sizzling 120,000 K White Dwarf */}
      <sprite scale={[1.35, 1.35, 1]} renderOrder={5} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color={pal.core}
          transparent
          opacity={0.98}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}
