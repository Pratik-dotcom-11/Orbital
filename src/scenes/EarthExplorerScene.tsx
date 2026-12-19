import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getEarthTextures } from '@/src/utils/earthTextures';
import { getScientificBodyTextures } from '@/src/utils/planetTextures';
import {
  identifyGeoPoint,
  latLonToLocalSpherePoint,
  localSpherePointToLatLon,
} from '@/src/data/earthGeographyData';
import {
  atmosphereFragmentShader,
  atmosphereVertexShader,
  nightLightsFragmentShader,
  nightLightsVertexShader,
  outerGlowFragmentShader,
  outerGlowVertexShader,
} from '@/src/shaders/spaceShaders';
import { Starfield } from '@/src/objects/Starfield';
import { DeepSpaceSky } from '@/src/objects/DeepSpaceSky';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import type { getQualitySettings } from '@/src/utils/webgl';

const EARTH_RADIUS = 3.2;
const SUN_DIR = new THREE.Vector3(14, 5, 10).normalize();
const noopRaycast = () => null;

interface EarthExplorerSceneProps {
  qualityProfile: ReturnType<typeof getQualitySettings>;
}

/**
 * Dedicated geographically accurate interactive Earth Globe powered by bundled
 * Natural Earth 1:110m vector coastlines & political borders (`world-atlas`).
 * Supports layer toggles, exact 3D-sphere-to-lat/lon click coordinate picking,
 * city lights terminator masking, cloud drift, coordinate grid, and orbiting Moon.
 */
