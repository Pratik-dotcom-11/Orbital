import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface AsteroidBeltProps {
  count?: number;
  innerRadius?: number;
  outerRadius?: number;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const noopRaycast = () => null;

export function AsteroidBelt({
  count = 260,
  innerRadius = 24.5,
  outerRadius = 29.8,
}: AsteroidBeltProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const { geometry, material } = useMemo(() => {
    const geo = new THREE.DodecahedronGeometry(0.11, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: '#9BA0A8',
      roughness: 0.92,
      metalness: 0.14,
    });
    return { geometry: geo, material: mat };
  }, []);

  // Separate resource disposal lifecycle from matrix population so changing quality
  // never disposes geometry/material still in active use.
  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    for (let i = 0; i < count; i++) {
      const r1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const r2 = Math.abs(Math.sin(i * 78.233 + 1.5) * 43758.5453) % 1;
      const r3 = Math.abs(Math.sin(i * 39.425 + 4.1) * 43758.5453) % 1;
      const r4 = Math.abs(Math.sin(i * 93.11 + 2.7) * 43758.5453) % 1;

      const angle = r1 * Math.PI * 2;
      const radius = innerRadius + r2 * (outerRadius - innerRadius);
      const y = (r3 - 0.5) * 2.4;

      _dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      _dummy.rotation.set(r1 * Math.PI, r2 * Math.PI, r3 * Math.PI);
      const sx = 0.55 + r4 * 1.15;
      const sy = 0.45 + r3 * 0.85;
      const sz = 0.5 + r2 * 1.05;
      _dummy.scale.set(sx, sy, sz);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);

      const shade = 0.42 + r4 * 0.42;
      _color.setRGB(shade * 1.02, shade, shade * 0.96);
      mesh.setColorAt(i, _color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [count, innerRadius, outerRadius]);

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += Math.min(delta, 0.05) * 0.012;
    }
  });

  return (
    <instancedMesh
      ref={meshRef}
      key={count}
      args={[geometry, material, count]}
      frustumCulled={false}
      raycast={noopRaycast}
    />
  );
}
