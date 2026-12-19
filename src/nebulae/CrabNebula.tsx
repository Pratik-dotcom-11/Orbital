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
 * Crab Nebula (M1 / NGC 1952) — Pulsar Wind Supernova Remnant:
 * Visually unmistakable from star-forming clouds: an irregular oval web of 26 tangled
 * 3D glowing H-alpha/sulfur ejecta filaments wrapping a bright electric-blue synchrotron
 * core powered by a rapidly pulsing central neutron star (30.2 Hz scaled down) with jets.
 */
export function CrabNebula({
  spec,
  filter,
  brightness,
  starDensity,
  particleDensity,
  dustBudget,
}: NebulaEnvProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pulsarRef = useRef<THREE.Sprite>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const pal = useMemo(() => getFilterPalette(spec, filter), [spec, filter]);

  const synchTex = useMemo(
    () => getNebulaCloudTexture(pal.primary, pal.accent, spec.seed + 1.4, false),
    [pal.primary, pal.accent, spec.seed],
  );
  const ejectaTex = useMemo(
    () => getNebulaCloudTexture(pal.secondary, '#FF9E64', spec.seed + 6.7, false),
    [pal.secondary, spec.seed],
  );

  // Build 26 real 3D tangled supernova filaments wrapping an irregular oval shell
  const { filamentGeos, filamentMat, windGeo, windMat, starGeo, starMat } = useMemo(() => {
    const geos: THREE.TubeGeometry[] = [];
    for (let i = 0; i < 26; i++) {
      const pts: THREE.Vector3[] = [];
      const baseTheta = seeded(i * 3.17 + spec.seed) * Math.PI * 2;
      const basePhi = Math.acos(2 * seeded(i * 5.91 + spec.seed) - 1);
      const radiusBase = 5.4 + seeded(i * 7.23 + spec.seed) * 3.6;

      for (let k = 0; k < 6; k++) {
        const th = baseTheta + (k - 2.5) * 0.34 + (seeded(i * 11 + k * 2.1) - 0.5) * 0.42;
        const ph = basePhi + Math.sin(k * 1.3 + i) * 0.42;
        const r = radiusBase + (seeded(i * 13 + k * 3.7) - 0.5) * 2.1;
        // Crab's signature asymmetric elongated oval shape
        pts.push(
          new THREE.Vector3(
            r * Math.sin(ph) * Math.cos(th) * 1.24,
            r * Math.cos(ph) * 0.92,
            r * Math.sin(ph) * Math.sin(th) * 0.85,
          ),
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeR = 0.055 + seeded(i * 4.3 + spec.seed) * 0.075;
      geos.push(new THREE.TubeGeometry(curve, 24, tubeR, 5, false));
    }

    const fMat = new THREE.MeshBasicMaterial({
      color: pal.secondary,
      transparent: true,
      opacity: Math.min(0.85, 0.54 * brightness),
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Inner relativistic blue synchrotron electron cloud + tangled ejecta specks
    const pCount = Math.max(550, Math.floor(dustBudget * 1.55 * particleDensity));
    const pos = new Float32Array(pCount * 3);
    const col = new Float32Array(pCount * 3);
    const cBlue = new THREE.Color(pal.accent);
    const cRed = new THREE.Color(pal.secondary);
    const cGold = new THREE.Color('#FFBE78');
    const tmp = new THREE.Color();

    for (let i = 0; i < pCount; i++) {
      const r1 = seeded(i * 1.61 + spec.seed);
      const r2 = seeded(i * 2.93 + spec.seed);
      const r3 = seeded(i * 4.77 + spec.seed);
      const isOuterWeb = i > pCount * 0.48;
      const rad = isOuterWeb ? 4.8 + r1 * 4.2 : Math.pow(r1, 0.72) * 5.2;
      const th = r2 * Math.PI * 2;
      const ph = Math.acos(2 * r3 - 1);
      pos[i * 3] = rad * Math.sin(ph) * Math.cos(th) * 1.24;
      pos[i * 3 + 1] = rad * Math.cos(ph) * 0.92;
      pos[i * 3 + 2] = rad * Math.sin(ph) * Math.sin(th) * 0.85;
      if (isOuterWeb) {
        tmp.copy(r3 > 0.55 ? cRed : cGold);
      } else {
        tmp.copy(cBlue);
      }
      const lum = (0.48 + r3 * 0.52) * Math.min(1.4, brightness);
      col[i * 3] = tmp.r * lum;
      col[i * 3 + 1] = tmp.g * lum;
      col[i * 3 + 2] = tmp.b * lum;
    }

    const wG = new THREE.BufferGeometry();
    wG.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    wG.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const wM = new THREE.PointsMaterial({
      size: 0.48,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const sCount = Math.max(70, Math.floor(190 * starDensity));
    const sPos = new Float32Array(sCount * 3);
    const sCol = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      sPos[i * 3] = (seeded(i * 2.1 + 31) - 0.5) * 32;
      sPos[i * 3 + 1] = (seeded(i * 4.3 + 31) - 0.5) * 24;
      sPos[i * 3 + 2] = (seeded(i * 6.7 + 31) - 0.5) * 24;
      sCol[i * 3] = 0.88;
      sCol[i * 3 + 1] = 0.93;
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
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { filamentGeos: geos, filamentMat: fMat, windGeo: wG, windMat: wM, starGeo: sG, starMat: sM };
  }, [dustBudget, particleDensity, starDensity, brightness, pal, spec.seed, glowTex]);

  useEffect(() => {
    return () => {
      filamentGeos.forEach((g) => g.dispose());
      filamentMat.dispose();
      windGeo.dispose();
      windMat.dispose();
      starGeo.dispose();
      starMat.dispose();
    };
  }, [filamentGeos, filamentMat, windGeo, windMat, starGeo, starMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.rotation.y += dt * 0.015;
    }
    if (pulsarRef.current) {
      const pulse = 0.86 + 0.28 * Math.sin(t * 14.0);
      pulsarRef.current.scale.set(2.4 * pulse, 2.4 * pulse, 1);
    }
    if (ringRef.current) {
      const ripple = 1.0 + 0.06 * Math.sin(t * 2.8);
      ringRef.current.scale.set(ripple, ripple, ripple);
    }
  });

  return (
    <group ref={groupRef}>
      {/* Inner electric-blue synchrotron nebula haze */}
      <sprite scale={[14.5, 11.5, 1]} renderOrder={1} raycast={noopRaycast}>
        <spriteMaterial
          map={synchTex}
          transparent
          opacity={Math.min(0.75, 0.42 * brightness)}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite position={[1.2, -0.8, -1.2]} scale={[19, 14.5, 1]} renderOrder={1} raycast={noopRaycast}>
        <spriteMaterial
          map={ejectaTex}
          transparent
          opacity={Math.min(0.55, 0.22 * brightness)}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          rotation={0.9}
        />
      </sprite>

      {/* Tangled 3D supernova remnant filament network */}
      {filamentGeos.map((g, i) => (
        <mesh key={i} geometry={g} material={filamentMat} renderOrder={2} raycast={noopRaycast} />
      ))}

      <points geometry={windGeo} material={windMat} renderOrder={3} raycast={noopRaycast} />
      <points geometry={starGeo} material={starMat} renderOrder={1} raycast={noopRaycast} />

      {/* Central Crab Pulsar neutron star + relativistic equatorial shock ring & polar jets */}
      <group rotation={[0.48, 0.1, -0.35]}>
        <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]} renderOrder={4} raycast={noopRaycast}>
          <ringGeometry args={[1.35, 1.56, 48]} />
          <meshBasicMaterial
            color={pal.accent}
            transparent
            opacity={Math.min(0.75, 0.42 * brightness)}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[0, 2.2, 0]} renderOrder={4} raycast={noopRaycast}>
          <coneGeometry args={[0.36, 4.4, 12, 1, true]} />
          <meshBasicMaterial
            color="#A8E8FF"
            transparent
            opacity={Math.min(0.45, 0.24 * brightness)}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[0, -2.2, 0]} rotation={[Math.PI, 0, 0]} renderOrder={4} raycast={noopRaycast}>
          <coneGeometry args={[0.36, 4.4, 12, 1, true]} />
          <meshBasicMaterial
            color="#A8E8FF"
            transparent
            opacity={Math.min(0.45, 0.24 * brightness)}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      <sprite ref={pulsarRef} scale={[2.4, 2.4, 1]} renderOrder={5} raycast={noopRaycast}>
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
