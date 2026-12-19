import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import {
  getFallbackBlackTexture,
  getFilterModeId,
  getMorphologyId,
  getNebulaNoiseTexture,
  loadNebulaTexture,
  noopRaycast,
  pruneNebulaTextureCache,
  seeded,
  type NebulaEnvProps,
} from './nebulaEngine';
import { getLiveNebulaScrollProgress, isNebulaInMotion } from '@/src/utils/nebulaScrollState';
import { NEBULA_VOLUME_FRAGMENT, NEBULA_VOLUME_VERTEX } from './nebulaShaders';
import { NebulaFeatureMarkers } from './NebulaFeatureMarkers';

interface EmbeddedStarSpec {
  pos: [number, number, number];
  scale: number;
  color: string;
  opacity?: number;
}

interface VolumetricNebulaCoreProps extends NebulaEnvProps {
  /** Base physical width in scene units; height computed strictly from imageAspect */
  baseWidth: number;
  /** Volumetric depth thickness scale (replaces old flat vertex displacement) */
  depthAmplitude: number;
  /** Optional gentle static orientation to showcase 3D barrel/cliff tilt */
  tilt?: [number, number, number];
  /** Optional gentle idle sway amplitude */
  swayAmplitude?: number;
  /** Sparse real-coordinate pinpoint landmark stars (Trapezium, white dwarfs, pulsar) */
  landmarkStars?: EmbeddedStarSpec[];
  /** Number of sparse pinpoint foreground/embedded stars distributed in 3D space */
  embeddedStarCount?: number;
  /** Optional child rendered in nebula local space */
  children?: React.ReactNode;
}

const _invMatrix = new THREE.Matrix4();
const _camLocal = new THREE.Vector3();
const _targetHighlightVec = new THREE.Vector3();

/**
 * True 3D Volumetric Ray-Marched Nebula Core.
 *
 * Uses a SINGLE enclosing BoxGeometry rendered from BackSide with Beer-Lambert
 * ray-marching, 3D domain-warped FBM density fields, object-specific morphologies,
 * dust extinction, and seamless front-hemisphere conditioning from genuine
 * NASA/ESA/Hubble/JWST/ESO photographs. Zero flat planes or polygon seams!
 */
