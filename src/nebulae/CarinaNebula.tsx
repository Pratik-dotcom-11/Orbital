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

/**
 * Carina Nebula (NGC 3372) — Cosmic Cliffs & Eta Carinae:
 * Sweeping diagonal mountain-wall of warm golden-amber/rust gas towering beneath a cool
 * cobalt-cyan ionized upper cavity studded with hot OB stars, plus the twin-lobed blazing
 * outflow of hypergiant Eta Carinae in the upper-right sky.
 */
export function CarinaNebula({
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

  const { texBlue, texGold, texDark } = useMemo(
    () => ({
      texBlue: getNebulaCloudTexture(pal.primary, pal.accent, spec.seed + 1.1, false),
      texGold: getNebulaCloudTexture('#8F3D19', pal.secondary, spec.seed + 5.2, false),
      texDark: getNebulaCloudTexture('#140805', '#140805', spec.seed + 12.1, true),
    }),
    [pal.primary, pal.accent, pal.secondary, spec.seed],
  );

  // Vast Cosmic Cliffs sweeping across x = -16 .. +16
  const cliffSprites = useMemo(() => {
    const items: Array<{ pos: [number, number, number]; scale: [number, number, number]; kind: 'b' | 'g' | 'd'; op: number; rot: number }> = [];
    // Upper cool ionized blue sky
    items.push({ pos: [-9, 5.5, -6.2], scale: [26, 17, 1], kind: 'b', op: 0.34, rot: 0.3 });
    items.push({ pos: [2, 6.2, -7.0], scale: [28, 18, 1], kind: 'b', op: 0.3, rot: 2.2 });
    items.push({ pos: [11, 5.0, -5.8], scale: [24, 16, 1], kind: 'b', op: 0.32, rot: 4.1 });

    // Sculpted jagged golden-amber & dark molecular ridge ("Cosmic Cliffs")
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const x = (t - 0.5) * 32;
      const ridgeY = Math.sin(t * 5.2 + 0.6) * 2.1 + Math.cos(t * 11.4) * 0.9 - 1.2;
      const z = (seeded(i * 3.1 + 7) - 0.5) * 3.4;
      // Glowing ionized cliff crest
      items.push({
        pos: [x, ridgeY + 0.5, z - 0.6],
        scale: [9.5 + seeded(i * 5.3) * 4.5, 7.6 + seeded(i * 7.1) * 3.5, 1],
        kind: 'g',
        op: 0.42,
        rot: seeded(i * 2.9) * Math.PI * 2,
      });
      // Lower dense rust-brown molecular cliff wall
      items.push({
        pos: [x, ridgeY - 3.6, z + 0.8],
        scale: [10.5 + seeded(i * 4.1) * 4.5, 8.8 + seeded(i * 6.3) * 3.2, 1],
        kind: 'd',
        op: 0.72,
        rot: seeded(i * 8.3) * Math.PI * 2,
      });
    }
    return items;
  }, []);

  const mats = useMemo(
    () =>
      cliffSprites.map((c) =>
        new THREE.SpriteMaterial({
          map: c.kind === 'b' ? texBlue : c.kind === 'g' ? texGold : texDark,
          color: c.kind === 'd' ? '#1E0D08' : '#FFFFFF',
          transparent: true,
          opacity: c.kind === 'd' ? c.op : Math.min(0.8, c.op * brightness),
          depthWrite: false,
          blending: c.kind === 'd' ? THREE.NormalBlending : THREE.AdditiveBlending,
          rotation: c.rot,
        }),
      ),
    [cliffSprites, texBlue, texGold, texDark, brightness],
  );

  // Dust wisps steaming off the cliff ridge + rich embedded OB starfield
  const { wispGeo, wispMat, starGeo, starMat } = useMemo(() => {
    const pCount = Math.max(550, Math.floor(dustBudget * 1.7 * particleDensity));
    const pos = new Float32Array(pCount * 3);
    const col = new Float32Array(pCount * 3);
    const cG = new THREE.Color('#FFB875');
    const cB = new THREE.Color(pal.accent);
    const tmp = new THREE.Color();
    for (let i = 0; i < pCount; i++) {
      const r1 = seeded(i * 1.41 + spec.seed);
      const r2 = seeded(i * 2.89 + spec.seed);
      const r3 = seeded(i * 5.23 + spec.seed);
      const x = (r1 - 0.5) * 34;
      const ridgeY = Math.sin(r1 * 5.2 + 0.6) * 2.1 + Math.cos(r1 * 11.4) * 0.9 - 1.2;
      const y = ridgeY + (r2 - 0.32) * 11.5;
      const z = (r3 - 0.5) * 10.5;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      tmp.copy(y > ridgeY + 0.8 ? cB : cG);
      const lum = (0.38 + r3 * 0.58) * Math.min(1.3, brightness);
      col[i * 3] = tmp.r * lum;
      col[i * 3 + 1] = tmp.g * lum;
      col[i * 3 + 2] = tmp.b * lum;
    }
    const gG = new THREE.BufferGeometry();
    gG.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    gG.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const gM = new THREE.PointsMaterial({
      size: 0.65,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const sCount = Math.max(120, Math.floor(320 * starDensity));
    const sPos = new Float32Array(sCount * 3);
    const sCol = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      const a = seeded(i * 2.1 + 19);
      const b = seeded(i * 3.7 + 19);
      const c = seeded(i * 6.1 + 19);
      sPos[i * 3] = (a - 0.5) * 36;
      sPos[i * 3 + 1] = (b - 0.3) * 18;
      sPos[i * 3 + 2] = -7 + c * 11;
      const blue = c > 0.35;
      sCol[i * 3] = blue ? 0.78 : 1.0;
      sCol[i * 3 + 1] = blue ? 0.92 : 0.85;
      sCol[i * 3 + 2] = blue ? 1.0 : 0.68;
    }
    const sG = new THREE.BufferGeometry();
    sG.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    sG.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    const sM = new THREE.PointsMaterial({
      size: 0.35,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { wispGeo: gG, wispMat: gM, starGeo: sG, starMat: sM };
  }, [dustBudget, particleDensity, starDensity, brightness, pal.accent, spec.seed, glowTex]);

  useEffect(() => {
    return () => {
      mats.forEach((m) => m.dispose());
      wispGeo.dispose();
      wispMat.dispose();
      starGeo.dispose();
      starMat.dispose();
    };
  }, [mats, wispGeo, wispMat, starGeo, starMat]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += Math.min(delta, 0.05) * 0.006;
    }
  });

  return (
    <group ref={groupRef}>
      {cliffSprites.map((c, i) => (
        <sprite
          key={i}
          material={mats[i]}
          position={c.pos}
          scale={c.scale}
          renderOrder={c.kind === 'b' ? 1 : c.kind === 'g' ? 2 : 3}
          raycast={noopRaycast}
        />
      ))}
      <points geometry={wispGeo} material={wispMat} renderOrder={4} raycast={noopRaycast} />
      <points geometry={starGeo} material={starMat} renderOrder={5} raycast={noopRaycast} />

      {/* Eta Carinae hypergiant twin-lobed Homunculus outflow */}
      <group position={[7.8, 4.8, -1.5]} rotation={[0.1, 0.2, -0.58]}>
        <sprite position={[0, 0.95, 0]} scale={[2.6, 3.0, 1]} renderOrder={5} raycast={noopRaycast}>
          <spriteMaterial map={glowTex} color="#FFB87A" transparent opacity={Math.min(0.85, 0.56 * brightness)} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        <sprite position={[0, -0.95, 0]} scale={[2.4, 2.8, 1]} renderOrder={5} raycast={noopRaycast}>
          <spriteMaterial map={glowTex} color="#FF9E64" transparent opacity={Math.min(0.85, 0.52 * brightness)} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        <sprite scale={[3.4, 3.4, 1]} renderOrder={6} raycast={noopRaycast}>
          <spriteMaterial map={glowTex} color="#FFF4E0" transparent opacity={0.96} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      </group>
    </group>
  );
}
