import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { NebulaFeature, NebulaSpec } from '@/src/data/nebulaData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { getLiveNebulaScrollProgress } from '@/src/utils/nebulaScrollState';
import { playSpatialFeatureChime, playSubtleTone } from '@/src/systems/AudioSystem';

interface NebulaFeatureMarkersProps {
  spec: NebulaSpec;
  reducedMotion: boolean;
}

function getMarkerRevealFactor(
  feature: NebulaFeature,
  exploreMode: 'guided' | 'free',
  scrollProgress: number,
  isSelected: boolean,
  isHovered: boolean,
): number {
  if (isSelected || isHovered) return 1.0;
  if (exploreMode === 'free') return 0.92;
  // In Guided mode, smoothly reveal markers as the scroll journey enters their stage
  const [start, end] = feature.revealRange;
  const fadeStart = Math.max(0, start - 0.10);
  if (scrollProgress >= end) return 0.9;
  if (scrollProgress <= fadeStart) return 0.16; // faint subtle anchor so users know it's explorable
  const t = Math.max(0, Math.min(1, (scrollProgress - fadeStart) / Math.max(0.01, start - fadeStart)));
  return 0.16 + 0.84 * (t * t * (3 - 2 * t));
}

function SingleFeatureMarker({
  feature,
  accentColor,
  reducedMotion,
}: {
  feature: NebulaFeature;
  accentColor: string;
  reducedMotion: boolean;
}) {
  const exploreMode = useOrbitalStore((s) => s.nebulaExploreMode);
  const selectedId = useOrbitalStore((s) => s.selectedNebulaFeatureId);
  const hoveredId = useOrbitalStore((s) => s.hoveredNebulaFeatureId);
  const markersVisible = useOrbitalStore((s) => s.nebulaMarkersVisible);
  const selectFeature = useOrbitalStore((s) => s.selectNebulaFeature);
  const setHovered = useOrbitalStore((s) => s.setHoveredNebulaFeature);
  const setNebulaInfoVisible = useOrbitalStore((s) => s.setNebulaInfoVisible);
  const triggerCamera = useOrbitalStore((s) => s.triggerCamera);

  const isSelected = selectedId === feature.id;
  const isHovered = hoveredId === feature.id;
  const lastTapRef = useRef(0);

  const outerRingRef = useRef<THREE.Mesh>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const coreDotRef = useRef<THREE.Mesh>(null);
  const labelDivRef = useRef<HTMLDivElement>(null);

  const ringGeo = useMemo(() => new THREE.RingGeometry(0.18, 0.225, 32), []);
  const pulseGeo = useMemo(() => new THREE.RingGeometry(0.27, 0.305, 32), []);
  const dotGeo = useMemo(() => new THREE.CircleGeometry(0.06, 20), []);
  const hitGeo = useMemo(() => new THREE.SphereGeometry(0.58, 12, 12), []);

  useEffect(() => {
    return () => {
      ringGeo.dispose();
      pulseGeo.dispose();
      dotGeo.dispose();
      hitGeo.dispose();
    };
  }, [ringGeo, pulseGeo, dotGeo, hitGeo]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const scrollProgress = getLiveNebulaScrollProgress();
    const reveal = getMarkerRevealFactor(feature, exploreMode, scrollProgress, isSelected, isHovered);
    const visOpacity = markersVisible || isSelected || isHovered ? reveal : 0;

    if (outerRingRef.current) {
      outerRingRef.current.lookAt(state.camera.position);
      const scale = isSelected ? 1.38 : isHovered ? 1.22 : 1.0;
      outerRingRef.current.scale.setScalar(scale);
      const mat = outerRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = visOpacity * (isSelected ? 0.96 : isHovered ? 0.88 : 0.62);
    }

    if (coreDotRef.current) {
      coreDotRef.current.lookAt(state.camera.position);
      const mat = coreDotRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = visOpacity * (isSelected || isHovered ? 1.0 : 0.78);
    }

    if (pulseRingRef.current) {
      pulseRingRef.current.lookAt(state.camera.position);
      const mat = pulseRingRef.current.material as THREE.MeshBasicMaterial;
      if (isSelected || isHovered) {
        const wave = reducedMotion ? 0.35 : (t * 0.9) % 1;
        const pScale = 1.0 + wave * 1.15;
        pulseRingRef.current.scale.setScalar(pScale);
        mat.opacity = visOpacity * (1.0 - wave) * (isSelected ? 0.72 : 0.45);
        pulseRingRef.current.visible = true;
      } else {
        pulseRingRef.current.visible = false;
      }
    }

    if (labelDivRef.current) {
      const inStageWindow =
        exploreMode === 'guided' &&
        scrollProgress >= feature.revealRange[0] - 0.04 &&
        scrollProgress <= feature.revealRange[1] + 0.14;
      const shouldShow =
        isSelected || isHovered || (markersVisible && (inStageWindow || scrollProgress >= 0.88));
      labelDivRef.current.style.opacity = shouldShow ? '1' : '0';
      labelDivRef.current.style.visibility = shouldShow ? 'visible' : 'hidden';
    }
  });

  const focusCamera = () => {
    playSpatialFeatureChime(feature.kind, feature.position[0]);
    selectFeature(feature.id);
    setNebulaInfoVisible(true);
    triggerCamera({
      type: 'focus-custom',
      position: feature.cameraPosition,
      target: feature.position,
    });
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const now = performance.now();
    if (now - lastTapRef.current < 340) {
      // Double-click / double-tap smoothly focuses the camera right on this structure
      focusCamera();
    } else {
      playSpatialFeatureChime(feature.kind, feature.position[0]);
      playSubtleTone(520, 0.04);
      selectFeature(feature.id);
      setNebulaInfoVisible(true);
    }
    lastTapRef.current = now;
  };

  const handleDoubleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    focusCamera();
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    setHovered(feature.id);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    if (useOrbitalStore.getState().hoveredNebulaFeatureId === feature.id) {
      setHovered(null);
    }
  };

  const ringColor = isSelected ? '#55C7FF' : isHovered ? '#EAF3FF' : accentColor;

  return (
    <group position={feature.position}>
      {/* Invisible generous hit sphere so mobile taps & mouse clicks are effortless */}
      <mesh
        geometry={hitGeo}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        renderOrder={8}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Delicate crisp reticle ring */}
      <mesh ref={outerRingRef} geometry={ringGeo} renderOrder={9}>
        <meshBasicMaterial
          color={ringColor}
          transparent
          opacity={0.7}
          depthTest={false}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Tiny center anchor dot */}
      <mesh ref={coreDotRef} geometry={dotGeo} renderOrder={10}>
        <meshBasicMaterial
          color={isSelected ? '#FFFFFF' : ringColor}
          transparent
          opacity={0.9}
          depthTest={false}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Localized expanding highlight ring (selected/hovered ONLY) */}
      <mesh ref={pulseRingRef} geometry={pulseGeo} renderOrder={9} visible={false}>
        <meshBasicMaterial
          color="#55C7FF"
          transparent
          opacity={0.5}
          depthTest={false}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Clean astronomical label — toggled via direct DOM ref, zero React re-renders per frame */}
      <Html
        position={[0, isSelected ? 0.56 : 0.44, 0]}
        center
        distanceFactor={20}
        style={{ pointerEvents: 'none' }}
        zIndexRange={[10, 0]}
      >
        <div
          ref={labelDivRef}
          className="whitespace-nowrap px-2 py-0.5 border text-[10px] tracking-[0.06em] uppercase select-none"
          style={{
            opacity: isSelected || isHovered ? 1 : 0,
            visibility: isSelected || isHovered ? 'visible' : 'hidden',
            transition: 'opacity 140ms ease',
            backgroundColor: isSelected
              ? 'rgba(8, 13, 32, 0.94)'
              : 'rgba(8, 13, 32, 0.80)',
            borderColor: isSelected
              ? 'rgba(85, 199, 255, 0.85)'
              : isHovered
                ? 'rgba(234, 243, 255, 0.55)'
                : 'rgba(234, 243, 255, 0.24)',
            color: isSelected ? '#55C7FF' : '#EAF3FF',
          }}
        >
          {feature.label}
        </div>
      </Html>
    </group>
  );
}

export function NebulaFeatureMarkers({ spec, reducedMotion }: NebulaFeatureMarkersProps) {
  // Ensure pointer cursor resets cleanly when switching nebula or leaving mode
  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  return (
    <group>
      {spec.features.map((feature) => (
        <SingleFeatureMarker
          key={feature.id}
          feature={feature}
          accentColor={spec.accentColor}
          reducedMotion={reducedMotion}
        />
      ))}
    </group>
  );
}
