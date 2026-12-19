import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sunFragmentShader, sunVertexShader } from '@/src/shaders/spaceShaders';
import { getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { setLiveBodyPosition } from '@/src/utils/bodyPositions';

const _origin = new THREE.Vector3(0, 0, 0);
const noopRaycast = () => null;

interface SolarSunProps {
  radius: number;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  isSelected: boolean;
  isHovered: boolean;
}

/**
 * Detailed heliocentric 3D Sun positioned at world origin [0, 0, 0]:
 * - Animated photosphere granulation + dark sunspot umbra shader
 * - Curved magnetic solar prominence arches
 * - Subtle multi-layer corona glow (controlled, zero whiteout bloom)
 * - Dynamic omni point-light radiating sunlight across all planets
 */
export function SolarSun({ radius, onSelect, onHover, isSelected, isHovered }: SolarSunProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const promGroupRef = useRef<THREE.Group>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const { sunGeo, sunMat, promGeos, promMat, reticleGeo } = useMemo(() => {
    const sGeo = new THREE.SphereGeometry(radius, 48, 48);
    const sMat = new THREE.ShaderMaterial({
      vertexShader: sunVertexShader,
      fragmentShader: sunFragmentShader,
      uniforms: { uTime: { value: 0 } },
    });

    // 4 subtle plasma prominence loops anchored to photosphere surface
    const loops: THREE.TubeGeometry[] = [];
    const anchors = [
      { lat: 0.22, lon: 0.5, h: 1.24, span: 0.26 },
      { lat: -0.18, lon: 2.15, h: 1.19, span: 0.2 },
      { lat: 0.3, lon: 4.05, h: 1.22, span: 0.24 },
      { lat: -0.26, lon: 5.3, h: 1.16, span: 0.18 },
    ];
    for (const a of anchors) {
      const p0 = new THREE.Vector3().setFromSphericalCoords(radius * 0.99, Math.PI / 2 - a.lat, a.lon - a.span / 2);
      const p1 = new THREE.Vector3().setFromSphericalCoords(radius * a.h, Math.PI / 2 - a.lat + 0.04, a.lon - a.span * 0.18);
      const p2 = new THREE.Vector3().setFromSphericalCoords(radius * a.h, Math.PI / 2 - a.lat - 0.03, a.lon + a.span * 0.18);
      const p3 = new THREE.Vector3().setFromSphericalCoords(radius * 0.99, Math.PI / 2 - a.lat, a.lon + a.span / 2);
      const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
      loops.push(new THREE.TubeGeometry(curve, 18, radius * 0.018, 6, false));
    }

    const pMat = new THREE.MeshBasicMaterial({
      color: '#FF7D38',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const rGeo = new THREE.RingGeometry(radius * 1.18, radius * 1.22, 64);

    return { sunGeo: sGeo, sunMat: sMat, promGeos: loops, promMat: pMat, reticleGeo: rGeo };
  }, [radius]);

  useEffect(() => {
    setLiveBodyPosition('sun', _origin);
    return () => {
      sunGeo.dispose();
      sunMat.dispose();
      promGeos.forEach((g) => g.dispose());
      promMat.dispose();
      reticleGeo.dispose();
    };
  }, [sunGeo, sunMat, promGeos, promMat, reticleGeo]);

  const reticleRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    sunMat.uniforms.uTime.value = state.clock.elapsedTime;
    const paused = useOrbitalStore.getState().simPaused;
    if (!paused) {
      if (meshRef.current) meshRef.current.rotation.y += dt * 0.03;
      if (promGroupRef.current) promGroupRef.current.rotation.y += dt * 0.03;
    }
    setLiveBodyPosition('sun', _origin);
    if (reticleRef.current) reticleRef.current.lookAt(state.camera.position);
  });

  return (
    <group>
      {/* Physical light emitted radially from the Sun (no decay for crisp outer-planet illumination) */}
      <pointLight position={[0, 0, 0]} intensity={3.2} distance={0} decay={0} color="#FFF2DF" />

      <mesh
        ref={meshRef}
        geometry={sunGeo}
        material={sunMat}
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          onSelect('sun');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover('sun');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHover(null);
          document.body.style.cursor = 'auto';
        }}
      />

      {/* Solar prominence magnetic loops */}
      <group ref={promGroupRef}>
        {promGeos.map((g, idx) => (
          <mesh key={idx} geometry={g} material={promMat} raycast={noopRaycast} />
        ))}
      </group>

      {/* Controlled inner & outer corona glow */}
      <sprite scale={[radius * 4.4, radius * 4.4, 1]} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#FFC87A"
          transparent
          opacity={0.56}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[radius * 8.2, radius * 8.2, 1]} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#FF8C42"
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      <mesh
        ref={reticleRef}
        geometry={reticleGeo}
        visible={isSelected || isHovered}
        renderOrder={5}
        raycast={noopRaycast}
      >
        <meshBasicMaterial
          color="#FFB86B"
          transparent
          opacity={isSelected ? 0.56 : 0.34}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
