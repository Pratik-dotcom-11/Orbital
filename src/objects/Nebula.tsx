import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { nebulaFragmentShader, nebulaVertexShader } from '@/src/shaders/spaceShaders';

interface NebulaCloudConfig {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  colorA: string;
  colorB: string;
  opacity: number;
  seed: number;
}

interface NebulaProps {
  layers?: number;
  dustCount?: number;
  variant?: 'universe' | 'deep-space';
}

const UNIVERSE_CLOUDS: NebulaCloudConfig[] = [
  { position: [-65, 22, -98], rotation: [0.15, 0.42, 0.3], scale: [145, 95, 1], colorA: '#173B75', colorB: '#673C9B', opacity: 0.32, seed: 1.2 },
  { position: [58, -12, -108], rotation: [-0.1, -0.35, -0.45], scale: [165, 105, 1], colorA: '#080D20', colorB: '#173B75', opacity: 0.38, seed: 3.4 },
  { position: [-18, -32, -88], rotation: [0.22, 0.08, 0.18], scale: [130, 82, 1], colorA: '#673C9B', colorB: '#55C7FF', opacity: 0.14, seed: 5.1 },
  { position: [78, 34, -85], rotation: [0.05, -0.58, 0.22], scale: [115, 72, 1], colorA: '#173B75', colorB: '#673C9B', opacity: 0.24, seed: 7.8 },
  { position: [-92, -10, -45], rotation: [0.08, 1.05, -0.2], scale: [120, 76, 1], colorA: '#080D20', colorB: '#673C9B', opacity: 0.22, seed: 9.3 },
  { position: [24, 38, -112], rotation: [0.3, -0.1, 0.6], scale: [140, 85, 1], colorA: '#173B75', colorB: '#55C7FF', opacity: 0.13, seed: 11.7 },
  { position: [-42, 14, 96], rotation: [0, 3.0, 0.2], scale: [155, 92, 1], colorA: '#080D20', colorB: '#173B75', opacity: 0.28, seed: 14.2 },
  { position: [56, -24, 90], rotation: [0.1, 2.75, -0.25], scale: [130, 80, 1], colorA: '#673C9B', colorB: '#173B75', opacity: 0.22, seed: 16.6 },
  { position: [0, 62, -62], rotation: [0.85, 0.0, 0.4], scale: [150, 96, 1], colorA: '#080D20', colorB: '#673C9B', opacity: 0.18, seed: 19.1 },
  { position: [-25, -56, -54], rotation: [-0.8, 0.2, -0.35], scale: [138, 86, 1], colorA: '#173B75', colorB: '#080D20', opacity: 0.26, seed: 22.4 },
  { position: [96, 6, 12], rotation: [0.1, -1.42, 0.28], scale: [128, 76, 1], colorA: '#173B75', colorB: '#673C9B', opacity: 0.2, seed: 25.0 },
  { position: [-102, 18, 28], rotation: [-0.15, 1.38, -0.3], scale: [120, 74, 1], colorA: '#673C9B', colorB: '#173B75', opacity: 0.18, seed: 28.5 },
  { position: [8, 4, -125], rotation: [0, 0, 0.15], scale: [195, 118, 1], colorA: '#080D20', colorB: '#173B75', opacity: 0.34, seed: 31.2 },
  { position: [-54, -8, -76], rotation: [0.05, 0.35, -0.15], scale: [100, 62, 1], colorA: '#673C9B', colorB: '#55C7FF', opacity: 0.12, seed: 34.7 },
];

export function Nebula({ layers = 10, dustCount = 1000, variant = 'universe' }: NebulaProps) {
  const materialsRef = useRef<THREE.ShaderMaterial[]>([]);
  const dustRef = useRef<THREE.Points>(null);

  const cloudConfigs = useMemo(
    () => UNIVERSE_CLOUDS.slice(0, Math.min(layers, UNIVERSE_CLOUDS.length)),
    [layers],
  );

  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const cloudMaterials = useMemo(() => {
    const intensityBoost = variant === 'deep-space' ? 1.25 : 1.0;
    const mats = cloudConfigs.map(
      (cfg) =>
        new THREE.ShaderMaterial({
          vertexShader: nebulaVertexShader,
          fragmentShader: nebulaFragmentShader,
          uniforms: {
            uTime: { value: 0 },
            uColorA: { value: new THREE.Color(cfg.colorA) },
            uColorB: { value: new THREE.Color(cfg.colorB) },
            uOpacity: { value: Math.min(0.6, cfg.opacity * intensityBoost) },
            uSeed: { value: cfg.seed },
          },
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        }),
    );
    materialsRef.current = mats;
    return mats;
  }, [cloudConfigs, variant]);

  const { dustGeo, dustMat } = useMemo(() => {
    const positions = new Float32Array(dustCount * 3);
    const colors = new Float32Array(dustCount * 3);
    const palette = [
      new THREE.Color('#55C7FF'),
      new THREE.Color('#7C5EC2'),
      new THREE.Color('#3560A8'),
      new THREE.Color('#B8D4FF'),
    ];

    for (let i = 0; i < dustCount; i++) {
      const a = ((Math.sin(i * 19.3 + 1.1) * 43758.5453) % 1 + 1) % 1;
      const b = ((Math.sin(i * 37.7 + 2.3) * 43758.5453) % 1 + 1) % 1;
      const c = ((Math.sin(i * 53.1 + 4.7) * 43758.5453) % 1 + 1) % 1;

      const radius = 14 + Math.pow(a, 0.7) * 72;
      const theta = b * Math.PI * 2;
      const y = (c - 0.5) * 32;

      positions[i * 3] = Math.cos(theta) * radius;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * radius;

      const col = palette[i % palette.length];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.16,
      vertexColors: true,
      transparent: true,
      opacity: variant === 'deep-space' ? 0.5 : 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    return { dustGeo: geo, dustMat: mat };
  }, [dustCount, variant]);

  useEffect(() => {
    return () => {
      planeGeo.dispose();
      cloudMaterials.forEach((m) => m.dispose());
      dustGeo.dispose();
      dustMat.dispose();
    };
  }, [planeGeo, cloudMaterials, dustGeo, dustMat]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const mats = materialsRef.current;
    for (let i = 0; i < mats.length; i++) {
      mats[i].uniforms.uTime.value = t;
    }
    if (dustRef.current) {
      dustRef.current.rotation.y = t * 0.008;
    }
  });

  return (
    <group>
      {cloudConfigs.map((cfg, idx) => (
        <mesh
          key={cfg.seed}
          geometry={planeGeo}
          material={cloudMaterials[idx]}
          position={cfg.position}
          rotation={cfg.rotation}
          scale={cfg.scale}
        />
      ))}
      <points ref={dustRef} geometry={dustGeo} material={dustMat} />
    </group>
  );
}
