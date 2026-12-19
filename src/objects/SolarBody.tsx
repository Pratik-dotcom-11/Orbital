import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { ScientificBodyData } from '@/src/data/solarSystemData';
import { getScientificBodyTextures } from '@/src/utils/planetTextures';
import {
  buildMoonOrbitPoints,
  buildOrbitCurvePoints,
  computeKeplerPosition,
  daysSinceJ2000,
  mapAUtoSceneRadius,
  type VisualizationScaleMode,
} from '@/src/utils/orbitalMechanics';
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
import { getLiveBodyPosition, setLiveBodyPosition } from '@/src/utils/bodyPositions';
import { getLiveSimTimeMs } from '@/src/utils/simClock';
import { getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';

const _sunDir = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const _rawOrb = new THREE.Vector3();
const _parentPos = new THREE.Vector3();
const _tailDir = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const noopRaycast = () => null;

interface SolarBodyProps {
  data: ScientificBodyData;
  scaleMode: VisualizationScaleMode;
  trueScaleDistances: boolean;
  showOrbit: boolean;
  showLabel: boolean;
  venusSurfaceView: boolean;
  segments: number;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  isSelected: boolean;
  isHovered: boolean;
}

export const SolarBody = memo(function SolarBody({
  data,
  scaleMode,
  trueScaleDistances,
  showOrbit,
  showLabel,
  venusSurfaceView,
  segments,
  onSelect,
  onHover,
  isSelected,
  isHovered,
}: SolarBodyProps) {
  const groupRef = useRef<THREE.Group>(null);
  const surfaceRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const reticleRef = useRef<THREE.Mesh>(null);
  const orbitRingRef = useRef<THREE.LineLoop>(null);
  const tailRef = useRef<THREE.Mesh>(null);
  const { gl } = useThree();

  const isMoon = data.category === 'moon';
  const isComet = data.category === 'comet';

  // Radius mapping respecting Scientific vs Cinematic mode
  const baseRadius =
    scaleMode === 'scientific'
      ? Math.max(0.08, data.scientificRadius * (trueScaleDistances ? 0.65 : 0.72))
      : data.cinematicRadius;

  const moonOrbitR =
    isMoon && data.moonOrbitRadius
      ? scaleMode === 'scientific'
        ? data.moonOrbitRadius * (trueScaleDistances ? 0.85 : 0.78)
        : data.moonOrbitRadius
      : 0;

  const texKind = data.id === 'venus' && venusSurfaceView ? 'venus-surface' : data.textureKind;
  const anisotropy = useMemo(() => Math.min(6, gl.capabilities.getMaxAnisotropy()), [gl]);
  const textures = useMemo(() => getScientificBodyTextures(texKind, anisotropy), [texKind, anisotropy]);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const segs = Math.max(16, isMoon || data.category === 'dwarf' || isComet ? Math.floor(segments * 0.55) : segments);

  const {
    sphereGeo,
    cloudGeo,
    atmosGeo,
    haloGeo,
    ringGeo,
    orbitGeo,
    reticleGeo,
    tailGeo,
    atmosMat,
    haloMat,
    nightMat,
    ringMat,
  } = useMemo(() => {
    const sGeo = new THREE.SphereGeometry(baseRadius, segs, segs);
    const cGeo = data.hasClouds ? new THREE.SphereGeometry(baseRadius * 1.018, segs, segs) : null;
    const hasAtmos = data.atmosphereIntensity > 0.14;
    const aGeo = hasAtmos ? new THREE.SphereGeometry(baseRadius * 1.036, Math.max(20, Math.floor(segs * 0.8)), Math.max(20, Math.floor(segs * 0.8))) : null;
    const hGeo = hasAtmos ? new THREE.SphereGeometry(baseRadius * 1.18, Math.max(18, Math.floor(segs * 0.65)), Math.max(18, Math.floor(segs * 0.65))) : null;

    let rGeo: THREE.RingGeometry | null = null;
    let rMat: THREE.ShaderMaterial | null = null;
    if (data.hasRings && textures.ringMap) {
      const inner = data.hasRings === 'uranus' ? baseRadius * 1.48 : baseRadius * 1.32;
      const outer = data.hasRings === 'uranus' ? baseRadius * 1.98 : baseRadius * 2.48;
      rGeo = new THREE.RingGeometry(inner, outer, 84, 1);
      const pos = rGeo.attributes.position;
      const uv = rGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const dist = Math.sqrt(x * x + y * y);
        uv.setXY(i, (dist - inner) / (outer - inner), 0.5);
      }
      uv.needsUpdate = true;

      rMat = new THREE.ShaderMaterial({
        vertexShader: ringVertexShader,
        fragmentShader: ringFragmentShader,
        uniforms: {
          uRingMap: { value: textures.ringMap },
          uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
          uPlanetCenter: { value: new THREE.Vector3() },
          uPlanetRadius: { value: baseRadius },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    }

    let oGeo: THREE.BufferGeometry | null = null;
    if (data.orbit) {
      const pts = isMoon
        ? buildMoonOrbitPoints(data.orbit, moonOrbitR, 64)
        : buildOrbitCurvePoints(data.orbit, scaleMode, trueScaleDistances, isComet ? 160 : 120);
      if (pts.length > 0) oGeo = new THREE.BufferGeometry().setFromPoints(pts);
    }

    const aMat = hasAtmos
      ? new THREE.ShaderMaterial({
          vertexShader: atmosphereVertexShader,
          fragmentShader: atmosphereFragmentShader,
          uniforms: {
            uColor: { value: new THREE.Color(data.atmosphereColor) },
            uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
            uIntensity: { value: data.atmosphereIntensity },
            uPower: { value: data.id === 'earth' ? 3.2 : 3.6 },
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      : null;

    const hMat = hasAtmos
      ? new THREE.ShaderMaterial({
          vertexShader: outerGlowVertexShader,
          fragmentShader: outerGlowFragmentShader,
          uniforms: {
            uColor: { value: new THREE.Color(data.atmosphereColor) },
            uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
            uIntensity: { value: data.atmosphereIntensity * 0.85 },
          },
          transparent: true,
          depthWrite: false,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
        })
      : null;

    const nMat =
      data.hasCityLights && textures.lightsMap
        ? new THREE.ShaderMaterial({
            vertexShader: nightLightsVertexShader,
            fragmentShader: nightLightsFragmentShader,
            uniforms: {
              uLightsMap: { value: textures.lightsMap },
              uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
              uOpacity: { value: 0.94 },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        : null;

    const retGeo = new THREE.RingGeometry(baseRadius * 1.4, baseRadius * 1.46, 56);

    const tGeo = isComet ? new THREE.ConeGeometry(baseRadius * 1.6, baseRadius * 20, 14, 1, true) : null;
    if (tGeo) tGeo.translate(0, baseRadius * 10, 0);

    return {
      sphereGeo: sGeo,
      cloudGeo: cGeo,
      atmosGeo: aGeo,
      haloGeo: hGeo,
      ringGeo: rGeo,
      orbitGeo: oGeo,
      reticleGeo: retGeo,
      tailGeo: tGeo,
      atmosMat: aMat,
      haloMat: hMat,
      nightMat: nMat,
      ringMat: rMat,
    };
  }, [baseRadius, segs, data, textures, isMoon, isComet, moonOrbitR, scaleMode, trueScaleDistances]);

  useEffect(() => {
    return () => {
      sphereGeo.dispose();
      cloudGeo?.dispose();
      atmosGeo?.dispose();
      haloGeo?.dispose();
      ringGeo?.dispose();
      orbitGeo?.dispose();
      reticleGeo.dispose();
      tailGeo?.dispose();
      atmosMat?.dispose();
      haloMat?.dispose();
      nightMat?.dispose();
      ringMat?.dispose();
    };
  }, [sphereGeo, cloudGeo, atmosGeo, haloGeo, ringGeo, orbitGeo, reticleGeo, tailGeo, atmosMat, haloMat, nightMat, ringMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const days = daysSinceJ2000(getLiveSimTimeMs());

    if (groupRef.current && data.orbit) {
      if (isMoon && data.parentId) {
        getLiveBodyPosition(data.parentId, _parentPos);
        if (orbitRingRef.current) orbitRingRef.current.position.copy(_parentPos);
        const moonScale = data.orbit.semiMajorAxis > 0 ? moonOrbitR / data.orbit.semiMajorAxis : 1;
        computeKeplerPosition(data.orbit, days, _rawOrb, moonScale);
        groupRef.current.position.copy(_parentPos).add(_rawOrb);
      } else {
        computeKeplerPosition(data.orbit, days, _rawOrb, 1);
        const rAU = _rawOrb.length();
        if (rAU > 0) {
          const targetR = mapAUtoSceneRadius(rAU, scaleMode, trueScaleDistances);
          _rawOrb.multiplyScalar(targetR / rAU);
        }
        groupRef.current.position.copy(_rawOrb);
      }

      groupRef.current.getWorldPosition(_worldPos);
      setLiveBodyPosition(data.id, _worldPos);

      // Sun is at world origin [0, 0, 0], so sun direction from body = -_worldPos normalized
      _sunDir.copy(_worldPos).negate().normalize();
      if (atmosMat) atmosMat.uniforms.uSunDirection.value.copy(_sunDir);
      if (haloMat) haloMat.uniforms.uSunDirection.value.copy(_sunDir);
      if (nightMat) nightMat.uniforms.uSunDirection.value.copy(_sunDir);
      if (ringMat) {
        ringMat.uniforms.uSunDirection.value.copy(_sunDir);
        ringMat.uniforms.uPlanetCenter.value.copy(_worldPos);
      }

      if (isComet && tailRef.current) {
        // Ion tail always points radially AWAY from the Sun!
        _tailDir.copy(_worldPos).normalize();
        _quat.setFromUnitVectors(_upVec, _tailDir);
        tailRef.current.quaternion.copy(_quat);
      }
    }

    // Proper sidereal rotation direction (negative = retrograde, e.g., Venus & Uranus)
    const paused = useOrbitalStore.getState().simPaused;
    if (surfaceRef.current && !paused) {
      const dir = data.rotationPeriodHours < 0 ? -1 : 1;
      const rate = Math.min(0.65, Math.max(0.015, 24 / Math.max(3, Math.abs(data.rotationPeriodHours))));
      surfaceRef.current.rotation.y += dir * rate * 0.16 * dt;
    }
    if (cloudsRef.current && !paused) {
      cloudsRef.current.rotation.y += 0.042 * dt;
    }
    if (reticleRef.current) {
      reticleRef.current.lookAt(state.camera.position);
    }
  });

  const axialTiltRad = THREE.MathUtils.degToRad(data.axialTiltDeg);
  const scaleX = data.shapeScale ? data.shapeScale[0] : 1;
  const scaleY = data.shapeScale ? data.shapeScale[1] : 1 - (data.oblateness ?? 0);
  const scaleZ = data.shapeScale ? data.shapeScale[2] : 1;

  const orbitOpacity = isSelected
    ? 0.62
    : isHovered
      ? 0.45
      : data.category === 'planet'
        ? 0.22
        : data.category === 'comet'
          ? 0.18
          : isMoon
            ? 0.14
            : 0.12;

  return (
    <group>
      {showOrbit && orbitGeo && (
        <lineLoop ref={orbitRingRef} raycast={noopRaycast}>
          <primitive object={orbitGeo} attach="geometry" />
          <lineBasicMaterial
            color={
              isSelected || isHovered
                ? data.accentColor
                : data.category === 'comet'
                  ? '#39CFFF'
                  : data.category === 'planet'
                    ? data.accentColor
                    : '#7695C2'
            }
            transparent
            opacity={orbitOpacity}
            depthWrite={false}
          />
        </lineLoop>
      )}

      <group ref={groupRef}>
        <group rotation={[0, 0, axialTiltRad]}>
          <mesh
            ref={surfaceRef}
            geometry={sphereGeo}
            scale={[scaleX, scaleY, scaleZ]}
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
              bumpScale={data.category === 'planet' ? 0.045 : 0.03}
              roughnessMap={textures.roughnessMap}
              roughness={data.id === 'earth' ? 0.92 : data.id === 'enceladus' || data.id === 'europa' ? 0.36 : 0.88}
              metalness={data.id === 'mercury' ? 0.08 : 0.02}
            />
            {nightMat && (
              <mesh
                geometry={sphereGeo}
                material={nightMat}
                scale={[1.003, 1.003, 1.003]}
                renderOrder={1}
                raycast={noopRaycast}
              />
            )}
          </mesh>

          {data.hasClouds && cloudGeo && textures.cloudsMap && (
            <mesh ref={cloudsRef} geometry={cloudGeo} raycast={noopRaycast}>
              <meshStandardMaterial
                map={textures.cloudsMap}
                transparent
                opacity={0.72}
                depthWrite={false}
                roughness={0.96}
              />
            </mesh>
          )}

          {atmosGeo && atmosMat && (
            <mesh
              geometry={atmosGeo}
              material={atmosMat}
              scale={[scaleX, scaleY, scaleZ]}
              renderOrder={2}
              raycast={noopRaycast}
            />
          )}

          {haloGeo && haloMat && (
            <mesh
              geometry={haloGeo}
              material={haloMat}
              scale={[scaleX, scaleY, scaleZ]}
              renderOrder={1}
              raycast={noopRaycast}
            />
          )}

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

        {/* Comet glowing coma & sun-repelled ion tail */}
        {isComet && tailGeo && (
          <>
            <sprite scale={[baseRadius * 7.5, baseRadius * 7.5, 1]} raycast={noopRaycast}>
              <spriteMaterial
                map={glowTex}
                color="#9EEBFF"
                transparent
                opacity={0.75}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
            <mesh ref={tailRef} geometry={tailGeo} raycast={noopRaycast}>
              <meshBasicMaterial
                color="#6DD9FF"
                transparent
                opacity={0.28}
                depthWrite={false}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </>
        )}

        {/* Hover / selection reticle */}
        <mesh
          ref={reticleRef}
          geometry={reticleGeo}
          visible={isSelected || isHovered}
          renderOrder={5}
          raycast={noopRaycast}
        >
          <meshBasicMaterial
            color={data.accentColor}
            transparent
            opacity={isSelected ? 0.62 : 0.36}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Optional lightweight object label (toggleable) */}
        {showLabel && !isMoon && (
          <Html
            position={[0, baseRadius * 1.65 + 0.35, 0]}
            center
            distanceFactor={scaleMode === 'scientific' && trueScaleDistances ? 68 : 42}
            style={{ pointerEvents: 'none' }}
          >
            <div
              className="whitespace-nowrap px-1.5 py-0.5 text-[10px] font-medium tracking-[0.06em] uppercase"
              style={{
                color: isSelected ? data.accentColor : 'rgba(234, 242, 255, 0.84)',
                backgroundColor: 'rgba(3, 4, 11, 0.72)',
                border: isSelected ? `1px solid ${data.accentColor}` : '1px solid rgba(168, 198, 255, 0.16)',
              }}
            >
              {data.name}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
});