export function VolumetricNebulaCore({
  spec,
  filter,
  brightness,
  starDensity,
  particleDensity,
  parallaxSteps,
  baseWidth,
  depthAmplitude,
  tilt = [0, 0, 0],
  swayAmplitude = 0.035,
  landmarkStars = [],
  embeddedStarCount = 140,
  children,
}: VolumetricNebulaCoreProps) {
  const { gl, camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const volumeMeshRef = useRef<THREE.Mesh>(null);
  const fadeRef = useRef(0);
  const irMixRef = useRef(filter === 'infrared' && spec.irImageUrl ? 1 : 0);
  const highlightStrengthRef = useRef(0);
  const highlightPosRef = useRef(new THREE.Vector3(0, 0, 0));
  const highlightRadiusRef = useRef(1.8);

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const fallbackTex = useMemo(() => getFallbackBlackTexture(), []);
  const noiseTex = useMemo(() => getNebulaNoiseTexture(), []);

  const [mainTex, setMainTex] = useState<THREE.Texture | null>(null);
  const [irTex, setIrTex] = useState<THREE.Texture | null>(null);

  const morphId = useMemo(() => getMorphologyId(spec.id), [spec.id]);
  const filterModeId = useMemo(() => getFilterModeId(filter), [filter]);
  const baseHeight = useMemo(
    () => baseWidth / (spec.imageAspect || 1),
    [baseWidth, spec.imageAspect],
  );

  // Generous 3D bounding box so clouds decay smoothly to exact 0.0 before any wall
  const boxSize = useMemo<[number, number, number]>(() => {
    const w = baseWidth * 1.18;
    const h = baseHeight * 1.18;
    const d = Math.max(w, h) * (0.68 + Math.min(0.28, depthAmplitude * 0.065));
    return [w, h, d];
  }, [baseWidth, baseHeight, depthAmplitude]);

  const boxHalf = useMemo(
    () => new THREE.Vector3(boxSize[0] * 0.5, boxSize[1] * 0.5, boxSize[2] * 0.5),
    [boxSize],
  );

  // Adaptive ray-marching step budget (rest vs active scroll/orbit motion)
  const { restSteps, moveSteps } = useMemo(() => {
    if (parallaxSteps >= 8) return { restSteps: 44, moveSteps: 34 }; // cinematic
    if (parallaxSteps >= 6) return { restSteps: 36, moveSteps: 28 }; // high
    if (parallaxSteps >= 4) return { restSteps: 28, moveSteps: 22 }; // balanced
    return { restSteps: 20, moveSteps: 16 }; // performance / software GL
  }, [parallaxSteps]);
  const liveStepsRef = useRef(restSteps);

  const setNebulaLoading = useOrbitalStore((s) => s.setNebulaLoading);

  // Lazy-load primary genuine astronomical reference texture
  useEffect(() => {
    let active = true;
    fadeRef.current = 0;

    const keepUrls = [spec.imageUrl];
    if (spec.irImageUrl) keepUrls.push(spec.irImageUrl);
    pruneNebulaTextureCache(keepUrls);

    const immediate = loadNebulaTexture(
      spec.imageUrl,
      maxAniso,
      (tex) => {
        if (active) {
          setMainTex(tex);
          setNebulaLoading(false);
        }
      },
      () => {
        if (active) setNebulaLoading(false);
      },
    );
    if (immediate) {
      setMainTex(immediate);
      setNebulaLoading(false);
    } else {
      setNebulaLoading(true);
    }

    return () => {
      active = false;
    };
  }, [spec.imageUrl, spec.irImageUrl, maxAniso, setNebulaLoading]);

  // Lazy-load genuine JWST/Hubble infrared photograph when Infrared mode is active
  useEffect(() => {
    if (!spec.irImageUrl || filter !== 'infrared') return;
    let active = true;
    const immediate = loadNebulaTexture(spec.irImageUrl, maxAniso, (tex) => {
      if (active) setIrTex(tex);
    });
    if (immediate) setIrTex(immediate);
    return () => {
      active = false;
    };
  }, [spec.irImageUrl, filter, maxAniso]);

  const volumeGeo = useMemo(
    () => new THREE.BoxGeometry(boxSize[0], boxSize[1], boxSize[2]),
    [boxSize],
  );

  const primaryColor = useMemo(() => new THREE.Color(spec.primaryColor), [spec.primaryColor]);
  const secondaryColor = useMemo(() => new THREE.Color(spec.secondaryColor), [spec.secondaryColor]);
  const accentColor = useMemo(() => new THREE.Color(spec.accentColor), [spec.accentColor]);
  const coreColor = useMemo(() => new THREE.Color(spec.coreColor), [spec.coreColor]);

  const volumeMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: NEBULA_VOLUME_VERTEX,
        fragmentShader: NEBULA_VOLUME_FRAGMENT,
        uniforms: {
          uMap: { value: fallbackTex },
          uIrMap: { value: fallbackTex },
          uNoiseTex: { value: noiseTex },
          uHasIr: { value: 0.0 },
          uIrMix: { value: 0.0 },
          uCamLocalPos: { value: new THREE.Vector3(0, 0, 22) },
          uBoxHalf: { value: boxHalf.clone() },
          uAspect: { value: spec.imageAspect || 1.0 },
          uTime: { value: 0.0 },
          uMorphId: { value: morphId },
          uFilterMode: { value: filterModeId },
          uBrightness: { value: brightness },
          uDensityScale: { value: particleDensity },
          uOpacity: { value: 0.0 },
          uSteps: { value: restSteps },
          uSeed: { value: spec.seed },
          uPrimaryColor: { value: primaryColor.clone() },
          uSecondaryColor: { value: secondaryColor.clone() },
          uAccentColor: { value: accentColor.clone() },
          uCoreColor: { value: coreColor.clone() },
          uOuterReveal: { value: 1.0 },
          uInnerReveal: { value: 1.0 },
          uDetailReveal: { value: 1.0 },
          uHighlightPos: { value: new THREE.Vector3(0, 0, 0) },
          uHighlightRadius: { value: 1.8 },
          uHighlightStrength: { value: 0.0 },
        },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        side: THREE.BackSide,
        blending: THREE.NormalBlending,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [morphId, spec.seed, boxHalf, primaryColor, secondaryColor, accentColor, coreColor],
  );

  useEffect(() => {
    return () => {
      volumeGeo.dispose();
      volumeMat.dispose();
    };
  }, [volumeGeo, volumeMat]);

  // Embedded pinpoint stars distributed naturally throughout the 3D volume
  const { starGeo, starMat } = useMemo(() => {
    const count = Math.max(50, Math.floor(embeddedStarCount * starDensity));
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const r1 = seeded(i * 2.13 + spec.seed * 11.3);
      const r2 = seeded(i * 4.71 + spec.seed * 7.9);
      const r3 = seeded(i * 7.39 + spec.seed * 5.1);

      const theta = r1 * Math.PI * 2;
      const phi = Math.acos(2 * r2 - 1);
      const rad = 0.25 + Math.pow(r3, 0.72) * 0.92;

      pos[i * 3] = Math.sin(phi) * Math.cos(theta) * boxHalf.x * rad * 1.12;
      pos[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * boxHalf.y * rad * 1.12;
      pos[i * 3 + 2] = Math.cos(phi) * boxHalf.z * rad * 1.15;

      if (r3 < 0.28) tmp.set('#B8D8FF');
      else if (r3 < 0.70) tmp.set('#F5F8FF');
      else if (r3 < 0.90) tmp.set('#FFE7C4');
      else tmp.set('#FFC99E');

      const lum = 0.35 + r2 * 0.6;
      col[i * 3] = tmp.r * lum;
      col[i * 3 + 1] = tmp.g * lum;
      col[i * 3 + 2] = tmp.b * lum;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({
      size: 0.17,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { starGeo: g, starMat: m };
  }, [embeddedStarCount, starDensity, spec.seed, boxHalf, glowTex]);

  useEffect(() => {
    return () => {
      starGeo.dispose();
      starMat.dispose();
    };
  }, [starGeo, starMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Gentle fade-in (works even before photo arrives since volume is true 3D!)
    const targetFade = mainTex ? 1 : 0.72;
    fadeRef.current = THREE.MathUtils.damp(fadeRef.current, targetFade, 4.5, dt);

    const wantIr = filter === 'infrared' && spec.irImageUrl && irTex ? 1 : 0;
    irMixRef.current = THREE.MathUtils.damp(irMixRef.current, wantIr, 4.0, dt);

    if (groupRef.current) {
      const sway = reducedMotion ? swayAmplitude * 0.12 : swayAmplitude;
      groupRef.current.rotation.y = tilt[1] + Math.sin(t * 0.12) * sway;
      groupRef.current.rotation.x = tilt[0] + Math.cos(t * 0.09) * (sway * 0.42);
      groupRef.current.rotation.z = tilt[2];
      groupRef.current.updateMatrixWorld();
    }

    // Transform world camera position into volume local space (100% WebGL1/2 safe!)
    if (volumeMeshRef.current) {
      _invMatrix.copy(volumeMeshRef.current.matrixWorld).invert();
      _camLocal.copy(camera.position).applyMatrix4(_invMatrix);
    }

    const store = useOrbitalStore.getState();
    const isGuided = store.nebulaExploreMode === 'guided';
    const progress = getLiveNebulaScrollProgress();

    // Progressive reveal factors (in Free mode everything stays cleanly revealed)
    const outerReveal = isGuided ? 0.62 + 0.38 * THREE.MathUtils.smoothstep(progress, 0.0, 0.34) : 1.0;
    const innerReveal = isGuided ? 0.72 + 0.28 * THREE.MathUtils.smoothstep(progress, 0.12, 0.56) : 1.0;
    const detailReveal = isGuided ? THREE.MathUtils.smoothstep(progress, 0.04, 0.78) : 0.88;

    // Localized highlight inside the 3D gas volume for ONLY hovered/selected feature
    const activeFeatureId = store.selectedNebulaFeatureId ?? store.hoveredNebulaFeatureId;
    const activeFeature = activeFeatureId
      ? spec.features.find((f) => f.id === activeFeatureId)
      : undefined;
    const targetHStrength = activeFeature ? (store.selectedNebulaFeatureId ? 1.0 : 0.62) : 0.0;
    highlightStrengthRef.current = THREE.MathUtils.damp(
      highlightStrengthRef.current,
      targetHStrength,
      6.0,
      dt,
    );
    if (activeFeature) {
      _targetHighlightVec.set(
        activeFeature.position[0],
        activeFeature.position[1],
        activeFeature.position[2],
      );
      highlightPosRef.current.lerp(_targetHighlightVec, Math.min(1, dt * 8.0));
      highlightRadiusRef.current = THREE.MathUtils.damp(
        highlightRadiusRef.current,
        activeFeature.radius,
        6.0,
        dt,
      );
    }

    // Smoothly drop step count slightly ONLY while actively scrolling/orbiting for locked 60fps
    const targetSteps = isNebulaInMotion() ? moveSteps : restSteps;
    liveStepsRef.current = THREE.MathUtils.damp(liveStepsRef.current, targetSteps, 10.0, dt);

    const u = volumeMat.uniforms;
    if (mainTex) u.uMap.value = mainTex;
    if (irTex) u.uIrMap.value = irTex;
    u.uNoiseTex.value = noiseTex;
    u.uHasIr.value = irTex && spec.irImageUrl && filter === 'infrared' ? 1.0 : 0.0;
    u.uIrMix.value = irMixRef.current;
    u.uCamLocalPos.value.copy(_camLocal);
    u.uBoxHalf.value.copy(boxHalf);
    u.uAspect.value = spec.imageAspect || 1.0;
    u.uTime.value = reducedMotion ? t * 0.2 : t;
    u.uFilterMode.value = filterModeId;
    u.uBrightness.value = brightness;
    u.uDensityScale.value = 0.68 + 0.52 * particleDensity;
    u.uOpacity.value = fadeRef.current;
    u.uSteps.value = Math.round(liveStepsRef.current);
    u.uOuterReveal.value = outerReveal;
    u.uInnerReveal.value = innerReveal;
    u.uDetailReveal.value = detailReveal;
    u.uHighlightPos.value.copy(highlightPosRef.current);
    u.uHighlightRadius.value = highlightRadiusRef.current;
    u.uHighlightStrength.value = highlightStrengthRef.current;
  });

  return (
    <group ref={groupRef}>
      {/* Single continuous 3D ray-marched volumetric gas cloud (BackSide, ZERO flat planes!) */}
      <mesh
        ref={volumeMeshRef}
        geometry={volumeGeo}
        material={volumeMat}
        renderOrder={2}
        raycast={noopRaycast}
      />

      {/* Embedded 3D starfield distributed smoothly around and behind the cloud */}
      <points
        geometry={starGeo}
        material={starMat}
        renderOrder={1}
        raycast={noopRaycast}
      />

      {/* Subtle landmark pinpoint glow markers (Trapezium, white dwarfs, pulsar) */}
      {landmarkStars.map((st, idx) => (
        <sprite
          key={`lm-${idx}`}
          position={st.pos}
          scale={[st.scale, st.scale, 1]}
          renderOrder={4}
          raycast={noopRaycast}
        >
          <spriteMaterial
            map={glowTex}
            color={st.color}
            transparent
            opacity={(st.opacity ?? 0.72) * fadeRef.current}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}

      {/* Interactive raycastable 3D feature markers aligned directly to nebula local space */}
      <NebulaFeatureMarkers spec={spec} reducedMotion={reducedMotion} />

      {children}
    </group>
  );
}
