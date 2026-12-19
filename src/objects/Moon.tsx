import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { CelestialBodyData } from '@/src/data/celestialData';
import { getPlanetTextures } from '@/src/utils/proceduralTextures';
import { getLiveBodyPosition, setLiveBodyPosition } from '@/src/utils/bodyPositions';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';

const _parentPos = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const noopRaycast = () => null;

interface MoonProps {
  data: CelestialBodyData;
  segments?: number;
  textureSize?: number;
  showOrbit?: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  isSelected: boolean;
  isHovered: boolean;
}

export const Moon = memo(function Moon({
  data,
  segments = 44,
  textureSize = 512,
  showOrbit = true,
  onSelect,
  onHover,
  isSelected,
  isHovered,
}: MoonProps) {
  const moonGroupRef = useRef<THREE.Group>(null);
  const orbitRingRef = useRef<THREE.LineLoop>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const reticleRef = useRef<THREE.Mesh>(null);
  const angleRef = useRef(Math.atan2(data.position[2], data.position[0]));
  const { gl } = useThree();

  const anisotropy = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy()), [gl]);
  const textures = useMemo(
    () => getPlanetTextures('moon', textureSize, anisotropy),
    [textureSize, anisotropy],
  );

  const { geo, orbitGeo, reticleGeo } = useMemo(() => {
    const g = new THREE.SphereGeometry(data.radius, segments, segments);
    const pts: THREE.Vector3[] = [];
    const steps = 96;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * data.orbitRadius, 0, Math.sin(a) * data.orbitRadius));
    }
    const o = new THREE.BufferGeometry().setFromPoints(pts);
    const r = new THREE.RingGeometry(data.radius * 1.32, data.radius * 1.39, 64);
    return { geo: g, orbitGeo: o, reticleGeo: r };
  }, [data.radius, data.orbitRadius, segments]);

  useEffect(() => {
    return () => {
      geo.dispose();
      orbitGeo.dispose();
      reticleGeo.dispose();
    };
  }, [geo, orbitGeo, reticleGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const parentId = data.parentId ?? 'earth';
    getLiveBodyPosition(parentId, _parentPos);

    if (orbitRingRef.current) {
      orbitRingRef.current.position.copy(_parentPos);
    }

    const paused = useOrbitalStore.getState().selectedBodyId === data.id;
    angleRef.current += data.orbitSpeed * dt * (paused ? 0.1 : 1.0);

    if (moonGroupRef.current) {
      const x = _parentPos.x + Math.cos(angleRef.current) * data.orbitRadius;
      const y = _parentPos.y + Math.sin(angleRef.current * 0.9) * 1.15;
      const z = _parentPos.z + Math.sin(angleRef.current) * data.orbitRadius;
      moonGroupRef.current.position.set(x, y, z);
      moonGroupRef.current.getWorldPosition(_worldPos);
      setLiveBodyPosition(data.id, _worldPos);
    }

    if (meshRef.current) {
      meshRef.current.rotation.y += data.rotationSpeed * dt;
    }

    if (reticleRef.current) {
      reticleRef.current.lookAt(state.camera.position);
    }
  });

  return (
    <group>
      {showOrbit && (
        <lineLoop ref={orbitRingRef} rotation={[0.14, 0, 0.08]} raycast={noopRaycast}>
          <primitive object={orbitGeo} attach="geometry" />
          <lineBasicMaterial
            color={isSelected || isHovered ? data.accentColor : '#6B8AB8'}
            transparent
            opacity={isSelected ? 0.4 : isHovered ? 0.3 : 0.16}
            depthWrite={false}
          />
        </lineLoop>
      )}

      <group ref={moonGroupRef} position={data.position}>
        <mesh
          ref={meshRef}
          geometry={geo}
          castShadow
          receiveShadow
          onClick={(e) => {
            if (e.delta > 5) return;
            e.stopPropagation();
            onSelect(data.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover(data.id);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onHover(null);
            document.body.style.cursor = 'auto';
          }}
        >
          <meshStandardMaterial
            map={textures.map}
            bumpMap={textures.bumpMap}
            bumpScale={0.085}
            roughness={0.94}
            metalness={0.02}
          />
        </mesh>

        <mesh
          ref={reticleRef}
          geometry={reticleGeo}
          visible={isHovered || isSelected}
          renderOrder={5}
          raycast={noopRaycast}
        >
          <meshBasicMaterial
            color={data.accentColor}
            transparent
            opacity={isSelected ? 0.55 : 0.36}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
});
