import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Starfield } from '@/src/objects/Starfield';
import { DeepSpaceSky } from '@/src/objects/DeepSpaceSky';
import { ShootingStars } from '@/src/objects/ShootingStars';
import {
  accretionDiskFragmentShader,
  accretionDiskVertexShader,
  lensingRingFragmentShader,
  lensingRingVertexShader,
} from '@/src/shaders/spaceShaders';
import { getNebulaCloudTexture, getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import type { getQualitySettings } from '@/src/utils/webgl';

const noopRaycast = () => null;

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Relativistic Black Hole simulation (Event Horizon + Doppler accretion disk + Einstein lensing arch) */
function BlackHoleEnv() {
  const diskMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: accretionDiskVertexShader,
        fragmentShader: accretionDiskFragmentShader,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const lensRef = useRef<THREE.Mesh>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  useEffect(() => () => diskMat.dispose(), [diskMat]);

  useFrame((state) => {
    diskMat.uniforms.uTime.value = state.clock.elapsedTime;
    if (lensRef.current) lensRef.current.lookAt(state.camera.position);
  });

  return (
    <group>
      {/* Pure dark Event Horizon shadow */}
      <mesh raycast={noopRaycast}>
        <sphereGeometry args={[3.0, 48, 48]} />
        <meshBasicMaterial color="#010103" />
      </mesh>
      {/* Razor photon sphere rim */}
      <mesh ref={lensRef} raycast={noopRaycast}>
        <ringGeometry args={[3.02, 3.24, 64]} />
        <meshBasicMaterial color="#FFE2B3" transparent opacity={0.86} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
      {/* Main equatorial Doppler accretion disk */}
      <mesh rotation={[Math.PI * 0.44, 0.14, 0]} material={diskMat} raycast={noopRaycast}>
        <planeGeometry args={[24, 24]} />
      </mesh>
      {/* Perpendicular gravitational-lensed halo arch (light bent from behind the disk) */}
      <mesh rotation={[0.08, 0.12, 0]} material={diskMat} raycast={noopRaycast} scale={[0.72, 0.72, 1]}>
        <planeGeometry args={[22, 22]} />
      </mesh>
      <sprite scale={[24, 24, 1]} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#FF9B52"
          transparent
          opacity={0.18}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}

/** Compact M8V red dwarf exoplanet system TRAPPIST-1 with 7 rocky worlds & habitable zone band */
function Trappist1Env() {
  const planets = useMemo(
    () => [
      { id: 'b', r: 3.1, size: 0.24, speed: 1.5, color: '#B58970' },
      { id: 'c', r: 4.1, size: 0.23, speed: 1.15, color: '#C29D84' },
      { id: 'd', r: 5.2, size: 0.18, speed: 0.85, color: '#9BA9B8' },
      { id: 'e', r: 6.4, size: 0.22, speed: 0.65, color: '#5DA6D6' }, // habitable zone
      { id: 'f', r: 7.7, size: 0.24, speed: 0.5, color: '#6FB4D6' },  // habitable zone
      { id: 'g', r: 9.1, size: 0.26, speed: 0.38, color: '#84A8C9' }, // habitable zone
      { id: 'h', r: 10.6, size: 0.18, speed: 0.28, color: '#9A9EA8' },
    ],
    [],
  );
  const refs = useRef<Array<THREE.Mesh | null>>([]);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    planets.forEach((p, i) => {
      const m = refs.current[i];
      if (!m) return;
      const a = t * p.speed * 0.4 + i * 1.1;
      m.position.set(Math.cos(a) * p.r, 0, Math.sin(a) * p.r);
    });
  });

  return (
    <group>
      <pointLight position={[0, 0, 0]} intensity={3.2} distance={40} decay={0} color="#FF9675" />
      <ambientLight intensity={0.22} color="#687AA8" />
      {/* Cool M-dwarf red star */}
      <mesh raycast={noopRaycast}>
        <sphereGeometry args={[1.65, 36, 36]} />
        <meshBasicMaterial color="#FF6842" />
      </mesh>
      <sprite scale={[9.5, 9.5, 1]} raycast={noopRaycast}>
        <spriteMaterial map={glowTex} color="#FF5A38" transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {/* Translucent habitable zone annulus (planets e, f, g) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={noopRaycast}>
        <ringGeometry args={[5.9, 9.6, 64]} />
        <meshBasicMaterial color="#42D6A4" transparent opacity={0.11} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {planets.map((p, i) => (
        <group key={p.id}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={noopRaycast}>
            <ringGeometry args={[p.r - 0.025, p.r + 0.025, 64]} />
            <meshBasicMaterial color="#7C90B8" transparent opacity={0.26} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh ref={(el) => { refs.current[i] = el; }} raycast={noopRaycast}>
            <sphereGeometry args={[p.size, 24, 24]} />
            <meshStandardMaterial color={p.color} roughness={0.78} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Dense ancient spherical swarm (Hercules Globular Cluster M13) */
function GlobularClusterEnv({ starCount }: { starCount: number }) {
  const ref = useRef<THREE.Points>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const { geo, mat } = useMemo(() => {
    const count = Math.max(3200, Math.floor(starCount * 0.9));
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const warm = new THREE.Color('#FFD9A0');
    const blue = new THREE.Color('#A8D0FF');
    const tmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const r1 = seeded(i * 1.1 + 3);
      const r2 = seeded(i * 2.7 + 9);
      const r3 = seeded(i * 4.3 + 17);
      const rad = Math.pow(r1, 2.2) * 14.5;
      const theta = r2 * Math.PI * 2;
      const phi = Math.acos(2 * r3 - 1);
      pos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = rad * Math.cos(phi);
      pos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
      tmp.copy(i % 8 === 0 ? blue : warm);
      const b = 0.65 + (1 - rad / 15) * 0.35;
      col[i * 3] = tmp.r * b;
      col[i * 3 + 1] = tmp.g * b;
      col[i * 3 + 2] = tmp.b * b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({
      size: 0.38,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geo: g, mat: m };
  }, [starCount, glowTex]);

  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  useFrame((_, d) => { if (ref.current) ref.current.rotation.y += Math.min(d, 0.05) * 0.02; });

  return (
    <group>
      <points ref={ref} geometry={geo} material={mat} raycast={noopRaycast} />
      <sprite scale={[12, 12, 1]} raycast={noopRaycast}>
        <spriteMaterial map={glowTex} color="#FFE4BD" transparent opacity={0.58} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
}

/** Expanding filamentary shock shell (Veil Supernova Remnant) */
function SupernovaRemnantEnv() {
  const ref = useRef<THREE.Group>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const texA = useMemo(() => getNebulaCloudTexture('#1878A8', '#56E2FF', 14.2, false), []);
  const texB = useMemo(() => getNebulaCloudTexture('#9E2D4C', '#F27D5E', 18.7, false), []);

  const { geo, mat } = useMemo(() => {
    const count = 2200;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const cCyan = new THREE.Color('#4FE0FF');
    const cRose = new THREE.Color('#F06B5D');
    const tmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const u = seeded(i * 1.9 + 2);
      const v = seeded(i * 4.3 + 5);
      const w = seeded(i * 7.1 + 9);
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      // Filamentary thin expanding shock shell concentrated around radius ~9.5-11.5
      const rad = 9.4 + Math.sin(theta * 5 + phi * 3) * 0.9 + (w - 0.5) * 1.6;
      pos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = rad * Math.cos(phi) * 0.85;
      pos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
      tmp.copy(Math.cos(theta) > 0 ? cRose : cCyan).lerp(cCyan, w * 0.35);
      col[i * 3] = tmp.r * (0.65 + w * 0.35);
      col[i * 3 + 1] = tmp.g * (0.65 + w * 0.35);
      col[i * 3 + 2] = tmp.b * (0.65 + w * 0.35);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({
      size: 0.45,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geo: g, mat: m };
  }, [glowTex]);

  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  useFrame((_, d) => { if (ref.current) ref.current.rotation.y += Math.min(d, 0.05) * 0.018; });

  return (
    <group ref={ref}>
      <points geometry={geo} material={mat} raycast={noopRaycast} />
      <sprite position={[-6.2, 1.5, 0.8]} scale={[19, 15, 1]} raycast={noopRaycast}>
        <spriteMaterial map={texA} transparent opacity={0.44} depthWrite={false} blending={THREE.AdditiveBlending} rotation={0.4} />
      </sprite>
      <sprite position={[6.0, -1.2, -0.8]} scale={[19, 15, 1]} raycast={noopRaycast}>
        <spriteMaterial map={texB} transparent opacity={0.42} depthWrite={false} blending={THREE.AdditiveBlending} rotation={-0.3} />
      </sprite>
    </group>
  );
}

/** Andromeda Spiral Galaxy (M31) */
function AndromedaEnv({ starCount, lensingEnabled }: { starCount: number; lensingEnabled: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const lensRef = useRef<THREE.Mesh>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const { geo, mat, lensGeo, lensMat } = useMemo(() => {
    const count = Math.max(3000, Math.floor(starCount * 1.1));
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c1 = new THREE.Color('#FFF0D8');
    const c2 = new THREE.Color('#8FAEEB');
    const c3 = new THREE.Color('#673C9B');
    const tmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const r1 = seeded(i * 1.1 + 1);
      const r2 = seeded(i * 2.3 + 4);
      const r3 = seeded(i * 3.7 + 9);
      const dist = Math.pow(r1, 1.5) * 28;
      const ang = ((i % 3) / 3) * Math.PI * 2 + dist * 0.34;
      const spread = 0.4 + (dist / 28) * 2.4;
      pos[i * 3] = Math.cos(ang) * dist + (r2 - 0.5) * spread * 2;
      pos[i * 3 + 1] = (r3 - 0.5) * (0.4 + Math.exp(-dist * 0.22) * 3.2);
      pos[i * 3 + 2] = Math.sin(ang) * dist + (seeded(i * 5.9) - 0.5) * spread * 2;
      const t = dist / 28;
      tmp.copy(t < 0.3 ? c1 : c2).lerp(t < 0.3 ? c2 : c3, t < 0.3 ? t / 0.3 : (t - 0.3) / 0.7);
      const b = 0.6 + r2 * 0.4;
      col[i * 3] = tmp.r * b;
      col[i * 3 + 1] = tmp.g * b;
      col[i * 3 + 2] = tmp.b * b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({ size: 0.3, map: glowTex, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
    const lG = new THREE.PlaneGeometry(18, 18);
    const lM = new THREE.ShaderMaterial({ vertexShader: lensingRingVertexShader, fragmentShader: lensingRingFragmentShader, uniforms: { uTime: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    return { geo: g, mat: m, lensGeo: lG, lensMat: lM };
  }, [starCount, glowTex]);

  useEffect(() => () => { geo.dispose(); mat.dispose(); lensGeo.dispose(); lensMat.dispose(); }, [geo, mat, lensGeo, lensMat]);
  useFrame((s, d) => {
    if (ref.current) ref.current.rotation.y += Math.min(d, 0.05) * 0.022;
    if (lensingEnabled && lensRef.current) {
      lensMat.uniforms.uTime.value = s.clock.elapsedTime;
      lensRef.current.lookAt(s.camera.position);
    }
  });

  return (
    <group rotation={[0.38, 0.12, -0.18]}>
      <points ref={ref} geometry={geo} material={mat} raycast={noopRaycast} />
      <sprite scale={[18, 12, 1]} raycast={noopRaycast}>
        <spriteMaterial map={glowTex} color="#FFDDB8" transparent opacity={0.48} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {lensingEnabled && <mesh ref={lensRef} geometry={lensGeo} material={lensMat} raycast={noopRaycast} />}
    </group>
  );
}

/** Pleiades Open Cluster (M45) */
function PleiadesEnv() {
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const nebulaTexA = useMemo(() => getNebulaCloudTexture('#173B75', '#6EC6FF', 8.8, false), []);
  const nebulaTexB = useMemo(() => getNebulaCloudTexture('#102652', '#8ED8FF', 13.4, false), []);
  const stars = useMemo(
    () => [
      [-4.2, 1.5, 0, 3.8], [1.2, 3.2, -1.8, 3.2], [4.5, -1.2, 1.5, 2.9],
      [-1.5, -2.5, 2.1, 2.7], [3.2, 1.4, -0.5, 3.0], [-3.8, -0.6, -2.4, 2.6],
      [0, 0.2, 0.8, 4.4],
    ],
    [],
  );
  return (
    <group>
      <sprite position={[-2.2, 0.4, -1.8]} scale={[20, 16, 1]} raycast={noopRaycast}>
        <spriteMaterial map={nebulaTexA} transparent opacity={0.36} depthWrite={false} blending={THREE.AdditiveBlending} rotation={0.5} />
      </sprite>
      <sprite position={[2.6, -0.6, -1.2]} scale={[18, 15, 1]} raycast={noopRaycast}>
        <spriteMaterial map={nebulaTexB} transparent opacity={0.32} depthWrite={false} blending={THREE.AdditiveBlending} rotation={-0.6} />
      </sprite>
      {stars.map(([x, y, z, s], i) => (
        <sprite key={i} position={[x, y, z]} scale={[s, s, 1]} raycast={noopRaycast}>
          <spriteMaterial map={glowTex} color="#B8E4FF" transparent opacity={0.94} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      ))}
    </group>
  );
}

/** Intergalactic Deep Field */
function DeepFieldEnv() {
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const items = useMemo(
    () => Array.from({ length: 28 }, (_, i) => ({
      pos: [(seeded(i * 3.1) - 0.5) * 90, (seeded(i * 5.7) - 0.5) * 60, -20 - seeded(i * 7.3) * 65] as [number, number, number],
      scale: [4 + seeded(i * 9.1) * 14, 2 + seeded(i * 2.2) * 5, 1] as [number, number, number],
      color: i % 3 === 0 ? '#FFE4C2' : i % 3 === 1 ? '#A5BFFF' : '#D4B8FF',
      opacity: 0.22 + seeded(i * 11.4) * 0.28,
    })),
    [],
  );
  return (
    <group>
      {items.map((g, i) => (
        <sprite key={i} position={g.pos} scale={g.scale} raycast={noopRaycast}>
          <spriteMaterial map={glowTex} color={g.color} transparent opacity={g.opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      ))}
    </group>
  );
}

interface DeepSpaceProps {
  qualityProfile: ReturnType<typeof getQualitySettings>;
}

export function DeepSpace({ qualityProfile }: DeepSpaceProps) {
  const activeId = useOrbitalStore((s) => s.activeDeepSpaceId);

  return (
    <group>
      <DeepSpaceSky />
      <Starfield count={qualityProfile.starCount} spread={280} galacticBand />
      <ShootingStars enabled={qualityProfile.shootingStarsEnabled && activeId !== 'black-hole'} count={2} />
      {activeId === 'black-hole' && <BlackHoleEnv />}
      {activeId === 'andromeda' && (
        <AndromedaEnv starCount={qualityProfile.starCount} lensingEnabled={qualityProfile.lensingEnabled} />
      )}
      {activeId === 'trappist-1' && <Trappist1Env />}
      {activeId === 'globular-cluster' && <GlobularClusterEnv starCount={qualityProfile.starCount} />}
      {activeId === 'supernova-remnant' && <SupernovaRemnantEnv />}
      {activeId === 'pleiades' && <PleiadesEnv />}
      {activeId === 'cosmic-veil' && <DeepFieldEnv />}
    </group>
  );
}
