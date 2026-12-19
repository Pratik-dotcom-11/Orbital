import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import * as THREE from 'three';
import {
  DEFAULT_UNIVERSE_CAMERA,
  getBodyById,
  getDeepSpaceRegionById,
} from '@/src/data/celestialData';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { getLiveBodyPosition } from '@/src/utils/bodyPositions';
import { SUN_POSITION } from '@/src/objects/DistantSun';

const _targetVec = new THREE.Vector3();
const _sunDir = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _sideVec = new THREE.Vector3();
const _zoomDir = new THREE.Vector3();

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
  const parallaxEnabled = useOrbitalStore((s) => s.parallaxEnabled);

  const tweenRef = useRef<gsap.core.Tween[]>([]);
  const pointerRef = useRef({ x: 0, y: 0 });
  const userInteractingRef = useRef(false);
  const lastTrackedTargetRef = useRef(new THREE.Vector3());
  // Anchored base target so cursor parallax never accumulates infinite drift
  const parallaxBaseTargetRef = useRef(new THREE.Vector3(...DEFAULT_UNIVERSE_CAMERA.target));
  const minDistanceRef = useRef(4.8);
  const hasInteractedOverviewRef = useRef(false);

  const killTweens = () => {
    tweenRef.current.forEach((tw) => tw.kill());
    tweenRef.current = [];
  };

  const animateCamera = (
    pos: [number, number, number] | THREE.Vector3,
    target: [number, number, number] | THREE.Vector3,
    duration = 1.6,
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
        onUpdate: () => controls.update(),
      }),
    ];

    if (fovPulse && !isSoftwareGl && camera instanceof THREE.PerspectiveCamera) {
      const baseFov = 44;
      tweens.push(
        gsap.to(camera, {
          fov: baseFov + 3.8,
          duration: duration * 0.42,
          ease: 'power2.out',
          yoyo: true,
          repeat: 1,
          onUpdate: () => camera.updateProjectionMatrix(),
        }),
      );
    }

    tweenRef.current = tweens;
  };

  // Track pointer position for subtle overview parallax without React re-renders
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  // Cancel scripted camera animations and cinematic drift immediately on manual drag/zoom
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onStart = () => {
      userInteractingRef.current = true;
      hasInteractedOverviewRef.current = true;
      killTweens();
      if (useOrbitalStore.getState().cinematicMode) {
        setCinematicMode(false);
      }
    };
    const onEnd = () => {
      userInteractingRef.current = false;
      parallaxBaseTargetRef.current.copy(controls.target);
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);
    return () => {
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
    };
  }, [setCinematicMode]);

  // Dynamic collision-safe minDistance so camera never clips inside a planet or ring system
  useEffect(() => {
    if (mode === 'deep-space') {
      minDistanceRef.current = 8.0;
    } else if (selectedBodyId) {
      const body = getBodyById(selectedBodyId);
      if (body) {
        const outerFactor = body.hasRings ? 2.15 : 1.48;
        minDistanceRef.current = body.radius * outerFactor;
      }
    } else {
      minDistanceRef.current = 5.2;
    }
    if (controlsRef.current) {
      controlsRef.current.minDistance = minDistanceRef.current;
    }
  }, [selectedBodyId, mode]);

  // Cinematic reveal shot during and exiting intro sequence
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (introVisible) {
      killTweens();
      camera.position.set(-14.5, 9.2, 26.0);
      controls.target.set(0, 0, 0);
      parallaxBaseTargetRef.current.set(0, 0, 0);
      hasInteractedOverviewRef.current = false;
      controls.update();
    } else if (!selectedBodyId && mode === 'universe') {
      parallaxBaseTargetRef.current.set(...DEFAULT_UNIVERSE_CAMERA.target);
      hasInteractedOverviewRef.current = false;
      animateCamera(DEFAULT_UNIVERSE_CAMERA.position, DEFAULT_UNIVERSE_CAMERA.target, 1.85, true);
    }
    return () => {
      killTweens();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introVisible]);

  // Handle imperative camera commands triggered by UI or 3D selection
  useEffect(() => {
    if (!cameraCommand || !controlsRef.current) return;
    const controls = controlsRef.current;

    if (cameraCommand.type === 'reset') {
      parallaxBaseTargetRef.current.set(...DEFAULT_UNIVERSE_CAMERA.target);
      hasInteractedOverviewRef.current = false;
      minDistanceRef.current = 5.2;
      controls.minDistance = 5.2;
      animateCamera(DEFAULT_UNIVERSE_CAMERA.position, DEFAULT_UNIVERSE_CAMERA.target, 1.5, true);
    } else if (cameraCommand.type === 'focus-body' && cameraCommand.targetId) {
      const body = getBodyById(cameraCommand.targetId);
      if (body) {
        getLiveBodyPosition(body.id, _targetVec);
        lastTrackedTargetRef.current.copy(_targetVec);

        const outerFactor = body.hasRings ? 2.15 : 1.48;
        minDistanceRef.current = body.radius * outerFactor;
        controls.minDistance = minDistanceRef.current;

        // Compute sunlit 3/4 terminator vantage showing atmosphere limb glow
        _sunDir
          .set(SUN_POSITION[0], SUN_POSITION[1], SUN_POSITION[2])
          .sub(_targetVec)
          .normalize();
        _sideVec.set(-_sunDir.z, 0, _sunDir.x).normalize();

        const dist = body.radius * body.cameraDistanceMultiplier;
        _camGoal
          .copy(_targetVec)
          .addScaledVector(_sunDir, dist * 0.62)
          .addScaledVector(_sideVec, dist * 0.72);
        _camGoal.y += body.radius * 0.56;

        animateCamera(_camGoal, _targetVec, 1.65, true);
      }
    } else if (cameraCommand.type === 'focus-region' && cameraCommand.targetId) {
      const region = getDeepSpaceRegionById(cameraCommand.targetId);
      parallaxBaseTargetRef.current.set(...region.cameraTarget);
      minDistanceRef.current = 8.0;
      controls.minDistance = 8.0;
      animateCamera(region.cameraPosition, region.cameraTarget, 1.75, true);
    } else if (cameraCommand.type === 'zoom-in' || cameraCommand.type === 'zoom-out') {
      killTweens();
      _zoomDir.subVectors(camera.position, controls.target);
      const currentDist = _zoomDir.length();
      const factor = cameraCommand.type === 'zoom-in' ? 0.76 : 1.28;
      const nextDist = THREE.MathUtils.clamp(currentDist * factor, minDistanceRef.current, 120);
      _zoomDir.normalize().multiplyScalar(nextDist).add(controls.target);

      tweenRef.current = [
        gsap.to(camera.position, {
          x: _zoomDir.x,
          y: _zoomDir.y,
          z: _zoomDir.z,
          duration: 0.6,
          ease: 'power2.out',
          onUpdate: () => controls.update(),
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

    // Track orbiting selected planet/moon seamlessly without fighting user orbit
    if (selectedBodyId && mode === 'universe' && tweenRef.current.length === 0) {
      getLiveBodyPosition(selectedBodyId, _targetVec);
      const dx = _targetVec.x - lastTrackedTargetRef.current.x;
      const dy = _targetVec.y - lastTrackedTargetRef.current.y;
      const dz = _targetVec.z - lastTrackedTargetRef.current.z;
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 0.0001 && Math.abs(dx) < 5) {
        camera.position.x += dx;
        camera.position.y += dy;
        camera.position.z += dz;
        controls.target.x += dx;
        controls.target.y += dy;
        controls.target.z += dz;
      }
      lastTrackedTargetRef.current.copy(_targetVec);
    }

    // Cinematic slow orbital drift
    if (cinematicMode && !userInteractingRef.current && tweenRef.current.length === 0) {
      const offset = _camGoal.subVectors(camera.position, controls.target);
      const angle = dt * 0.095;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const nx = offset.x * cos - offset.z * sin;
      const nz = offset.x * sin + offset.z * cos;
      offset.x = nx;
      offset.z = nz;
      offset.y += Math.sin(state.clock.elapsedTime * 0.35) * dt * 0.22;
      camera.position.copy(controls.target).add(offset);
    } else if (
      parallaxEnabled &&
      !isSoftwareGl &&
      !introVisible &&
      !userInteractingRef.current &&
      !hasInteractedOverviewRef.current &&
      tweenRef.current.length === 0 &&
      !selectedBodyId &&
      mode === 'universe'
    ) {
      // Bounded cursor parallax anchored to fixed overview target (zero drift!)
      const desiredX = parallaxBaseTargetRef.current.x + pointerRef.current.x * 0.65;
      const desiredY = parallaxBaseTargetRef.current.y - pointerRef.current.y * 0.42;
      controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredX, 2.2, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredY, 2.2, dt);
    }

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isSoftwareGl}
      dampingFactor={0.055}
      enableRotate
      enableZoom
      enablePan
      panSpeed={0.62}
      rotateSpeed={0.55}
      zoomSpeed={0.82}
      minDistance={5.2}
      maxDistance={124}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI - 0.08}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
    />
  );
}
