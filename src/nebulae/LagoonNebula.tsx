import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getNebulaCloudTexture, getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import {
  getFilterPalette,
  getHourglassCoreTexture,
  noopRaycast,
  seeded,
  type NebulaEnvProps,
} from './nebulaEngine';

/**
 * Lagoon Nebula (M8 / NGC 6523):
 * Wide luminous pink-magenta hydrogen emission nebula bisected dramatically by a curving
 * dark molecular dust channel ("the lagoon"). Hosts the fiercely glowing twisted Hourglass
 * core powered by Herschel 36 on the west flank and the young open star cluster NGC 6530 on the east.
 */
export function LagoonNebula({
  spec,
  filter,
  brightness,
  starDensity,
  particleDensity,
  dustBudget,
}: NebulaEnvProps) {
  const groupRef = useRef<THREE.Group>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const hourglassTex = useMemo(() => getHourglassCoreTexture(), []);
  const pal = useMemo(() => getFilterPalette(spec, filter), [spec, filter]);

  const { texPink, texBlue, texDark } = useMemo(
    () => ({
      texPink: getNebulaCloudTexture(pal.primary, pal.secondary, spec.seed + 0.6, false),
      texBlue: getNebulaCloudTexture(pal.primary, pal.accent, spec.seed + 5.1, false),
      texDark: getNebulaCloudTexture('#070208', '#070208', spec.seed + 9.9, true),
    }),
    [pal.primary, pal.secondary, pal.accent, spec.seed],
  );

  const clouds = useMemo(
    () => [
      // Western bright emission bank (hosts Hourglass)
      { pos: [-4.6, -0.2, -1.8] as [number, number, number], scale: [18, 15, 1] as [number, number, number], t: 'p', op: 0.42, rot: 0.5 },
      { pos: [-7.2, 2.4, -3.2] as [number, number, number], scale: [17, 13, 1] as [number, number, number], t: 'p', op: 0.34, rot: 2.1 },
      { pos: [-6.4, -3.6, -3.0] as [number, number, number], scale: [18, 12, 1] as [number, number, number], t: 'b', op: 0.24, rot: 3.9 },
      // Eastern emission bank (lit by cluster NGC 6530)
      { pos: [5.4, 0.8, -2.0] as [number, number, number], scale: [19, 15, 1] as [number, number, number], t: 'p', op: 0.38, rot: 1.2 },
      { pos: [7.6, -2.6, -3.4] as [number, number, number], scale: [18, 13, 1] as [number, number, number], t: 'b', op: 0.26, rot: 4.5 },
      { pos: [3.2, 4.6, -4.2] as [number, number, number], scale: [21, 13, 1] as [number, number, number], t: 'p', op: 0.28, rot: 2.8 },
      // Curving dark "Lagoon" dust lane dividing western & eastern lobes
      { pos: [-0.3, 3.2, 1.9] as [number, number, number], scale: [6.8, 5.2, 1] as [number, number, number], t: 'd', op: 0.82, rot: -0.45 },
      { pos: [0.6, 0.5, 2.1] as [number, number, number], scale: [6.2, 5.4, 1] as [number, number, number], t: 'd', op: 0.86, rot: -0.22 },
      { pos: [1.4, -2.2, 2.0] as [number, number, number], scale: [7.2, 5.2, 1] as [number, number, number], t: 'd', op: 0.84, rot: -0.58 },
      { pos: [2.2, -4.6, 1.8] as [number, number, number], scale: [8.8, 5.6, 1] as [number, number, number], t: 'd', op: 0.78, rot: -0.35 },
    ],
    [],
  );

  const mats = useMemo(
    () =>
      clouds.map((c) =>
        new THREE.SpriteMaterial({
          map: c.t === 'd' ? texDark : c.t === 'p' ? texPink : texBlue,
          color: c.t === 'd' ? '#070208' : '#FFFFFF',
          transparent: true,
          opacity: c.t === 'd' ? c.op : Math.min(0.84, c.op * brightness),
          depthWrite: false,
          blending: c.t === 'd' ? THREE.NormalBlending : THREE.AdditiveBlending,
          rotation: c.rot,
        }),
      ),
    [clouds, texPink, texBlue, texDark, brightness],
  );

  // Glittering young open cluster NGC 6530 on the eastern flank
  const ngc6530 = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        pos: [
          4.2 + (seeded(i * 2.1 + 7) - 0.5) * 6.5,
          0.6 + (seeded(i * 3.7 + 7) - 0.5) * 5.2,
          0.6 + (seeded(i * 5.9 + 7) - 0.5) * 3.4,
        ] as [number, number, number],
        scale: 0.85 + seeded(i * 7.3 + 7) * 1.35,
      })),
    [],
  );

  const { gasGeo, gasMat, starGeo, starMat } = useMemo(() => {
    const pCount = Math.max(480, Math.floor(dustBudget * 1.45 * particleDensity));
    const pos = new Float32Array(pCount * 3);
    const col = new Float32Array(pCount * 3);
    const cP = new THREE.Color(pal.secondary);
    const cB = new THREE.Color(pal.accent);
    const tmp = new THREE.Color();
    for (let i = 0; i < pCount; i++) {
      const r1 = seeded(i * 1.7 + spec.seed);
      const r2 = seeded(i * 3.3 + spec.seed);
      const r3 = seeded(i * 5.9 + spec.seed);
      const lobe = r1 > 0.45 ? 1 : -1;
      pos[i * 3] = lobe * (2.0 + r2 * 8.5) + (r3 - 0.5) * 3.5;
      pos[i * 3 + 1] = (r3 - 0.5) * 12.0;
      pos[i * 3 + 2] = (seeded(i * 8.1) - 0.5) * 8.0;
      tmp.copy(r2 > 0.3 ? cP : cB);
      const lum = (0.4 + r3 * 0.56) * Math.min(1.3, brightness);
      col[i * 3] = tmp.r * lum;
      col[i * 3 + 1] = tmp.g * lum;
      col[i * 3 + 2] = tmp.b * lum;
    }
    const gG = new THREE.BufferGeometry();
    gG.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    gG.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const gM = new THREE.PointsMaterial({
      size: 0.68,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const sCount = Math.max(100, Math.floor(260 * starDensity));
    const sPos = new Float32Array(sCount * 3);
    const sCol = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      sPos[i * 3] = (seeded(i * 2.5 + 91) - 0.5) * 32;
      sPos[i * 3 + 1] = (seeded(i * 4.1 + 91) - 0.5) * 20;
      sPos[i * 3 + 2] = (seeded(i * 6.7 + 91) - 0.5) * 18;
      sCol[i * 3] = 0.88;
      sCol[i * 3 + 1] = 0.92;
      sCol[i * 3 + 2] = 1.0;
    }
    const sG = new THREE.BufferGeometry();
    sG.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    sG.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    const sM = new THREE.PointsMaterial({
      size: 0.3,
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
      mats.forEach((m) => m.dispose());
      gasGeo.dispose();
      gasMat.dispose();
      starGeo.dispose();
      starMat.dispose();
    };
  }, [mats, gasGeo, gasMat, starGeo, starMat]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += Math.min(delta, 0.05) * 0.007;
    }
  });

  return (
    <group ref={groupRef}>
      {clouds.map((c, i) => (
        <sprite
          key={i}
          material={mats[i]}
          position={c.pos}
          scale={c.scale}
          renderOrder={c.t === 'd' ? 3 : 1}
          raycast={noopRaycast}
        />
      ))}

      <points geometry={gasGeo} material={gasMat} renderOrder={2} raycast={noopRaycast} />
      <points geometry={starGeo} material={starMat} renderOrder={4} raycast={noopRaycast} />

      {/* Distinctive luminous Hourglass region energized by Herschel 36 */}
      <group position={[-3.4, -0.4, 0.8]}>
        <sprite scale={[5.4, 6.2, 1]} renderOrder={4} raycast={noopRaycast}>
          <spriteMaterial
            map={hourglassTex}
            transparent
            opacity={Math.min(0.95, 0.72 * brightness)}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            rotation={0.28}
          />
        </sprite>
        <sprite scale={[2.6, 2.6, 1]} renderOrder={5} raycast={noopRaycast}>
          <spriteMaterial
            map={glowTex}
            color="#FFF2DC"
            transparent
            opacity={0.96}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      </group>

      {/* Open cluster NGC 6530 on eastern flank */}
      {ngc6530.map((st, i) => (
        <sprite key={`c-${i}`} position={st.pos} scale={[st.scale, st.scale, 1]} renderOrder={5} raycast={noopRaycast}>
          <spriteMaterial
            map={glowTex}
            color={i % 3 === 0 ? '#D8EEFF' : '#FFE8CC'}
            transparent
            opacity={0.9}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}
