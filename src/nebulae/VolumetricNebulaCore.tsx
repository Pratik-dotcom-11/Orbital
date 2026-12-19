import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import {
  getFallbackBlackTexture,
  getFilterModeId,
  getMorphologyId,
  loadNebulaTexture,
  noopRaycast,
  pruneNebulaTextureCache,
  seeded,
  type NebulaEnvProps,
} from './nebulaEngine';
import { NEBULA_RELIEF_FRAGMENT, NEBULA_RELIEF_VERTEX } from './nebulaShaders';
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
  /** Relief Z-displacement amplitude (scaled by user's Gas & Depth slider) */
  depthAmplitude: number;
  /** Optional gentle static orientation to showcase 3D barrel/cliff tilt */
  tilt?: [number, number, number];
  /** Optional gentle idle sway amplitude (0 for crisp silhouette lock like Horsehead) */
  swayAmplitude?: number;
  /** Sparse real-coordinate pinpoint landmark stars (Trapezium, white dwarfs, pulsar) */
  landmarkStars?: EmbeddedStarSpec[];
  /** Number of sparse pinpoint foreground/depth stars distinct from nebular gas */
  embeddedStarCount?: number;
  /** Optional subtle foreground/interior accent child rendered in nebula local space */
  children?: React.ReactNode;
}