export function EarthExplorerScene({ qualityProfile }: EarthExplorerSceneProps) {
  const globeRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const moonRef = useRef<THREE.Mesh>(null);
  const { gl } = useThree();

  const earthLayers = useOrbitalStore((s) => s.earthLayers);
  const selectedGeoPoint = useOrbitalStore((s) => s.selectedGeoPoint);
  const setSelectedGeoPoint = useOrbitalStore((s) => s.setSelectedGeoPoint);
  const simPaused = useOrbitalStore((s) => s.simPaused);

  const anisotropy = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy()), [gl]);
  const texSize = qualityProfile.dpr >= 1.2 ? 1024 : 512;
  const earthTex = useMemo(() => getEarthTextures(texSize, anisotropy), [texSize, anisotropy]);
  const moonTex = useMemo(() => getScientificBodyTextures('moon', anisotropy), [anisotropy]);

  const {
    sphereGeo,
    cloudGeo,
    atmosGeo,
    haloGeo,
    moonGeo,
    atmosMat,
    haloMat,
    nightMat,
  } = useMemo(() => {
    const segs = Math.max(48, qualityProfile.sphereSegments);
    const sGeo = new THREE.SphereGeometry(EARTH_RADIUS, segs, segs);
    const cGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.015, segs, segs);
    const aGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.032, segs, segs);
    const hGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.18, 40, 40);
    const mGeo = new THREE.SphereGeometry(0.68, 32, 32);

    const aMat = new THREE.ShaderMaterial({
      vertexShader: atmosphereVertexShader,
      fragmentShader: atmosphereFragmentShader,
      uniforms: {
        uColor: { value: new THREE.Color('#39CFFF') },
        uSunDirection: { value: SUN_DIR.clone() },
        uIntensity: { value: 1.02 },
        uPower: { value: 3.1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const hMat = new THREE.ShaderMaterial({
      vertexShader: outerGlowVertexShader,
      fragmentShader: outerGlowFragmentShader,
      uniforms: {
        uColor: { value: new THREE.Color('#38D9C8') },
        uSunDirection: { value: SUN_DIR.clone() },
        uIntensity: { value: 0.92 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    });

    const nMat = new THREE.ShaderMaterial({
      vertexShader: nightLightsVertexShader,
      fragmentShader: nightLightsFragmentShader,
      uniforms: {
        uLightsMap: { value: earthTex.lightsMap },
        uSunDirection: { value: SUN_DIR.clone() },
        uOpacity: { value: 1.0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return {
      sphereGeo: sGeo,
      cloudGeo: cGeo,
      atmosGeo: aGeo,
      haloGeo: hGeo,
      moonGeo: mGeo,
      atmosMat: aMat,
      haloMat: hMat,
      nightMat: nMat,
    };
  }, [qualityProfile.sphereSegments, earthTex.lightsMap]);

  useEffect(() => {
    return () => {
      sphereGeo.dispose();
      cloudGeo.dispose();
      atmosGeo.dispose();
      haloGeo.dispose();
      moonGeo.dispose();
      atmosMat.dispose();
      haloMat.dispose();
      nightMat.dispose();
    };
  }, [sphereGeo, cloudGeo, atmosGeo, haloGeo, moonGeo, atmosMat, haloMat, nightMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!simPaused && cloudsRef.current) {
      cloudsRef.current.rotation.y += dt * 0.018;
    }
    if (moonRef.current) {
      const a = state.clock.elapsedTime * 0.08 + 0.85;
      moonRef.current.position.set(Math.cos(a) * 11.2, Math.sin(a * 0.5) * 1.4, Math.sin(a) * 11.2);
      moonRef.current.rotation.y = -a;
    }
  });

  const markerLocalPos = useMemo(() => {
    if (!selectedGeoPoint) return null;
    return latLonToLocalSpherePoint(selectedGeoPoint.lat, selectedGeoPoint.lon, EARTH_RADIUS * 1.018);
  }, [selectedGeoPoint]);

  const activeBaseMap = earthLayers.elevation
    ? earthTex.elevationMap
    : earthLayers.day
      ? earthTex.dayMap
      : null;

  return (
    <group>
      <DeepSpaceSky />
      <Starfield count={Math.min(4800, qualityProfile.starCount)} spread={220} galacticBand />
      <directionalLight position={[14, 5, 10]} intensity={3.15} color="#FFF2DC" />
      <hemisphereLight args={['#38A8E0', '#161230', 0.38]} />
      <directionalLight position={[-12, -4, -10]} intensity={0.55} color="#8057FF" />

      {/* Authentic 23.44° axial tilt group */}
      <group rotation={[0, 0, THREE.MathUtils.degToRad(23.439)]}>
        <mesh
          ref={globeRef}
          geometry={sphereGeo}
          onClick={(e) => {
            if (e.delta > 5) return;
            e.stopPropagation();
            if (!globeRef.current) return;
            const localPt = globeRef.current.worldToLocal(e.point.clone());
            const { lat, lon } = localSpherePointToLatLon(localPt.x, localPt.y, localPt.z);
            playSubtleTone(680, 0.07);
            setSelectedGeoPoint(identifyGeoPoint(lat, lon));
          }}
        >
          <meshStandardMaterial
            map={activeBaseMap}
            color={activeBaseMap ? '#FFFFFF' : '#10182E'}
            bumpMap={earthLayers.terrain ? earthTex.bumpMap : undefined}
            bumpScale={earthLayers.terrain ? 0.065 : 0}
            roughnessMap={earthTex.roughnessMap}
            roughness={0.86}
            metalness={0.04}
          />

          {/* Political borders overlay (Natural Earth 1:110m) */}
          {earthLayers.political && (
            <mesh geometry={sphereGeo} scale={[1.003, 1.003, 1.003]} renderOrder={1} raycast={noopRaycast}>
              <meshBasicMaterial
                map={earthTex.politicalMap}
                transparent
                opacity={0.88}
                depthWrite={false}
              />
            </mesh>
          )}

          {/* Lat/Lon coordinate grid & Equator/Tropics/Polar circles */}
          {earthLayers.grid && (
            <mesh geometry={sphereGeo} scale={[1.006, 1.006, 1.006]} renderOrder={2} raycast={noopRaycast}>
              <meshBasicMaterial
                map={earthTex.gridMap}
                transparent
                opacity={0.85}
                depthWrite={false}
              />
            </mesh>
          )}

          {/* Nighttime city lights masked to solar terminator */}
          {earthLayers.nightLights && (
            <mesh
              geometry={sphereGeo}
              material={nightMat}
              scale={[1.004, 1.004, 1.004]}
              renderOrder={2}
              raycast={noopRaycast}
            />
          )}

          {/* Selected geographic coordinate pin marker */}
          {markerLocalPos && (
            <mesh position={markerLocalPos} renderOrder={6} raycast={noopRaycast}>
              <sphereGeometry args={[0.075, 16, 16]} />
              <meshBasicMaterial color="#39CFFF" />
            </mesh>
          )}
        </mesh>

        {/* Cloud layer */}
        {earthLayers.clouds && (
          <mesh ref={cloudsRef} geometry={cloudGeo} raycast={noopRaycast}>
            <meshStandardMaterial
              map={earthTex.cloudsMap}
              transparent
              opacity={0.8}
              depthWrite={false}
              roughness={0.95}
            />
          </mesh>
        )}

        {/* Atmosphere scattering & outer limb halo */}
        {earthLayers.atmosphere && (
          <>
            <mesh geometry={atmosGeo} material={atmosMat} renderOrder={3} raycast={noopRaycast} />
            <mesh geometry={haloGeo} material={haloMat} renderOrder={1} raycast={noopRaycast} />
          </>
        )}
      </group>

      {/* Earth's Moon orbiting subtly for astronomical context */}
      <mesh ref={moonRef} geometry={moonGeo} position={[11.2, 0.8, 0]} raycast={noopRaycast}>
        <meshStandardMaterial map={moonTex.map} bumpMap={moonTex.bumpMap} bumpScale={0.05} roughness={0.94} />
      </mesh>
    </group>
  );
}
