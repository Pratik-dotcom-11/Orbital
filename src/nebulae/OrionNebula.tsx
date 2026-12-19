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
 * Orion Nebula (M42 / NGC 1976):
 * Asymmetric glowing blister cavity sculpted by the four OB stars of the Trapezium Cluster,
 * blue-violet reflection bowl, sweeping magenta/crimson H-alpha outer arcs, and the dark
 * "Fishmouth" molecular dust bay encroaching across the bright central core.
 */
export function OrionNebula({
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

  const { texBlueViolet, texMagenta, texDarkDust } = useMemo(
    () => ({
      texBlueViolet: getNebulaCloudTexture(pal.accent, pal.primary, spec.seed + 0.5, false),
      texMagenta: getNebulaCloudTexture(pal.primary, pal.secondary, spec.seed + 4.2, false),
      texDarkDust: getNebulaCloudTexture('#050208', '#050208', spec.seed + 8.1, true),
    }),
    [pal.accent, pal.primary, pal.secondary, spec.seed],
  );

  // Asymmetric layered gas clouds forming a glowing open bowl (bright off-center core)
  const clouds = useMemo(
    () => [
      // Inner blue-violet reflection cavity around Trapezium
      { pos: [0.6, 0.2, -0.8] as [number, number, number], scale: [12, 10, 1] as [number, number, number], tex: 'bv', op: 0.44, rot: 0.4 },
      { pos: [1.8, -1.2, -1.6] as [number, number, number], scale: [14, 11, 1] as [number, number, number], tex: 'bv', op: 0.34, rot: 2.1 },
      { pos: [-1.4, 1.8, -2.2] as [number, number, number], scale: [13, 9.5, 1] as [number, number, number], tex: 'bv', op: 0.28, rot: 4.3 },
      // Sweeping magenta / crimson H-alpha ionization arcs framing the cavity
      { pos: [4.8, 3.2, -3.5] as [number, number, number], scale: [18, 13, 1] as [number, number, number], tex: 'mg', op: 0.32, rot: 0.9 },
      { pos: [6.2, -2.4, -2.8] as [number, number, number], scale: [19, 14, 1] as [number, number, number], tex: 'mg', op: 0.3, rot: 3.1 },
      { pos: [-5.6, -3.4, -3.2] as [number, number, number], scale: [20, 15, 1] as [number, number, number], tex: 'mg', op: 0.32, rot: 1.8 },
      { pos: [-3.8, 5.2, -4.4] as [number, number, number], scale: [22, 14, 1] as [number, number, number], tex: 'mg', op: 0.26, rot: 5.2 },
      { pos: [0.5, -5.8, -4.2] as [number, number, number], scale: [24, 13, 1] as [number, number, number], tex: 'mg', op: 0.24, rot: 2.7 },
      // Background billowing outer molecular glow
      { pos: [0, 0.5, -7.2] as [number, number, number], scale: [32, 24, 1] as [number, number, number], tex: 'mg', op: 0.19, rot: 0.2 },
      { pos: [-6.5, 0.5, -6.2] as [number, number, number], scale: [24, 18, 1] as [number, number, number], tex: 'bv', op: 0.16, rot: 3.8 },
      // Iconic dark "Fishmouth" molecular dust bay cutting in from the left-upper flank
      { pos: [-3.6, 1.5, 2.2] as [number, number, number], scale: [9.5, 5.6, 1] as [number, number, number], tex: 'dk', op: 0.78, rot: -0.28 },
      { pos: [-6.4, 2.2, 2.5] as [number, number, number], scale: [10.5, 7.2, 1] as [number, number, number], tex: 'dk', op: 0.82, rot: -0.12 },
      { pos: [-1.8, 0.8, 2.1] as [number, number, number], scale: [4.8, 3.2, 1] as [number, number, number], tex: 'dk', op: 0.68, rot: -0.42 },
      // Secondary dark dust wisps below core
      { pos: [2.8, -3.6, 2.4] as [number, number, number], scale: [8.5, 4.2, 1] as [number, number, number], tex: 'dk', op: 0.52, rot: 0.35 },
    ],
    [],
  );

  const materials = useMemo(
    () =>
      clouds.map((c) => {
        if (c.tex === 'dk') {
          return new THREE.SpriteMaterial({
            map: texDarkDust,
            color: '#060309',
            transparent: true,
            opacity: c.op,
            depthWrite: false,
            blending: THREE.NormalBlending,
            rotation: c.rot,
          });
        }
        return new THREE.SpriteMaterial({
          map: c.tex === 'bv' ? texBlueViolet : texMagenta,
          transparent: true,
          opacity: Math.min(0.85, c.op * brightness),
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          rotation: c.rot,
        });
      }),
    [clouds, texBlueViolet, texMagenta, texDarkDust, brightness],
  );

  // Trapezium OB star quartet + faint protoplanetary disk ("proplyd") sparkles
  const trapezium = useMemo(
    () => [
      { pos: [0.45, 0.35, 0.9] as [number, number, number], scale: 3.1, color: '#E8F6FF' },
      { pos: [0.95, 0.1, 0.7] as [number, number, number], scale: 2.3, color: '#C6E6FF' },
      { pos: [0.15, -0.05, 1.0] as [number, number, number], scale: 2.1, color: '#DCEEFF' },
      { pos: [0.68, 0.68, 0.8] as [number, number, number], scale: 1.8, color: '#BFDFFF' },
    ],
    [],
  );

  // 3D ionized gas filaments + young embedded stars
  const { gasGeo, gasMat, starGeo, starMat } = useMemo(() => {
    const pCount = Math.max(450, Math.floor(dustBudget * 1.5 * particleDensity));
    const pos = new Float32Array(pCount * 3);
    const col = new Float32Array(pCount * 3);
    const cBV = new THREE.Color(pal.accent);
    const cMg = new THREE.Color(pal.secondary);
    const cPr = new THREE.Color(pal.primary);
    const tmp = new THREE.Color();

    for (let i = 0; i < pCount; i++) {
      const r1 = seeded(i * 1.73 + spec.seed);
      const r2 = seeded(i * 3.11 + spec.seed);
      const r3 = seeded(i * 5.47 + spec.seed);
      // Asymmetric horseshoe blister open toward camera
      const ang = r1 * Math.PI * 2;
      const rad = 1.6 + Math.pow(r2, 0.68) * 14.5;
      const x = Math.cos(ang) * rad * 1.15 + (r3 - 0.5) * 3.2;
      const y = Math.sin(ang) * rad * 0.88 + Math.sin(x * 0.35) * 1.4;
      const z = -Math.pow(rad / 14, 1.2) * 3.6 + (r3 - 0.5) * 7.2;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      const t = Math.min(1, rad / 13);
      tmp.copy(cBV).lerp(cPr, t).lerp(cMg, Math.pow(t, 1.4));
      const lum = (0.42 + r3 * 0.58) * Math.min(1.4, brightness);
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
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const sCount = Math.max(90, Math.floor(240 * starDensity));
    const sPos = new Float32Array(sCount * 3);
    const sCol = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      const a = seeded(i * 2.17 + 44);
      const b = seeded(i * 4.53 + 44);
      const c = seeded(i * 6.89 + 44);
      const rad = Math.pow(a, 1.35) * 13.5;
      const th = b * Math.PI * 2;
      sPos[i * 3] = Math.cos(th) * rad;
      sPos[i * 3 + 1] = (c - 0.5) * 11.5;
      sPos[i * 3 + 2] = (seeded(i * 8.1) - 0.5) * 10;
      const warm = c > 0.72;
      sCol[i * 3] = warm ? 1.0 : 0.82;
      sCol[i * 3 + 1] = warm ? 0.84 : 0.92;
      sCol[i * 3 + 2] = warm ? 0.72 : 1.0;
    }
    const sG = new THREE.BufferGeometry();
    sG.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    sG.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    const sM = new THREE.PointsMaterial({
      size: 0.34,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { gasGeo: gG, gasMat: gM, starGeo: sG, starMat: sM };
  }, [dustBudget, particleDensity, starDensity, brightness, pal, spec.seed, glowTex]);

  useEffect(() => {
    return () => {
      materials.forEach((m) => m.dispose());
      gasGeo.dispose();
      gasMat.dispose();
      starGeo.dispose();
      starMat.dispose();
    };
  }, [materials, gasGeo, gasMat, starGeo, starMat]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += Math.min(delta, 0.05) * 0.008;
    }
  });

  return (
    <group ref={groupRef}>
      {clouds.map((c, idx) => (
        <sprite
          key={idx}
          material={materials[idx]}
          position={c.pos}
          scale={c.scale}
          renderOrder={c.tex === 'dk' ? 3 : 1}
          raycast={noopRaycast}
        />
      ))}
      <points geometry={gasGeo} material={gasMat} renderOrder={2} raycast={noopRaycast} />
      <points geometry={starGeo} material={starMat} renderOrder={4} raycast={noopRaycast} />

      {/* Central luminous Trapezium glow & four OB hero stars */}
      <sprite position={[0.55, 0.25, 0.5]} scale={[9.5, 8.2, 1]} renderOrder={2} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color={pal.core}
          transparent
          opacity={Math.min(0.65, 0.36 * brightness)}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      {trapezium.map((st, idx) => (
        <sprite key={`trap-${idx}`} position={st.pos} scale={[st.scale, st.scale, 1]} renderOrder={5} raycast={noopRaycast}>
          <spriteMaterial
            map={glowTex}
            color={st.color}
            transparent
            opacity={0.96}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}