export function VolumetricNebulaCore({
  spec,
  filter,
  brightness,
  starDensity,
  particleDensity,
  reliefSegments,
  parallaxSteps,
  veilLayers,
  baseWidth,
  depthAmplitude,
  tilt = [0, 0, 0],
  swayAmplitude = 0.045,
  landmarkStars = [],
  embeddedStarCount = 120,
  children,
}: VolumetricNebulaCoreProps) {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const backVeilRef = useRef<THREE.Mesh>(null);
  const frontVeilRef = useRef<THREE.Mesh>(null);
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

  const [mainTex, setMainTex] = useState<THREE.Texture | null>(null);
  const [irTex, setIrTex] = useState<THREE.Texture | null>(null);

  const morphId = useMemo(() => getMorphologyId(spec.id), [spec.id]);
  const filterModeId = useMemo(() => getFilterModeId(filter), [filter]);
  const baseHeight = useMemo(
    () => baseWidth / (spec.imageAspect || 1),
    [baseWidth, spec.imageAspect],
  );
  const aspectScale = useMemo<[number, number]>(() => {
    const a = spec.imageAspect || 1;
    return a >= 1 ? [1, 1 / a] : [a, 1];
  }, [spec.imageAspect]);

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

  // Lazy-load genuine JWST/Hubble infrared photograph ONLY when Infrared mode is active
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

  // High-resolution displaced geometry for core relief + leaner geometry for soft veils
  const coreGeo = useMemo(
    () => new THREE.PlaneGeometry(baseWidth, baseHeight, reliefSegments, reliefSegments),
    [baseWidth, baseHeight, reliefSegments],
  );
  const veilGeo = useMemo(
    () =>
      new THREE.PlaneGeometry(
        baseWidth * 1.12,
        baseHeight * 1.12,
        Math.max(24, Math.floor(reliefSegments * 0.45)),
        Math.max(24, Math.floor(reliefSegments * 0.45)),
      ),
    [baseWidth, baseHeight, reliefSegments],
  );

  const accentVec = useMemo(() => new THREE.Color(spec.accentColor), [spec.accentColor]);

  const makeShaderMat = (veilRole: number) =>
    new THREE.ShaderMaterial({
      vertexShader: NEBULA_RELIEF_VERTEX,
      fragmentShader: NEBULA_RELIEF_FRAGMENT,
      uniforms: {
        uMap: { value: mainTex ?? fallbackTex },
        uIrMap: { value: irTex ?? fallbackTex },
        uHasIr: { value: irTex ? 1.0 : 0.0 },
        uIrMix: { value: 0.0 },
        uTime: { value: 0.0 },
        uBrightness: { value: brightness },
        uFilterMode: { value: filterModeId },
        uMorphId: { value: morphId },
        uDepthScale: { value: depthAmplitude * particleDensity },
        uOpacity: { value: 0.0 },
        uIsVeil: { value: veilRole === 0 ? 0.0 : 1.0 },
        uVeilRole: { value: veilRole },
        uParallaxSteps: { value: veilRole === 0 ? parallaxSteps : 0.0 },
        uAspectScale: { value: new THREE.Vector2(aspectScale[0], aspectScale[1]) },
        uAccentTint: { value: accentVec.clone() },
        uDetailReveal: { value: 1.0 },
        uHighlightPos: { value: new THREE.Vector3(0, 0, 0) },
        uHighlightRadius: { value: 1.8 },
        uHighlightStrength: { value: 0.0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
    });

  const backMat = useMemo(() => makeShaderMat(-1), // eslint-disable-next-line react-hooks/exhaustive-deps
    [morphId, accentVec],
  );
  const coreMat = useMemo(() => makeShaderMat(0), // eslint-disable-next-line react-hooks/exhaustive-deps
    [morphId, accentVec],
  );
  const frontMat = useMemo(() => makeShaderMat(1), // eslint-disable-next-line react-hooks/exhaustive-deps
    [morphId, accentVec],
  );

  // Clean GPU resource disposal on unmount or nebula switch
  useEffect(() => {
    return () => {
      coreGeo.dispose();
      veilGeo.dispose();
      backMat.dispose();
      coreMat.dispose();
      frontMat.dispose();
    };
  }, [coreGeo, veilGeo, backMat, coreMat, frontMat]);

  // Sparse, distinct, temperature-colored embedded pinpoint stars surrounding the relief
  const { starGeo, starMat } = useMemo(() => {
    const count = Math.max(40, Math.floor(embeddedStarCount * starDensity));
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const r1 = seeded(i * 2.13 + spec.seed * 11.3);
      const r2 = seeded(i * 4.71 + spec.seed * 7.9);
      const r3 = seeded(i * 7.39 + spec.seed * 5.1);

      const x = (r1 - 0.5) * baseWidth * 1.45;
      const y = (r2 - 0.5) * baseHeight * 1.45;
      // Place stars cleanly behind or in front of the relief to reinforce parallax depth
      const isFront = r3 > 0.62;
      const z = isFront ? 1.8 + r3 * 4.6 : -2.6 - r3 * 6.5;

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      // Physically plausible blackbody tint distribution
      if (r3 < 0.25) tmp.set('#B8D6FF');
      else if (r3 < 0.68) tmp.set('#F4F7FF');
      else if (r3 < 0.88) tmp.set('#FFE6C4');
      else tmp.set('#FFC99E');

      const lum = isFront ? 0.55 + (r1 * 0.45) : 0.35 + (r2 * 0.5);
      col[i * 3] = tmp.r * lum;
      col[i * 3 + 1] = tmp.g * lum;
      col[i * 3 + 2] = tmp.b * lum;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({
      size: 0.16,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { starGeo: g, starMat: m };
  }, [embeddedStarCount, starDensity, spec.seed, baseWidth, baseHeight, glowTex]);

  useEffect(() => {
    return () => {
      starGeo.dispose();
      starMat.dispose();
    };
  }, [starGeo, starMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Smooth fade-in only once the genuine photograph finishes loading
    const targetFade = mainTex ? 1 : 0;
    fadeRef.current = THREE.MathUtils.damp(fadeRef.current, targetFade, 5.0, dt);

    // Smooth cross-fade between Hubble/VLT optical and genuine JWST/Hubble infrared photo
    const wantIr = filter === 'infrared' && spec.irImageUrl && irTex ? 1 : 0;
    irMixRef.current = THREE.MathUtils.damp(irMixRef.current, wantIr, 4.5, dt);

    const depthEffective = depthAmplitude * (0.45 + 0.55 * particleDensity);
    const hasIrVal = irTex && spec.irImageUrl && filter === 'infrared' ? 1.0 : 0.0;

    const stateStore = useOrbitalStore.getState();
    const isGuided = stateStore.nebulaExploreMode === 'guided';
    const progress = stateStore.nebulaScrollProgress;

    // Progressive reveal factors (in Free mode everything stays cleanly revealed at 1.0)
    const backReveal = isGuided ? THREE.MathUtils.smoothstep(progress, 0.0, 0.32) * 0.45 + 0.55 : 1.0;
    const frontReveal = isGuided ? THREE.MathUtils.smoothstep(progress, 0.16, 0.56) * 0.58 + 0.42 : 1.0;
    const detailReveal = isGuided ? THREE.MathUtils.smoothstep(progress, 0.05, 0.72) : 0.85;

    // Localized highlight for ONLY the hovered or selected feature
    const activeFeatureId = stateStore.selectedNebulaFeatureId ?? stateStore.hoveredNebulaFeatureId;
    const activeFeature = activeFeatureId
      ? spec.features.find((f) => f.id === activeFeatureId)
      : undefined;
    const targetHStrength = activeFeature ? (stateStore.selectedNebulaFeatureId ? 1.0 : 0.65) : 0.0;
    highlightStrengthRef.current = THREE.MathUtils.damp(
      highlightStrengthRef.current,
      targetHStrength,
      6.0,
      dt,
    );
    if (activeFeature) {
      highlightPosRef.current.lerp(
        new THREE.Vector3(activeFeature.position[0], activeFeature.position[1], activeFeature.position[2]),
        Math.min(1, dt * 8.0),
      );
      highlightRadiusRef.current = THREE.MathUtils.damp(
        highlightRadiusRef.current,
        activeFeature.radius,
        6.0,
        dt,
      );
    }

    const mats = [backMat, coreMat, frontMat];
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i];
      if (mainTex) m.uniforms.uMap.value = mainTex;
      if (irTex) m.uniforms.uIrMap.value = irTex;
      m.uniforms.uHasIr.value = hasIrVal;
      m.uniforms.uIrMix.value = irMixRef.current;
      m.uniforms.uTime.value = reducedMotion ? t * 0.25 : t;
      m.uniforms.uBrightness.value = brightness;
      m.uniforms.uFilterMode.value = filterModeId;
      m.uniforms.uDepthScale.value = depthEffective * (isGuided ? 0.82 + 0.26 * detailReveal : 1.0);
      m.uniforms.uParallaxSteps.value = i === 1 ? parallaxSteps : 0;
      m.uniforms.uAspectScale.value.set(aspectScale[0], aspectScale[1]);
      m.uniforms.uDetailReveal.value = detailReveal;
      m.uniforms.uHighlightPos.value.copy(highlightPosRef.current);
      m.uniforms.uHighlightRadius.value = highlightRadiusRef.current;
      m.uniforms.uHighlightStrength.value = highlightStrengthRef.current;
      m.uniforms.uOpacity.value =
        i === 0
          ? fadeRef.current * (0.65 + 0.35 * particleDensity) * backReveal
          : i === 1
            ? fadeRef.current
            : fadeRef.current * Math.min(1, 0.5 + 0.5 * particleDensity) * frontReveal;
    }

    // Subtle parallax layer separation as user dives deeper into the nebula
    const sep = isGuided ? progress * 0.65 : 0.22;
    if (backVeilRef.current) {
      backVeilRef.current.position.z = -2.0 - sep * 0.9;
    }
    if (frontVeilRef.current) {
      frontVeilRef.current.position.z = 1.55 + sep * 0.7;
    }

    if (groupRef.current) {
      const sway = reducedMotion ? swayAmplitude * 0.15 : swayAmplitude;
      groupRef.current.rotation.y =
        tilt[1] + Math.sin(t * 0.14) * sway;
      groupRef.current.rotation.x =
        tilt[0] + Math.cos(t * 0.11) * (sway * 0.42);
      groupRef.current.rotation.z = tilt[2];
    }
  });

  return (
    <group ref={groupRef}>
      {/* Deep background atmospheric emission veil (softened real-photo haze) */}
      {veilLayers >= 2 && (
        <mesh
          ref={backVeilRef}
          geometry={veilGeo}
          material={backMat}
          position={[0, 0, -2.0]}
          renderOrder={1}
          raycast={noopRaycast}
        />
      )}

      {/* Primary genuine NASA/ESA/Hubble/JWST/ESO sculpted 2.5D relief surface */}
      <mesh
        geometry={coreGeo}
        material={coreMat}
        position={[0, 0, 0]}
        renderOrder={2}
        raycast={noopRaycast}
      />

      {/* Subtle foreground wispy ionized gas veil for genuine depth parallax */}
      {veilLayers >= 3 && (
        <mesh
          ref={frontVeilRef}
          geometry={veilGeo}
          material={frontMat}
          position={[0, 0, 1.55]}
          renderOrder={3}
          raycast={noopRaycast}
        />
      )}

      {/* Sparse temperature-colored pinpoint stars distinct from nebular gas */}
      <points
        geometry={starGeo}
        material={starMat}
        renderOrder={4}
        raycast={noopRaycast}
      />

      {/* Subtle landmark pinpoint glow markers (Trapezium quartet, central white dwarfs, pulsar) */}
      {landmarkStars.map((st, idx) => (
        <sprite
          key={`lm-${idx}`}
          position={st.pos}
          scale={[st.scale, st.scale, 1]}
          renderOrder={5}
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
