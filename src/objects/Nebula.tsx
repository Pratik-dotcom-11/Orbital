import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DeepSpaceSky } from './DeepSpaceSky';
import {
  getDistantGalaxyTexture,
  getNebulaCloudTexture,
  getSoftGlowTexture,
} from '@/src/utils/proceduralTextures';

interface NebulaSpriteConfig {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  opacity: number;
  texIndex: number;
  rotation: number;
  isDarkDust?: boolean;
}

interface DistantGalaxyConfig {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  opacity: number;
  rotation: number;
}

interface NebulaProps {
  layers?: number;
  dustCount?: number;
  variant?: 'universe' | 'deep-space';
  skyRadius?: number;
}

// Organic galactic-plane coordinates aligned with the 0.48 rad tilt of DeepSpaceSky & Starfield.
// Strictly camera-facing sprites eliminate ALL diagonal plane edges & intersecting polygons.
const GALACTIC_CLOUDS: NebulaSpriteConfig[] = [
  { position: [-145, 42, -195], scale: [148, 120, 1], color: '#1F5CB8', opacity: 0.16, texIndex: 0, rotation: 0.4 },
  { position: [120, -34, -205], scale: [162, 126, 1], color: '#8057FF', opacity: 0.14, texIndex: 1, rotation: 1.9 },
  { position: [-40, -18, -225], scale: [134, 110, 1], color: '#2FAFD9', opacity: 0.11, texIndex: 2, rotation: 3.1 },
  { position: [168, 52, -145], scale: [138, 114, 1], color: '#A855F7', opacity: 0.11, texIndex: 0, rotation: 2.3 },
  { position: [-182, -26, -85], scale: [142, 116, 1], color: '#102B55', opacity: 0.14, texIndex: 1, rotation: 0.8 },
  { position: [38, 66, -210], scale: [152, 122, 1], color: '#EC4899', opacity: 0.09, texIndex: 2, rotation: 4.5 },
  { position: [-96, 28, 185], scale: [158, 124, 1], color: '#38D9C8', opacity: 0.10, texIndex: 0, rotation: 1.1 },
  { position: [138, -46, 175], scale: [146, 120, 1], color: '#8057FF', opacity: 0.12, texIndex: 1, rotation: 3.7 },
  { position: [195, 14, 28], scale: [134, 108, 1], color: '#39CFFF', opacity: 0.10, texIndex: 2, rotation: 5.0 },
  { position: [-202, 34, 48], scale: [146, 116, 1], color: '#D946EF', opacity: 0.09, texIndex: 0, rotation: 2.8 },
  // Subtle dark molecular dust lanes layered near emission wisps for natural contrast
  { position: [-110, 26, -182], scale: [110, 92, 1], color: '#03040B', opacity: 0.34, texIndex: 0, rotation: 0.9, isDarkDust: true },
  { position: [92, -24, -190], scale: [108, 88, 1], color: '#03040B', opacity: 0.30, texIndex: 1, rotation: 2.1, isDarkDust: true },
];

const DISTANT_GALAXIES: DistantGalaxyConfig[] = [
  { position: [-175, 112, -165], scale: [19, 10, 1], color: '#D7E6FF', opacity: 0.3, rotation: 0.42 },
  { position: [162, 118, -158], scale: [15, 8, 1], color: '#FFE6C4', opacity: 0.25, rotation: -0.68 },
  { position: [14, 168, -182], scale: [13, 7, 1], color: '#C6B8FF', opacity: 0.22, rotation: 1.05 },
  { position: [-138, -118, -172], scale: [16, 9, 1], color: '#D8ECFF', opacity: 0.24, rotation: -0.25 },
  { position: [184, -96, 128], scale: [17, 9, 1], color: '#FFE2C2', opacity: 0.22, rotation: 0.85 },
  { position: [-168, 92, 146], scale: [14, 7.5, 1], color: '#BACFFF', opacity: 0.22, rotation: -0.92 },
];

const PALETTE_KEYS: Array<[string, string, number]> = [
  ['#102B55', '#8057FF', 2.4],
  ['#0B244B', '#39CFFF', 5.7],
  ['#3B195C', '#EC4899', 8.9],
];

