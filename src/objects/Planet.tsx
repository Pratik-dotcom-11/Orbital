import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { CelestialBodyData } from '@/src/data/celestialData';
import { getPlanetTextures } from '@/src/utils/proceduralTextures';
import {
  atmosphereFragmentShader,
  atmosphereVertexShader,
  nightLightsFragmentShader,
  nightLightsVertexShader,
  outerGlowFragmentShader,
  outerGlowVertexShader,
  ringFragmentShader,
  ringVertexShader,
} from '@/src/shaders/spaceShaders';
import { SUN_POSITION } from './DistantSun';
import { setLiveBodyPosition } from '@/src/utils/bodyPositions';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';

const _sunDir = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const _scaleVec = new THREE.Vector3();

const noopRaycast = () => null;

interface PlanetProps {
  data: CelestialBodyData;
  segments?: number;
  textureSize?: number;
  showOrbit?: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  isSelected: boolean;
  isHovered: boolean;
}

export const Planet = memo(function Planet({
  data,
  segments = 56,
  textureSize = 512,
  showOrbit = true,
  onSelect,
  onHover,
  isSelected,
  isHovered,
}: PlanetProps) {
  const orbitGroupRef = useRef<THREE.Group>(null);
  const surfaceRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const reticleRef = useRef<THREE.Mesh>(null);
  const orbitAngleRef = useRef(
    data.orbitRadius > 0 ? Math.atan2(data.position[2], data.position[0]) : 0,
  );
  const { gl } = useThree();

  const anisotropy = useMemo(
    () => Math.min(8, gl.capabilities.getMaxAnisotropy()),
    [gl],
  );

  const textures = useMemo(
    () => getPlanetTextures(data.kind, textureSize, anisotropy),
    [data.kind, textureSize, anisotropy],
  );

  const {
    sphereGeo,
    cloudGeo,
    atmosGeo,
    haloGeo,
    ringGeo,
    orbitLineGeo,
    atmosMat,
    haloMat,
    nightMat,
    ringMat,
    reticleGeo,
  } = useMemo(() => {
    const sGeo = new THREE.SphereGeometry(data.radius, segments, segments);
    const cGeo = new THREE.SphereGeometry(data.radius * 1.016, segments, segments);
    const aGeo = new THREE.SphereGeometry(data.radius * 1.032, segments, segments);
    const hGeo = new THREE.SphereGeometry(
      data.radius * 1.19,
      Math.max(32, Math.floor(segments * 0.75)),
      Math.max(32, Math.floor(segments * 0.75)),
    );

    let rGeo: THREE.RingGeometry | null = null;
    let rMat: THREE.ShaderMaterial | null = null;
    if (data.hasRings && textures.ringMap) {
      const inner = data.radius * 1.32;
      const outer = data.radius * 2.52;
      rGeo = new THREE.RingGeometry(inner, outer, 108, 1);
      const pos = rGeo.attributes.position;
      const uv = rGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const dist = Math.sqrt(x * x + y * y);
        const u = (dist - inner) / (outer - inner);
        uv.setXY(i, u, 0.5);
      }
      uv.needsUpdate = true;

      rMat = new THREE.ShaderMaterial({
        vertexShader: ringVertexShader,
        fragmentShader: ringFragmentShader,
        uniforms: {
          uRingMap: { value: textures.ringMap },
          uSunDirection: { value: new THREE.Vector3(...SUN_POSITION).normalize() },
          uPlanetCenter: { value: new THREE.Vector3(...data.position) },
          uPlanetRadius: { value: data.radius },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    }

    let oGeo: THREE.BufferGeometry | null = null;
    if (data.orbitRadius > 0) {
      const pts: THREE.Vector3[] = [];
      const steps = 144;
      for (let i = 0; i <= steps; i++) {
        const ang = (i / steps) * Math.PI * 2;
        pts.push(
          new THREE.Vector3(
            Math.cos(ang) * data.orbitRadius,
            0,
            Math.sin(ang) * data.orbitRadius,
          ),
        );
      }
      oGeo = new THREE.BufferGeometry().setFromPoints(pts);
    }

    const aMat = new THREE.ShaderMaterial({
      vertexShader: atmosphereVertexShader,
      fragmentShader: atmosphereFragmentShader,
      uniforms: {
        uColor: { value: new THREE.Color(data.atmosphereColor) },
        uSunDirection: { value: new THREE.Vector3(...SUN_POSITION).normalize() },
        uIntensity: { value: data.atmosphereIntensity },
        uPower: { value: data.kind === 'earth' ? 3.2 : 3.6 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const hMat = new THREE.ShaderMaterial({
      vertexShader: outerGlowVertexShader,
      fragmentShader: outerGlowFragmentShader,
      uniforms: {
        uColor: { value: new THREE.Color(data.atmosphereColor) },
        uSunDirection: { value: new THREE.Vector3(...SUN_POSITION).normalize() },
        uIntensity: { value: data.atmosphereIntensity * 0.94 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    });

    const nMat =
      data.hasCityLights && textures.lightsMap
        ? new THREE.ShaderMaterial({
            vertexShader: nightLightsVertexShader,
            fragmentShader: nightLightsFragmentShader,
            uniforms: {
              uLightsMap: { value: textures.lightsMap },
              uSunDirection: { value: new THREE.Vector3(...SUN_POSITION).normalize() },
              uOpacity: { value: 0.94 },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        : null;

    const retGeo = new THREE.RingGeometry(data.radius * 1.24, data.radius * 1.28, 72);

    return {
      sphereGeo: sGeo,
      cloudGeo: cGeo,
      atmosGeo: aGeo,
      haloGeo: hGeo,
      ringGeo: rGeo,
      orbitLineGeo: oGeo,
      atmosMat: aMat,
      haloMat: hMat,
      nightMat: nMat,
      ringMat: rMat,
      reticleGeo: retGeo,
    };
  }, [data, segments, textures.lightsMap, textures.ringMap]);

  useEffect(() => {
    return () => {
      sphereGeo.dispose();
      cloudGeo.dispose();
      atmosGeo.dispose();
      haloGeo.dispose();
      ringGeo?.dispose();
      orbitLineGeo?.dispose();
      atmosMat.dispose();
      haloMat.dispose();
      nightMat?.dispose();
      ringMat?.dispose();
      reticleGeo.dispose();
    };
  }, [
    sphereGeo,
    cloudGeo,
    atmosGeo,
    haloGeo,
    ringGeo,
    orbitLineGeo,
    atmosMat,
    haloMat,
    nightMat,
    ringMat,
    reticleGeo,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const pausedBySelection = useOrbitalStore.getState().selectedBodyId === data.id;

    if (orbitGroupRef.current && data.orbitRadius > 0) {
      const speedFactor = pausedBySelection ? 0.12 : 1.0;
      orbitAngleRef.current += data.orbitSpeed * dt * speedFactor;
      orbitGroupRef.current.position.set(
        Math.cos(orbitAngleRef.current) * data.orbitRadius,
        data.position[1],
        Math.sin(orbitAngleRef.current) * data.orbitRadius,
      );
    } else if (orbitGroupRef.current) {
      orbitGroupRef.current.position.set(data.position[0], data.position[1], data.position[2]);
    }

    if (orbitGroupRef.current) {
      orbitGroupRef.current.getWorldPosition(_worldPos);
      setLiveBodyPosition(data.id, _worldPos);

      _sunDir.set(SUN_POSITION[0], SUN_POSITION[1], SUN_POSITION[2]).sub(_worldPos).normalize();
      atmosMat.uniforms.uSunDirection.value.copy(_sunDir);
      haloMat.uniforms.uSunDirection.value.copy(_sunDir);
      if (nightMat) {
        nightMat.uniforms.uSunDirection.value.copy(_sunDir);
      }
      if (ringMat) {
        ringMat.uniforms.uSunDirection.value.copy(_sunDir);
        ringMat.uniforms.uPlanetCenter.value.copy(_worldPos);
      }
    }

    if (surfaceRef.current) {
      surfaceRef.current.rotation.y += data.rotationSpeed * dt;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += data.rotationSpeed * 1.24 * dt;
    }
    if (reticleRef.current) {
      reticleRef.current.lookAt(state.camera.position);
      const targetScale = isHovered || isSelected ? 1.0 : 0.92;
      _scaleVec.set(targetScale, targetScale, targetScale);
      reticleRef.current.scale.lerp(_scaleVec, 0.14);
    }
  });

  const axialTiltRad = THREE.MathUtils.degToRad(data.axialTiltDeg);

  return (
    <group>
      {/* Subtle continuous orbital path ring */}
      {showOrbit && orbitLineGeo && (
        <lineLoop position={[0, data.position[1], 0]} raycast={noopRaycast}>
          <primitive object={orbitLineGeo} attach="geometry" />
          <lineBasicMaterial
            color={isSelected || isHovered ? data.accentColor : '#6B8AB8'}
            transparent
            opacity={isSelected ? 0.36 : isHovered ? 0.28 : 0.14}
            depthWrite={false}
          />
        </lineLoop>
      )}

      <group ref={orbitGroupRef} position={data.position}>
        <group rotation={[0, 0, axialTiltRad]}>
          {/* Primary planetary surface with drag-safe click selection */}
          <mesh
            ref={surfaceRef}
            geometry={sphereGeo}
            castShadow={data.kind !== 'gas-giant' && data.kind !== 'ringed'}
            receiveShadow
            onClick={(e) => {
              if (e.delta > 5) return; // Ignore camera drag releases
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
              bumpScale={
                data.kind === 'mars'
                  ? 0.068
                  : data.kind === 'earth'
                    ? 0.048
                    : data.kind === 'icy'
                      ? 0.058
                      : 0.016
              }
              roughnessMap={textures.roughnessMap}
              roughness={
                data.kind === 'earth'
                  ? 0.94
                  : data.kind === 'icy'
                    ? 0.36
                    : data.kind === 'gas-giant' || data.kind === 'ringed'
                      ? 0.88
                      : 0.92
              }
              metalness={data.kind === 'icy' ? 0.1 : 0.04}
            />
            {nightMat && (
              <mesh
                geometry={sphereGeo}
                material={nightMat}
                scale={[1.002, 1.002, 1.002]}
                renderOrder={1}
                raycast={noopRaycast}
              />
            )}
          </mesh>

          {/* Earth rotating cloud layer */}
          {data.hasClouds && textures.cloudsMap && (
            <mesh ref={cloudsRef} geometry={cloudGeo} raycast={noopRaycast}>
              <meshStandardMaterial
                map={textures.cloudsMap}
                transparent
                opacity={0.76}
                depthWrite={false}
                roughness={0.96}
                metalness={0}
              />
            </mesh>
          )}

          {/* Inner atmospheric Fresnel scattering */}
          {data.atmosphereIntensity > 0.15 && (
            <mesh geometry={atmosGeo} material={atmosMat} renderOrder={2} raycast={noopRaycast} />
          )}

          {/* Outer limb glow halo */}
          {data.atmosphereIntensity > 0.15 && (
            <mesh geometry={haloGeo} material={haloMat} renderOrder={1} raycast={noopRaycast} />
          )}

          {/* Planetary Ring System (Saturn) with analytic planet shadow */}
          {data.hasRings && ringGeo && ringMat && (
            <mesh
              geometry={ringGeo}
              material={ringMat}
              rotation={[Math.PI / 2, 0, 0]}
              renderOrder={3}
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
            />
          )}
        </group>

        {/* Subtle billboarding hover / selection reticle */}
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
            opacity={isSelected ? 0.52 : 0.34}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
});
