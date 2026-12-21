import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import * as THREE from 'three';
import {
  DEFAULT_EARTH_CAMERA,
  DEFAULT_SOLAR_CAMERA,
  getSolarBodyById,
} from '@/src/data/solarSystemData';
import { getNebulaById } from '@/src/data/nebulaData';
import { getDeepSpaceRegionById, getMilkyWayRegionById } from '@/src/data/galaxyData';
import { latLonToLocalSpherePoint } from '@/src/data/earthGeographyData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { getLiveBodyPosition } from '@/src/utils/bodyPositions';
import { getLiveNebulaScrollProgress, markNebulaCameraMotion } from '@/src/utils/nebulaScrollState';

const _targetVec = new THREE.Vector3();
const _sunDir = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _sideVec = new THREE.Vector3();
const _zoomDir = new THREE.Vector3();
const _guidedPos = new THREE.Vector3();
const _guidedTarget = new THREE.Vector3();
const _guidedOffsetDelta = new THREE.Vector3();
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _tA = new THREE.Vector3();
const _tB = new THREE.Vector3();

interface CameraControllerProps {
  isSoftwareGl?: boolean;
}

export function CameraController({ isSoftwareGl = false }: CameraControllerProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const cameraCommand = useOrbitalStore((s) => s.cameraCommand);
  const clearCameraCommand = useOrbitalStore((s) => s.clearCameraCommand);
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const cinematicMode = useOrbitalStore((s) => s.cinematicMode);
  const setCinematicMode = useOrbitalStore((s) => s.setCinematicMode);
  const mode = useOrbitalStore((s) => s.mode);
  const selectedBodyId = useOrbitalStore((s) => s.selectedBodyId);
  const scaleMode = useOrbitalStore((s) => s.scaleMode);
  const trueScaleDistances = useOrbitalStore((s) => s.trueScaleDistances);
  const parallaxEnabled = useOrbitalStore((s) => s.parallaxEnabled);
  const nebulaExploreMode = useOrbitalStore((s) => s.nebulaExploreMode);
  const nebulaGuidedPaused = useOrbitalStore((s) => s.nebulaGuidedPaused);

  const tweenRef = useRef<gsap.core.Tween[]>([]);
  const pointerRef = useRef({ x: 0, y: 0 });
  const userInteractingRef = useRef(false);
  const lastTrackedTargetRef = useRef(new THREE.Vector3());
  const parallaxBaseTargetRef = useRef(new THREE.Vector3(...DEFAULT_SOLAR_CAMERA.target));
  const minDistanceRef = useRef(4.8);
  const maxDistanceRef = useRef(220);
  const hasInteractedRef = useRef(false);
  const lastGuidedProgressRef = useRef(0);
  const guidedDragActiveRef = useRef(false);
  const guidedManualOverrideRef = useRef(false);
  const [isCoarsePointer, setIsCoarsePointer] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(pointer: coarse)');
    const onChange = (e: MediaQueryListEvent) => setIsCoarsePointer(e.matches);
    setIsCoarsePointer(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const killTweens = () => {
    tweenRef.current.forEach((tw) => tw.kill());
    tweenRef.current = [];
  };

  const animateCamera = (
    pos: [number, number, number] | THREE.Vector3,
    target: [number, number, number] | THREE.Vector3,
    duration = 1.4,
    fovPulse = false,
  ) => {
    const controls = controlsRef.current;
    if (!controls) return;
    killTweens();

    const tx = Array.isArray(pos) ? pos[0] : pos.x;
    const ty = Array.isArray(pos) ? pos[1] : pos.y;
    const tz = Array.isArray(pos) ? pos[2] : pos.z;

    const gx = Array.isArray(target) ? target[0] : target.x;
    const gy = Array.isArray(target) ? target[1] : target.y;
    const gz = Array.isArray(target) ? target[2] : target.z;

    const tweens: gsap.core.Tween[] = [
      gsap.to(camera.position, {
        x: tx,
        y: ty,
        z: tz,
        duration,
        ease: 'power3.inOut',
        onComplete: () => {
          tweenRef.current = [];
        },
      }),
      gsap.to(controls.target, {
        x: gx,
        y: gy,
        z: gz,
        duration,
        ease: 'power3.inOut',
      }),
    ];

    if (fovPulse && !isSoftwareGl && camera instanceof THREE.PerspectiveCamera) {
      tweens.push(
        gsap.to(camera, {
          fov: 47.5,
          duration: duration * 0.4,
          ease: 'power2.out',
          yoyo: true,
          repeat: 1,
          onUpdate: () => camera.updateProjectionMatrix(),
        }),
      );
    }

    tweenRef.current = tweens;
  };

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onStart = () => {
      userInteractingRef.current = true;
      hasInteractedRef.current = true;
      guidedDragActiveRef.current = true;
      if (
        useOrbitalStore.getState().mode === 'nebulas' &&
        useOrbitalStore.getState().nebulaExploreMode === 'guided'
      ) {
        guidedManualOverrideRef.current = true;
      }
      killTweens();
      if (useOrbitalStore.getState().cinematicMode) setCinematicMode(false);
    };
    const onEnd = () => {
      userInteractingRef.current = false;
      guidedDragActiveRef.current = false;
      parallaxBaseTargetRef.current.copy(controls.target);
    };
    const onChange = () => {
      if (
        (userInteractingRef.current || guidedDragActiveRef.current) &&
        useOrbitalStore.getState().mode === 'nebulas'
      ) {
        markNebulaCameraMotion();
      }
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('change', onChange);
    controls.addEventListener('end', onEnd);
    return () => {
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('change', onChange);
      controls.removeEventListener('end', onEnd);
    };
  }, [setCinematicMode]);

  // Dynamic safe min/max distances for each environment (shared by OrbitControls props & imperative commands)
  const computedMinDistance = (() => {
    if (mode === 'earth') return 4.25;
    if (mode === 'milky-way') return 3.4;
    if (mode === 'nebulas') return 11.5;
    if (mode === 'deep-space') return 6.5;
    if (selectedBodyId) {
      const body = getSolarBodyById(selectedBodyId);
      if (body) {
        const rad =
          scaleMode === 'scientific'
            ? Math.max(0.08, body.scientificRadius * (trueScaleDistances ? 0.65 : 0.72))
            : body.cinematicRadius;
        return Math.max(0.55, rad * (body.hasRings ? 2.15 : 1.48));
      }
    }
    return 8.0;
  })();

  const computedMaxDistance =
    mode === 'nebulas'
      ? 46
      : mode === 'milky-way'
        ? 160
        : trueScaleDistances && mode === 'solar-system'
          ? 1800
          : 220;

  useEffect(() => {
    minDistanceRef.current = computedMinDistance;
    maxDistanceRef.current = computedMaxDistance;
    if (controlsRef.current) {
      controlsRef.current.minDistance = computedMinDistance;
      controlsRef.current.maxDistance = computedMaxDistance;
    }
  }, [computedMinDistance, computedMaxDistance]);

  // Update near/far clipping planes cleanly per environment
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.near = mode === 'nebulas' ? 0.25 : 0.1;
      camera.far = trueScaleDistances && mode === 'solar-system' ? 4500 : mode === 'nebulas' ? 600 : 850;
      camera.updateProjectionMatrix();
    }
  }, [camera, mode, trueScaleDistances]);

  // Intro reveal shot
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (introVisible) {
      killTweens();
      camera.position.set(-18, 16, 42);
      controls.target.set(0, 0, 0);
      parallaxBaseTargetRef.current.set(0, 0, 0);
      controls.update();
    } else if (!selectedBodyId && mode === 'solar-system') {
      parallaxBaseTargetRef.current.set(...DEFAULT_SOLAR_CAMERA.target);
      hasInteractedRef.current = false;
      animateCamera(DEFAULT_SOLAR_CAMERA.position, DEFAULT_SOLAR_CAMERA.target, 1.5, true);
    }
    return () => killTweens();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introVisible]);

  // Handle imperative camera commands from UI / 3D selection
  useEffect(() => {
    if (!cameraCommand || !controlsRef.current) return;
    const controls = controlsRef.current;

    if (cameraCommand.type === 'reset') {
      hasInteractedRef.current = false;
      if (mode === 'earth') {
        parallaxBaseTargetRef.current.set(...DEFAULT_EARTH_CAMERA.target);
        animateCamera(DEFAULT_EARTH_CAMERA.position, DEFAULT_EARTH_CAMERA.target, 1.35, false);
      } else if (mode === 'milky-way') {
        const reg = getMilkyWayRegionById('mw-overview');
        animateCamera(reg.cameraPosition, reg.position, 1.4, true);
      } else if (mode === 'solar-system') {
        parallaxBaseTargetRef.current.set(...DEFAULT_SOLAR_CAMERA.target);
        const pos = trueScaleDistances
          ? ([-35, 65, 160] as [number, number, number])
          : scaleMode === 'scientific'
            ? ([-22, 34, 88] as [number, number, number])
            : DEFAULT_SOLAR_CAMERA.position;
        animateCamera(pos, DEFAULT_SOLAR_CAMERA.target, 1.4, true);
      }
    } else if (cameraCommand.type === 'focus-body' && cameraCommand.targetId) {
      const body = getSolarBodyById(cameraCommand.targetId);
      if (body) {
        getLiveBodyPosition(body.id, _targetVec);
        lastTrackedTargetRef.current.copy(_targetVec);

        const rad =
          scaleMode === 'scientific'
            ? Math.max(0.08, body.scientificRadius * (trueScaleDistances ? 0.65 : 0.72))
            : body.cinematicRadius;
        const dist = Math.max(1.2, rad * body.cameraDistanceMultiplier);
        minDistanceRef.current = Math.max(0.55, rad * (body.hasRings ? 2.15 : 1.48));
        controls.minDistance = minDistanceRef.current;

        if (body.id === 'sun') {
          _camGoal.set(dist * 0.5, dist * 0.32, dist * 0.9);
        } else {
          _sunDir.copy(_targetVec).negate().normalize();
          if (_sunDir.lengthSq() < 0.01) _sunDir.set(0, 0, 1);
          _sideVec.set(-_sunDir.z, 0, _sunDir.x).normalize();
          _camGoal
            .copy(_targetVec)
            .addScaledVector(_sunDir, dist * 0.6)
            .addScaledVector(_sideVec, dist * 0.72);
          _camGoal.y += rad * 0.55;
        }
        animateCamera(_camGoal, _targetVec, 1.45, true);
      }
    } else if (cameraCommand.type === 'focus-region') {
      if (mode === 'nebulas') {
        const neb = getNebulaById(cameraCommand.targetId ?? 'orion-m42');
        guidedManualOverrideRef.current = false;
        lastGuidedProgressRef.current = getLiveNebulaScrollProgress();
        animateCamera(neb.cameraPosition, neb.cameraTarget, 1.4, true);
      } else if (mode === 'milky-way') {
        const reg = getMilkyWayRegionById(cameraCommand.targetId ?? 'mw-overview');
        animateCamera(reg.cameraPosition, reg.position, 1.5, true);
      } else if (mode === 'deep-space') {
        const ds = getDeepSpaceRegionById(cameraCommand.targetId ?? 'black-hole');
        animateCamera(ds.cameraPosition, ds.cameraTarget, 1.45, true);
      }
    } else if (
      cameraCommand.type === 'focus-custom' &&
      cameraCommand.position &&
      cameraCommand.target
    ) {
      if (mode === 'nebulas') {
        guidedManualOverrideRef.current = true;
        _tA.set(...cameraCommand.target);
        _pA.set(...cameraCommand.position);
        _zoomDir.subVectors(_pA, _tA);
        const d = _zoomDir.length();
        const safeMin = 11.5;
        if (d < safeMin) {
          if (d < 0.01) _zoomDir.set(0, 0, 1);
          _zoomDir.normalize().multiplyScalar(safeMin).add(_tA);
          animateCamera(_zoomDir, _tA, 1.3, true);
          clearCameraCommand();
          return;
        }
      }
      animateCamera(cameraCommand.position, cameraCommand.target, 1.3, true);
    } else if (
      cameraCommand.type === 'focus-earth-point' &&
      typeof cameraCommand.lat === 'number' &&
      typeof cameraCommand.lon === 'number'
    ) {
      const [lx, ly, lz] = latLonToLocalSpherePoint(cameraCommand.lat, cameraCommand.lon, 1);
      const tilt = THREE.MathUtils.degToRad(23.439);
      const dist = THREE.MathUtils.clamp(camera.position.length(), 6.8, 9.6);
      const wx = lx * Math.cos(tilt) - ly * Math.sin(tilt);
      const wy = lx * Math.sin(tilt) + ly * Math.cos(tilt);
      _camGoal.set(wx * dist, wy * dist, lz * dist);
      animateCamera(_camGoal, [0, 0, 0], 1.2, false);
    } else if (cameraCommand.type === 'zoom-in' || cameraCommand.type === 'zoom-out') {
      killTweens();
      if (mode === 'nebulas' && nebulaExploreMode === 'guided') {
        guidedManualOverrideRef.current = true;
      }
      _zoomDir.subVectors(camera.position, controls.target);
      const currentDist = _zoomDir.length();
      const factor = cameraCommand.type === 'zoom-in' ? 0.74 : 1.32;
      const nextDist = THREE.MathUtils.clamp(
        currentDist * factor,
        minDistanceRef.current,
        maxDistanceRef.current,
      );
      if (currentDist < 0.001) _zoomDir.set(0, 0, 1);
      _zoomDir.normalize().multiplyScalar(nextDist).add(controls.target);

      tweenRef.current = [
        gsap.to(camera.position, {
          x: _zoomDir.x,
          y: _zoomDir.y,
          z: _zoomDir.z,
          duration: 0.55,
          ease: 'power2.out',
          onComplete: () => {
            tweenRef.current = [];
          },
        }),
      ];
    }

    clearCameraCommand();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraCommand, camera, clearCameraCommand]);

  useFrame((state, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const dt = Math.min(delta, 0.05);

    // Follow moving Keplerian body smoothly when selected
    if (mode === 'solar-system' && selectedBodyId && tweenRef.current.length === 0) {
      getLiveBodyPosition(selectedBodyId, _targetVec);
      const dx = _targetVec.x - lastTrackedTargetRef.current.x;
      const dy = _targetVec.y - lastTrackedTargetRef.current.y;
      const dz = _targetVec.z - lastTrackedTargetRef.current.z;
      const jump = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
      if (jump > 0.0001 && jump < 25) {
        camera.position.x += dx;
        camera.position.y += dy;
        camera.position.z += dz;
        controls.target.x += dx;
        controls.target.y += dy;
        controls.target.z += dz;
      }
      lastTrackedTargetRef.current.copy(_targetVec);
    }

    // Guided 6-stage progressive Nebula camera interpolation (scroll forward OR reverse)
    if (
      mode === 'nebulas' &&
      !introVisible &&
      tweenRef.current.length === 0
    ) {
      const s = useOrbitalStore.getState();
      if (s.nebulaExploreMode === 'guided' && !s.nebulaGuidedPaused) {
        const progress = getLiveNebulaScrollProgress();
        const progressDelta = Math.abs(progress - lastGuidedProgressRef.current);

        // If user scrolls or scrubs the progress bar, seamlessly resume guided camera control
        if (progressDelta > 0.0025) {
          guidedManualOverrideRef.current = false;
          lastGuidedProgressRef.current = progress;
        }

        if (!userInteractingRef.current && !guidedDragActiveRef.current && !guidedManualOverrideRef.current) {
          const neb = getNebulaById(s.activeNebulaId);
          const stages = neb.explorationStages;
          if (stages.length >= 2) {
            // Compute piecewise smooth spline across the 6 stage anchor poses
            const scaled = progress * (stages.length - 1);
            const idx = Math.min(stages.length - 2, Math.max(0, Math.floor(scaled)));
            const rawT = scaled - idx;
            const t = rawT * rawT * (3 - 2 * rawT);

            const stA = stages[idx];
            const stB = stages[idx + 1];
            _pA.set(...stA.cameraPosition);
            _pB.set(...stB.cameraPosition);
            _tA.set(...stA.cameraTarget);
            _tB.set(...stB.cameraTarget);

            _guidedPos.lerpVectors(_pA, _pB, t);
            _guidedTarget.lerpVectors(_tA, _tB, t);

            // Subtle breathing arc depth so transitions feel organic and cinematic
            _guidedOffsetDelta.subVectors(_guidedPos, camera.position);
            if (_guidedOffsetDelta.lengthSq() > 0.0001) {
              const dampLambda = isSoftwareGl ? 10 : 5.2;
              camera.position.x = THREE.MathUtils.damp(camera.position.x, _guidedPos.x, dampLambda, dt);
              camera.position.y = THREE.MathUtils.damp(camera.position.y, _guidedPos.y, dampLambda, dt);
              camera.position.z = THREE.MathUtils.damp(camera.position.z, _guidedPos.z, dampLambda, dt);
            }
            controls.target.x = THREE.MathUtils.damp(controls.target.x, _guidedTarget.x, 6.0, dt);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, _guidedTarget.y, 6.0, dt);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, _guidedTarget.z, 6.0, dt);
          }
        }
      }
    }

    if (cinematicMode && !userInteractingRef.current && tweenRef.current.length === 0) {
      const offset = _camGoal.subVectors(camera.position, controls.target);
      const angle = dt * 0.1;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const nx = offset.x * cos - offset.z * sin;
      const nz = offset.x * sin + offset.z * cos;
      offset.x = nx;
      offset.z = nz;
      offset.y += Math.sin(state.clock.elapsedTime * 0.3) * dt * 0.18;
      camera.position.copy(controls.target).add(offset);
    } else if (
      parallaxEnabled &&
      !isSoftwareGl &&
      !introVisible &&
      !userInteractingRef.current &&
      !hasInteractedRef.current &&
      tweenRef.current.length === 0 &&
      !selectedBodyId &&
      mode === 'solar-system'
    ) {
      const desiredX = parallaxBaseTargetRef.current.x + pointerRef.current.x * 0.7;
      const desiredY = parallaxBaseTargetRef.current.y - pointerRef.current.y * 0.45;
      controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredX, 2.2, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredY, 2.2, dt);
    }

    controls.update();
  });

  const isNebulaGuidedActive =
    mode === 'nebulas' &&
    nebulaExploreMode === 'guided' &&
    !nebulaGuidedPaused;

  const enableZoom = !isNebulaGuidedActive;
  const disableTouchOrbitForScroll = isCoarsePointer && isNebulaGuidedActive;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isSoftwareGl}
      dampingFactor={0.055}
      enableRotate={!disableTouchOrbitForScroll}
      enableZoom={enableZoom}
      enablePan={!disableTouchOrbitForScroll}
      panSpeed={0.65}
      rotateSpeed={0.55}
      zoomSpeed={0.85}
      minDistance={computedMinDistance}
      maxDistance={computedMaxDistance}
      minPolarAngle={0.06}
      maxPolarAngle={Math.PI - 0.06}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
    />
  );
}