const noopRaycast = () => null;

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function Nebula({
  layers = 10,
  dustCount = 900,
  variant = 'universe',
  skyRadius = 1,
}: NebulaProps) {
  const nearDustRef = useRef<THREE.Points>(null);
  const midDustRef = useRef<THREE.Points>(null);
  const nebulaGroupRef = useRef<THREE.Group>(null);

  const cloudConfigs = useMemo(
    () => GALACTIC_CLOUDS.slice(0, Math.min(Math.max(4, layers), GALACTIC_CLOUDS.length)),
    [layers],
  );

  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const galaxyTex = useMemo(() => getDistantGalaxyTexture(), []);

  const bakedEmissionTextures = useMemo(
    () => PALETTE_KEYS.map(([a, b, s]) => getNebulaCloudTexture(a, b, s, false)),
    [],
  );
  const bakedDarkDustTextures = useMemo(
    () => [
      getNebulaCloudTexture('#03050C', '#03050C', 3.7, true),
      getNebulaCloudTexture('#02040A', '#02040A', 7.3, true),
    ],
    [],
  );

  const cloudMaterials = useMemo(() => {
    const boost = variant === 'deep-space' ? 1.25 : 1.0;
    return cloudConfigs.map((cfg) => {
      if (cfg.isDarkDust) {
        return new THREE.SpriteMaterial({
          map: bakedDarkDustTextures[cfg.texIndex % bakedDarkDustTextures.length],
          color: cfg.color,
          transparent: true,
          opacity: Math.min(0.45, cfg.opacity),
          depthWrite: false,
          blending: THREE.NormalBlending,
          rotation: cfg.rotation,
        });
      }
      return new THREE.SpriteMaterial({
        map: bakedEmissionTextures[cfg.texIndex % bakedEmissionTextures.length],
        color: cfg.color,
        transparent: true,
        opacity: Math.min(0.28, cfg.opacity * boost),
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        rotation: cfg.rotation,
      });
    });
  }, [cloudConfigs, bakedEmissionTextures, bakedDarkDustTextures, variant]);

  const galaxyMaterials = useMemo(
    () =>
      DISTANT_GALAXIES.map(
        (g) =>
          new THREE.SpriteMaterial({
            map: galaxyTex,
            color: g.color,
            transparent: true,
            opacity: g.opacity,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            rotation: g.rotation,
          }),
      ),
    [galaxyTex],
  );

  // Two-layer soft circular cosmic dust (foreground parallax + mid-distance galactic mist)
  const { nearGeo, nearMat, midGeo, midMat } = useMemo(() => {
    const palette = [
      new THREE.Color('#39CFFF'),
      new THREE.Color('#8057FF'),
      new THREE.Color('#EC4899'),
      new THREE.Color('#38D9C8'),
      new THREE.Color('#EAF2FF'),
      new THREE.Color('#FFD166'),
    ];

    const buildDustLayer = (
      count: number,
      minR: number,
      maxR: number,
      heightSpread: number,
      size: number,
      opacity: number,
      seedOffset: number,
    ) => {
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        const a = seeded(i * 1.93 + seedOffset);
        const b = seeded(i * 3.77 + seedOffset + 7);
        const c = seeded(i * 5.31 + seedOffset + 19);
        const d = seeded(i * 7.13 + seedOffset + 31);

        const radius = (minR + Math.pow(a, 0.72) * (maxR - minR)) * skyRadius;
        const theta = b * Math.PI * 2;
        const y = (c - 0.5) * heightSpread * skyRadius;

        positions[i * 3] = Math.cos(theta) * radius;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = Math.sin(theta) * radius;

        const col = palette[Math.floor(d * palette.length)];
        const dim = 0.45 + d * 0.55;
        colors[i * 3] = col.r * dim;
        colors[i * 3 + 1] = col.g * dim;
        colors[i * 3 + 2] = col.b * dim;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const mat = new THREE.PointsMaterial({
        size: size * (skyRadius > 1.5 ? 1.8 : 1.0),
        map: glowTex, // Soft circular radial texture — zero square pixel artifacts!
        vertexColors: true,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      });

      return { geo, mat };
    };

    const nearCount = Math.max(120, Math.floor(dustCount * 0.45));
    const midCount = Math.max(180, Math.floor(dustCount * 0.55));
    const near = buildDustLayer(
      nearCount,
      18,
      78,
      28,
      0.34,
      variant === 'deep-space' ? 0.36 : 0.24,
      1.1,
    );
    const mid = buildDustLayer(
      midCount,
      82,
      175,
      68,
      0.72,
      variant === 'deep-space' ? 0.28 : 0.18,
      43.7,
    );

    return {
      nearGeo: near.geo,
      nearMat: near.mat,
      midGeo: mid.geo,
      midMat: mid.mat,
    };
  }, [dustCount, variant, glowTex, skyRadius]);

  useEffect(() => {
    return () => {
      cloudMaterials.forEach((m) => m.dispose());
      galaxyMaterials.forEach((m) => m.dispose());
      nearGeo.dispose();
      nearMat.dispose();
      midGeo.dispose();
      midMat.dispose();
    };
  }, [cloudMaterials, galaxyMaterials, nearGeo, nearMat, midGeo, midMat]);

  // Distinct gentle rotation rates for subtle parallax depth when orbiting
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (nearDustRef.current) nearDustRef.current.rotation.y += dt * 0.008;
    if (midDustRef.current) midDustRef.current.rotation.y += dt * 0.003;
    if (nebulaGroupRef.current) nebulaGroupRef.current.rotation.y += dt * 0.0012;
  });

  const s = skyRadius;

  return (
    <group>
      <DeepSpaceSky />

      {/* Camera-facing soft galactic nebula wisps + dark molecular dust extinction clouds */}
      <group ref={nebulaGroupRef}>
        {cloudConfigs.map((cfg, idx) => (
          <sprite
            key={idx}
            material={cloudMaterials[idx]}
            position={[cfg.position[0] * s, cfg.position[1] * s, cfg.position[2] * s]}
            scale={[cfg.scale[0] * s, cfg.scale[1] * s, 1]}
            renderOrder={cfg.isDarkDust ? -8 : -12}
            raycast={noopRaycast}
          />
        ))}

        {/* Ultra-distant background spiral galaxies */}
        {DISTANT_GALAXIES.map((g, idx) => (
          <sprite
            key={`gal-${idx}`}
            material={galaxyMaterials[idx]}
            position={[g.position[0] * s, g.position[1] * s, g.position[2] * s]}
            scale={[g.scale[0] * s, g.scale[1] * s, 1]}
            renderOrder={-14}
            raycast={noopRaycast}
          />
        ))}
      </group>

      {/* Foreground & mid-distance soft cosmic dust clouds */}
      <points
        ref={midDustRef}
        geometry={midGeo}
        material={midMat}
        renderOrder={-6}
        raycast={noopRaycast}
      />
      <points
        ref={nearDustRef}
        geometry={nearGeo}
        material={nearMat}
        renderOrder={-4}
        raycast={noopRaycast}
      />
    </group>
  );
}
