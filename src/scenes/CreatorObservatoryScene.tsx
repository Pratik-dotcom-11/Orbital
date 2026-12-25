import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as THREE from 'three';
import { CREATOR_PROJECTS, CREATOR_TECH_NODES } from '@/src/data/creatorData';
import { DeepSpaceSky } from '@/src/objects/DeepSpaceSky';
import { Starfield } from '@/src/objects/Starfield';
import { getNebulaCloudTexture, getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import {
  emitCreatorProjectSelect,
  getCreatorHoveredProjectId,
  getCreatorHoveredTechId,
  getCreatorIntroStart,
  getCreatorPointer,
  getCreatorScrollProgress,
  getCreatorSelectedTechId,
  isCreatorCoreHovered,
  setCreatorCoreHovered,
  setCreatorHoveredProjectId,
  setCreatorHoveredTechId,
  setCreatorSelectedTechId,
} from '@/src/utils/creatorScrollState';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import { isMobileViewport, type getQualitySettings } from '@/src/utils/webgl';

interface CreatorObservatorySceneProps {
  qualityProfile: ReturnType<typeof getQualitySettings>;
}

// Pre-allocated math helpers — zero GC inside useFrame
const _camGoalPos = new THREE.Vector3();
const _camGoalLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 0.1, 0);
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _tA = new THREE.Vector3();
const _tB = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

// Camera keyframes synced to the 5 Creator narrative chapters [0..1]
const CAMERA_KEYFRAMES: Array<{
  p: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
}> = [
  // Stage 1: Observatory & Holographic Core reveal (wide dramatic framing)
  { p: 0.0, pos: [0.0, 1.4, 15.8], look: [0.0, 0.15, 0.0], fov: 44 },
  { p: 0.13, pos: [2.2, 0.9, 12.2], look: [0.0, 0.25, 0.0], fov: 43 },
  // Stage 2: Profile (core gracefully frames the left side on desktop)
  { p: 0.25, pos: [-4.4, 1.1, 11.4], look: [2.1, 0.1, -0.4], fov: 42 },
  // Stage 3: Technology Constellation (pull out & elevated to showcase all 9 nodes)
  { p: 0.50, pos: [0.0, 1.2, 13.8], look: [0.0, 0.25, -3.2], fov: 46 },
  // Stage 4: Project Universe (wide cosmic gallery around floating project beacons)
  { p: 0.76, pos: [0.0, 2.2, 16.2], look: [0.0, 0.0, -2.5], fov: 48 },
  // Stage 5: Connect With The Creator (serene wide pull-back framing the dome)
  { p: 1.0, pos: [0.0, 3.6, 21.5], look: [0.0, 0.4, 0.0], fov: 46 },
];

// Mobile-tuned camera keyframes so the 3D core & constellation sit clearly in portrait frames
const MOBILE_CAMERA_KEYFRAMES: Array<{
  p: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
}> = [
  { p: 0.0, pos: [0.0, 1.8, 19.5], look: [0.0, -0.2, 0.0], fov: 50 },
  { p: 0.13, pos: [1.5, 1.4, 16.8], look: [0.0, -0.1, 0.0], fov: 49 },
  { p: 0.25, pos: [0.0, 2.2, 18.2], look: [0.0, -1.6, 0.0], fov: 49 },
  { p: 0.50, pos: [0.0, 2.0, 19.8], look: [0.0, 0.0, -3.0], fov: 54 },
  { p: 0.76, pos: [0.0, 3.2, 22.8], look: [0.0, -0.2, -2.5], fov: 55 },
  { p: 1.0, pos: [0.0, 4.6, 26.5], look: [0.0, 0.2, 0.0], fov: 52 },
];

// ================= Custom GLSL Shaders =================

const CORE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  uniform float uTime;
  uniform float uPulse;

  void main() {
    vLocalPos = position;
    vec3 disp = position;
    float wave = sin(position.x * 3.8 + uTime * 1.9) * cos(position.y * 3.8 - uTime * 1.4) * sin(position.z * 3.2 + uTime * 1.1);
    disp += normal * (wave * 0.045 + uPulse * 0.065 * sin(uTime * 6.0));
    vec4 mvPos = modelViewMatrix * vec4(disp, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CORE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  uniform float uTime;
  uniform float uPulse;
  uniform float uReveal;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(0.0, dot(viewDir, vNormal)), 2.4);

    float band = 0.5 + 0.5 * sin(vLocalPos.y * 5.2 - uTime * 2.1 + sin(vLocalPos.x * 3.1 + uTime));
    float swirl = 0.5 + 0.5 * cos(vLocalPos.z * 4.4 + vLocalPos.x * 2.8 + uTime * 1.4);

    vec3 deepCol = vec3(0.04, 0.14, 0.36);
    vec3 cyanCol = vec3(0.22, 0.81, 1.0);
    vec3 violetCol = vec3(0.50, 0.34, 1.0);
    vec3 magentaCol = vec3(0.93, 0.28, 0.60);

    vec3 energy = mix(violetCol, cyanCol, band);
    energy = mix(energy, magentaCol, pow(swirl, 3.0) * 0.35);

    vec3 col = mix(deepCol, energy, 0.42 + fresnel * 0.58);
    col += cyanCol * fresnel * (0.65 + uPulse * 0.95);
    col += vec3(0.85, 0.96, 1.0) * pow(fresnel, 4.5) * (0.45 + uPulse * 0.55);

    // Subtle holographic scanline rhythm
    float scan = 0.94 + 0.06 * sin(vLocalPos.y * 28.0 - uTime * 4.5);
    col *= scan * uReveal;

    float alpha = clamp(0.62 + fresnel * 0.38, 0.0, 1.0) * uReveal;
    gl_FragColor = vec4(col, alpha);
  }
`;

const LENS_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const LENS_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uPulse;
  uniform float uReveal;

  void main() {
    vec2 centered = vUv * 2.0 - 1.0;
    float r = length(centered);

    // Subtle gravitational lensing ring distortion ripples
    float ringDist = abs(r - 0.58 - sin(atan(centered.y, centered.x) * 3.0 + uTime * 0.6) * 0.012);
    float ring = exp(-ringDist * ringDist * 190.0);

    float ripple = exp(-pow(r - fract(uTime * 0.16) * 0.95, 2.0) * 140.0) * (0.28 + uPulse * 0.55);
    float innerHalo = exp(-pow(r - 0.40, 2.0) * 42.0) * 0.25;

    vec3 cyan = vec3(0.22, 0.81, 1.0);
    vec3 violet = vec3(0.50, 0.34, 1.0);
    vec3 magenta = vec3(0.93, 0.28, 0.60);

    float angleMix = 0.5 + 0.5 * sin(atan(centered.y, centered.x) * 2.0 - uTime * 0.35);
    vec3 col = mix(cyan, violet, angleMix);
    col = mix(col, magenta, ripple * 0.38);

    float alpha = (ring * (0.42 + uPulse * 0.45) + ripple * 0.42 + innerHalo) * smoothstep(1.0, 0.82, r) * uReveal;
    gl_FragColor = vec4(col, alpha);
  }
`;

const BEAM_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BEAM_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  uniform float uTime;
  uniform float uIntensity;

  void main() {
    float edgeFade = pow(abs(dot(normalize(vViewPos), vNormal)), 1.6);
    float verticalFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
    float flicker = 0.82 + 0.18 * sin(vUv.y * 18.0 - uTime * 2.4);

    vec3 col = mix(vec3(0.22, 0.81, 1.0), vec3(0.50, 0.34, 1.0), vUv.y);
    float alpha = edgeFade * verticalFade * flicker * uIntensity * 0.28;
    gl_FragColor = vec4(col, alpha);
  }
`;

// Precompute unique undirected edges for the 3D technology constellation
interface TechEdge {
  aIdx: number;
  bIdx: number;
  aId: string;
  bId: string;
  curve: THREE.QuadraticBezierCurve3;
  geometry: THREE.BufferGeometry;
  material: THREE.LineBasicMaterial;
  line: THREE.Line;
}

export function CreatorObservatoryScene({ qualityProfile }: CreatorObservatorySceneProps) {
  const { camera, scene, gl } = useThree();
  const isMobile = useMemo(() => isMobileViewport(), []);
  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  // Refs for smooth 60fps imperative updates
  const observatoryGroupRef = useRef<THREE.Group>(null);
  const outerRingARef = useRef<THREE.Mesh>(null);
  const outerRingBRef = useRef<THREE.Mesh>(null);
  const outerRingCRef = useRef<THREE.Mesh>(null);
  const coreGroupRef = useRef<THREE.Group>(null);
  const innerCageRef = useRef<THREE.Mesh>(null);
  const coreRing1Ref = useRef<THREE.Group>(null);
  const coreRing2Ref = useRef<THREE.Group>(null);
  const coreRing3Ref = useRef<THREE.Group>(null);
  const coreParticlesRef = useRef<THREE.Points>(null);
  const tickInstancedRef = useRef<THREE.InstancedMesh>(null);
  const artifactGroupRef = useRef<THREE.Group>(null);
  const constellationGroupRef = useRef<THREE.Group>(null);
  const projectGroupRef = useRef<THREE.Group>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const lensBillboardRef = useRef<THREE.Mesh>(null);

  const techNodeRefs = useRef<Array<THREE.Group | null>>([]);
  const techHaloRefs = useRef<Array<THREE.Sprite | null>>([]);
  const projectBeaconRefs = useRef<Array<THREE.Group | null>>([]);
  const coreHitRef = useRef<THREE.Mesh>(null);
  const techHitRefs = useRef<Array<THREE.Mesh | null>>([]);
  const projectHitRefs = useRef<Array<THREE.Mesh | null>>([]);

  // Smooth damped animation states
  const pulseLevelRef = useRef(0);
  const clickWaveRef = useRef(0);
  const revealRef = useRef(reducedMotion ? 1 : 0);
  const beamIntensityRef = useRef(0);
  const scrollSmoothRef = useRef(0);
  const techTravelPointsRef = useRef<THREE.Points>(null);

  // Attach procedural studio RoomEnvironment map for crisp brushed titanium PBR reflections
  useEffect(() => {
    const prevEnv = scene.environment;
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomScene = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomScene, 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();
    roomScene.dispose?.();
    return () => {
      scene.environment = prevEnv;
      envTarget.dispose();
    };
  }, [gl, scene]);

  // Procedural soft textures reused from ORBITAL's texture engine
  const softGlowTex = useMemo(() => getSoftGlowTexture(), []);
  const nebulaCloudA = useMemo(() => getNebulaCloudTexture('#102B55', '#39CFFF', 2.4), []);
  const nebulaCloudB = useMemo(() => getNebulaCloudTexture('#3B1D8C', '#8057FF', 5.1), []);
  const nebulaCloudC = useMemo(() => getNebulaCloudTexture('#5D185B', '#EC4899', 8.3), []);

  // Custom shaders
  const coreShaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: CORE_VERTEX_SHADER,
        fragmentShader: CORE_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uPulse: { value: 0 },
          uReveal: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  const lensShaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: LENS_VERTEX_SHADER,
        fragmentShader: LENS_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uPulse: { value: 0 },
          uReveal: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );

  const beamShaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BEAM_VERTEX_SHADER,
        fragmentShader: BEAM_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );

  // Orbiting particles around the holographic Creator Core
  const coreParticleData = useMemo(() => {
    const count = isMobile ? 120 : qualityProfile.starCount < 3500 ? 110 : 200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#39CFFF'),
      new THREE.Color('#8057FF'),
      new THREE.Color('#C4B5FD'),
      new THREE.Color('#EC4899'),
    ];
    for (let i = 0; i < count; i++) {
      const radius = 2.0 + Math.random() * 2.15;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI * 0.58;
      positions[i * 3] = Math.cos(theta) * Math.cos(phi) * radius;
      positions[i * 3 + 1] = Math.sin(phi) * radius * 0.85;
      positions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * radius;
      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return { geo, count };
  }, [isMobile, qualityProfile.starCount]);

  // Unique curved orbital connections between technologies
  const techEdges = useMemo<TechEdge[]>(() => {
    const edges: TechEdge[] = [];
    const seen = new Set<string>();
    CREATOR_TECH_NODES.forEach((node, aIdx) => {
      node.connections.forEach((targetId) => {
        const bIdx = CREATOR_TECH_NODES.findIndex((n) => n.id === targetId);
        if (bIdx < 0) return;
        const key = aIdx < bIdx ? `${aIdx}-${bIdx}` : `${bIdx}-${aIdx}`;
        if (seen.has(key)) return;
        seen.add(key);

        const a = new THREE.Vector3(...node.position);
        const b = new THREE.Vector3(...CREATOR_TECH_NODES[bIdx].position);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        // Pull midpoint gently outward/forward for graceful orbital arc curvature
        mid.normalize().multiplyScalar(mid.length() * 1.12);
        mid.z -= 0.45;
        const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
        const pts = curve.getPoints(28);
        const geometry = new THREE.BufferGeometry().setFromPoints(pts);
        const material = new THREE.LineBasicMaterial({
          color: '#7DD3FC',
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const line = new THREE.Line(geometry, material);
        edges.push({ aIdx, bIdx, aId: node.id, bId: targetId, curve, geometry, material, line });
      });
    });
    return edges;
  }, []);

  // Traveling energy pulse particles gliding along technology constellation edges
  const travelParticles = useMemo(() => {
    const perEdge = 2;
    const count = techEdges.length * perEdge;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);
    const edgeIndices = new Uint16Array(count);

    for (let e = 0; e < techEdges.length; e++) {
      const nodeColor = new THREE.Color(CREATOR_TECH_NODES[techEdges[e].aIdx].accentColor);
      for (let p = 0; p < perEdge; p++) {
        const idx = e * perEdge + p;
        phases[idx] = (p / perEdge + Math.random() * 0.25) % 1;
        speeds[idx] = 0.14 + Math.random() * 0.10;
        edgeIndices[idx] = e;
        colors[idx * 3] = nodeColor.r;
        colors[idx * 3 + 1] = nodeColor.g;
        colors[idx * 3 + 2] = nodeColor.b;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return { geo, positions, colors, phases, speeds, edgeIndices, count };
  }, [techEdges]);

  // Populate InstancedMesh degree ticks along the observatory astrolabe ring
  useEffect(() => {
    const mesh = tickInstancedRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const count = 48;
    const r = 9.4;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const major = i % 4 === 0;
      dummy.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0);
      dummy.rotation.set(0, 0, angle);
      dummy.scale.set(major ? 0.42 : 0.18, major ? 0.05 : 0.03, major ? 0.08 : 0.04);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      _tmpColor.set(major ? '#39CFFF' : '#8057FF');
      mesh.setColorAt(i, _tmpColor);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  // Initialize camera smoothly when entering Creator mode
  useEffect(() => {
    const kfs = isMobile ? MOBILE_CAMERA_KEYFRAMES : CAMERA_KEYFRAMES;
    camera.position.set(...kfs[0].pos);
    _currentLook.set(...kfs[0].look);
    camera.lookAt(_currentLook);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = kfs[0].fov;
      camera.near = 0.15;
      camera.far = 420;
      camera.updateProjectionMatrix();
    }
    revealRef.current = reducedMotion ? 1 : 0;
    beamIntensityRef.current = 0;
    scrollSmoothRef.current = getCreatorScrollProgress();
  }, [camera, isMobile, reducedMotion]);

  // Dispose custom GPU resources on unmount
  useEffect(() => {
    return () => {
      coreShaderMat.dispose();
      lensShaderMat.dispose();
      beamShaderMat.dispose();
      coreParticleData.geo.dispose();
      travelParticles.geo.dispose();
      techEdges.forEach((edge) => {
        edge.geometry.dispose();
        edge.material.dispose();
      });
    };
  }, [coreShaderMat, lensShaderMat, beamShaderMat, coreParticleData, travelParticles, techEdges]);

  // Window-level throttled raycasting so hovering & clicking/tapping 3D objects works
  // seamlessly through the native smooth scroll layer (#orbital-creator-scroll)
  useEffect(() => {
    const isDomInteractive = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(target.closest('button, a, input, select, textarea, [role="dialog"], header'));
    };

    const pickObject = (clientX: number, clientY: number): THREE.Object3D | null => {
      _ndc.x = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      _ndc.y = -(clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);

      const candidates: THREE.Object3D[] = [];
      const constVisible = Boolean(constellationGroupRef.current?.visible);
      const projVisible = Boolean(projectGroupRef.current?.visible);

      if (constVisible) {
        techHitRefs.current.forEach((m) => {
          if (m) candidates.push(m);
        });
      }
      if (projVisible) {
        projectHitRefs.current.forEach((m) => {
          if (m) candidates.push(m);
        });
      }
      if (coreHitRef.current && scrollSmoothRef.current < 0.42) {
        candidates.push(coreHitRef.current);
      }

      if (candidates.length === 0) return null;
      const hits = _raycaster.intersectObjects(candidates, false);
      return hits.length > 0 ? hits[0].object : null;
    };

    let lastPickMs = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (useOrbitalStore.getState().mode !== 'creator') return;
      if (useOrbitalStore.getState().activePanel !== 'none') return;
      const now = performance.now();
      if (now - lastPickMs < 40) return;
      lastPickMs = now;

      if (isDomInteractive(e.target)) {
        setCreatorCoreHovered(false);
        return;
      }

      const hit = pickObject(e.clientX, e.clientY);
      const kind = hit?.userData?.kind as string | undefined;
      const id = hit?.userData?.id as string | undefined;

      if (kind === 'core') {
        setCreatorCoreHovered(true);
        setCreatorHoveredTechId(null);
        setCreatorHoveredProjectId(null);
        document.body.style.cursor = 'pointer';
      } else if (kind === 'tech' && id) {
        setCreatorCoreHovered(false);
        setCreatorHoveredTechId(id);
        setCreatorHoveredProjectId(null);
        document.body.style.cursor = 'pointer';
      } else if (kind === 'project' && id) {
        setCreatorCoreHovered(false);
        setCreatorHoveredTechId(null);
        setCreatorHoveredProjectId(id);
        document.body.style.cursor = 'pointer';
      } else {
        setCreatorCoreHovered(false);
        setCreatorHoveredTechId(null);
        setCreatorHoveredProjectId(null);
        document.body.style.cursor = 'auto';
      }
    };

    const onClick = (e: MouseEvent) => {
      if (useOrbitalStore.getState().mode !== 'creator') return;
      if (useOrbitalStore.getState().activePanel !== 'none') return;
      if (isDomInteractive(e.target)) return;

      const hit = pickObject(e.clientX, e.clientY);
      const kind = hit?.userData?.kind as string | undefined;
      const id = hit?.userData?.id as string | undefined;

      if (kind === 'core') {
        clickWaveRef.current = 1.0;
        setCreatorCoreHovered(true);
        playSubtleTone(620, 0.14);
      } else if (kind === 'tech' && id) {
        const idx = CREATOR_TECH_NODES.findIndex((t) => t.id === id);
        setCreatorSelectedTechId(id);
        playSubtleTone(520 + Math.max(0, idx) * 32, 0.09);
      } else if (kind === 'project' && id) {
        const idx = CREATOR_PROJECTS.findIndex((p) => p.id === id);
        playSubtleTone(540 + Math.max(0, idx) * 38, 0.1);
        emitCreatorProjectSelect(id);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('click', onClick);
      document.body.style.cursor = 'auto';
    };
  }, [camera]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const targetScroll = getCreatorScrollProgress();
    scrollSmoothRef.current = THREE.MathUtils.damp(scrollSmoothRef.current, targetScroll, 5.2, dt);
    const p = scrollSmoothRef.current;

    // Choreographed intro reveal sequence tied to entry timestamp
    const elapsedIntro = (performance.now() - getCreatorIntroStart()) / 1000;
    if (reducedMotion) {
      revealRef.current = 1;
      beamIntensityRef.current = 0.35;
    } else {
      const targetReveal = elapsedIntro > 0.15 ? 1 : 0;
      revealRef.current = THREE.MathUtils.damp(revealRef.current, targetReveal, 1.9, dt);
      // Beam flares softly from 0.45s → 2.4s then settles into a calm ambient column
      const beamGoal =
        elapsedIntro < 0.35
          ? 0.0
          : elapsedIntro < 1.9
            ? 1.0
            : 0.28 * (1.0 - THREE.MathUtils.smoothstep(p, 0.38, 0.72));
      beamIntensityRef.current = THREE.MathUtils.damp(beamIntensityRef.current, beamGoal, 3.2, dt);
    }

    // Hover & click pulse kinematics on the holographic core
    const hovered = isCreatorCoreHovered();
    pulseLevelRef.current = THREE.MathUtils.damp(
      pulseLevelRef.current,
      hovered ? 1.0 : 0.0,
      5.5,
      dt,
    );
    clickWaveRef.current = Math.max(0, clickWaveRef.current - dt * 1.15);

    const pulseTotal = Math.min(1.6, pulseLevelRef.current + clickWaveRef.current);

    // Update shader uniforms
    coreShaderMat.uniforms.uTime.value = t;
    coreShaderMat.uniforms.uPulse.value = pulseTotal;
    coreShaderMat.uniforms.uReveal.value = revealRef.current;

    lensShaderMat.uniforms.uTime.value = t;
    lensShaderMat.uniforms.uPulse.value = pulseTotal;
    lensShaderMat.uniforms.uReveal.value = revealRef.current;

    beamShaderMat.uniforms.uTime.value = t;
    beamShaderMat.uniforms.uIntensity.value = beamIntensityRef.current * revealRef.current;

    // Keep lensing halo facing camera cleanly
    if (lensBillboardRef.current) {
      lensBillboardRef.current.quaternion.copy(camera.quaternion);
      const lensScale = 1.0 + pulseLevelRef.current * 0.06;
      lensBillboardRef.current.scale.setScalar(lensScale);
    }

    // Expanding shockwave ring on core click/tap
    if (pulseRingRef.current) {
      const wave = 1.0 - clickWaveRef.current;
      const mat = pulseRingRef.current.material as THREE.MeshBasicMaterial;
      if (clickWaveRef.current > 0.01) {
        pulseRingRef.current.visible = true;
        pulseRingRef.current.quaternion.copy(camera.quaternion);
        pulseRingRef.current.scale.setScalar(1.6 + wave * 3.8);
        mat.opacity = clickWaveRef.current * 0.65;
      } else {
        pulseRingRef.current.visible = false;
      }
    }

    // Rotate massive celestial observatory megastructure
    const motionScale = reducedMotion ? 0.15 : 1.0;
    if (outerRingARef.current) outerRingARef.current.rotation.z += dt * 0.028 * motionScale;
    if (outerRingBRef.current) {
      outerRingBRef.current.rotation.y += dt * 0.022 * motionScale;
      outerRingBRef.current.rotation.x = Math.PI * 0.42 + Math.sin(t * 0.12) * 0.06;
    }
    if (outerRingCRef.current) outerRingCRef.current.rotation.y -= dt * 0.018 * motionScale;

    // Core orbital rings react dynamically to hover/touch
    const ringSpeedBoost = 1.0 + pulseLevelRef.current * 1.45 + clickWaveRef.current * 1.8;
    if (coreGroupRef.current) {
      coreGroupRef.current.position.y = Math.sin(t * 0.55) * 0.14 * motionScale;
    }
    if (innerCageRef.current) {
      innerCageRef.current.rotation.y -= dt * 0.24 * ringSpeedBoost * motionScale;
      innerCageRef.current.rotation.x += dt * 0.14 * ringSpeedBoost * motionScale;
    }
    if (coreRing1Ref.current) {
      coreRing1Ref.current.rotation.z += dt * 0.34 * ringSpeedBoost * motionScale;
    }
    if (coreRing2Ref.current) {
      coreRing2Ref.current.rotation.y -= dt * 0.28 * ringSpeedBoost * motionScale;
      coreRing2Ref.current.rotation.z += dt * 0.12 * ringSpeedBoost * motionScale;
    }
    if (coreRing3Ref.current) {
      coreRing3Ref.current.rotation.x += dt * 0.22 * ringSpeedBoost * motionScale;
      coreRing3Ref.current.rotation.y += dt * 0.19 * ringSpeedBoost * motionScale;
    }

    // Orbiting particles around core brighten & accelerate gently on hover
    if (coreParticlesRef.current) {
      coreParticlesRef.current.rotation.y += dt * 0.14 * ringSpeedBoost * motionScale;
      const pMat = coreParticlesRef.current.material as THREE.PointsMaterial;
      pMat.opacity = THREE.MathUtils.damp(
        pMat.opacity,
        (hovered ? 0.96 : 0.68) * revealRef.current,
        5.0,
        dt,
      );
      pMat.size = THREE.MathUtils.damp(pMat.size, hovered ? 0.14 : 0.095, 5.0, dt);
    }

    // Subtle rotation of distant floating artifacts
    if (artifactGroupRef.current) {
      artifactGroupRef.current.rotation.y += dt * 0.016 * motionScale;
    }

    // Technology Constellation visibility & interactive illumination
    const constVis =
      THREE.MathUtils.smoothstep(p, 0.30, 0.44) *
      (1.0 - THREE.MathUtils.smoothstep(p, 0.64, 0.78) * 0.72);
    const activeTech = getCreatorHoveredTechId() ?? getCreatorSelectedTechId();
    const activeNeighbors = new Set<string>();
    if (activeTech) {
      const node = CREATOR_TECH_NODES.find((n) => n.id === activeTech);
      node?.connections.forEach((cid) => activeNeighbors.add(cid));
    }

    if (constellationGroupRef.current) {
      constellationGroupRef.current.visible = constVis > 0.01;
      const scaleBlend = 0.86 + constVis * 0.14;
      constellationGroupRef.current.scale.setScalar(scaleBlend);
    }

    // Animate 9 tech nodes (scale, float, glow halo)
    for (let i = 0; i < CREATOR_TECH_NODES.length; i++) {
      const node = CREATOR_TECH_NODES[i];
      const grp = techNodeRefs.current[i];
      const halo = techHaloRefs.current[i];
      const isActive = activeTech === node.id;
      const isNeighbor = activeNeighbors.has(node.id);
      if (grp) {
        const targetScale = isActive ? 1.48 : isNeighbor ? 1.2 : 1.0;
        const nextScale = THREE.MathUtils.damp(grp.scale.x, targetScale, 8.0, dt);
        grp.scale.setScalar(nextScale);
        grp.position.y = node.position[1] + Math.sin(t * 0.9 + i * 0.85) * 0.12 * motionScale;
        grp.rotation.y += dt * (isActive ? 1.15 : 0.38) * motionScale;
      }
      if (halo) {
        const hMat = halo.material as THREE.SpriteMaterial;
        const goalOp =
          (isActive ? 0.92 : isNeighbor ? 0.65 : activeTech ? 0.22 : 0.48) * constVis;
        hMat.opacity = THREE.MathUtils.damp(hMat.opacity, goalOp, 7.0, dt);
        const hScale = isActive ? 2.15 : isNeighbor ? 1.55 : 1.18;
        halo.scale.set(hScale, hScale, 1);
      }
    }

    // Illuminate connected constellation edges
    for (let e = 0; e < techEdges.length; e++) {
      const edge = techEdges[e];
      const mat = edge.material;
      const connected = activeTech === edge.aId || activeTech === edge.bId;
      const targetOp =
        (connected ? 0.92 : activeTech ? 0.12 : 0.34) * constVis;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 7.5, dt);
    }

    // Update traveling particles gliding along constellation edges (zero GC!)
    if (techTravelPointsRef.current && constVis > 0.01) {
      const posAttr = travelParticles.geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < travelParticles.count; i++) {
        const edge = techEdges[travelParticles.edgeIndices[i]];
        const connected = activeTech === edge.aId || activeTech === edge.bId;
        const speedMult = connected ? 2.2 : 1.0;
        travelParticles.phases[i] =
          (travelParticles.phases[i] + dt * travelParticles.speeds[i] * speedMult * motionScale) % 1;
        edge.curve.getPoint(travelParticles.phases[i], _tmpVec);
        posAttr.setXYZ(i, _tmpVec.x, _tmpVec.y, _tmpVec.z);
      }
      posAttr.needsUpdate = true;
      const tpMat = techTravelPointsRef.current.material as THREE.PointsMaterial;
      tpMat.opacity = constVis * (activeTech ? 0.92 : 0.68);
    }

    // Stage 4 floating planetary project beacons
    const projVis =
      THREE.MathUtils.smoothstep(p, 0.60, 0.74) *
      (1.0 - THREE.MathUtils.smoothstep(p, 0.88, 0.98) * 0.55);
    const hoveredProj = getCreatorHoveredProjectId();
    if (projectGroupRef.current) {
      projectGroupRef.current.visible = projVis > 0.01;
    }
    for (let i = 0; i < CREATOR_PROJECTS.length; i++) {
      const prj = CREATOR_PROJECTS[i];
      const grp = projectBeaconRefs.current[i];
      if (!grp) continue;
      const active = hoveredProj === prj.id;
      const goalScale = (active ? 1.32 : 1.0) * (0.65 + projVis * 0.35);
      const nextS = THREE.MathUtils.damp(grp.scale.x, goalScale, 6.5, dt);
      grp.scale.setScalar(nextS);
      grp.position.y = prj.orbitPos[1] + Math.sin(t * 0.7 + i * 1.4) * 0.22 * motionScale;
      grp.rotation.y += dt * (active ? 0.85 : 0.28) * motionScale;
    }

    // Interpolate camera along smooth piecewise-eased keyframes + mouse/touch parallax
    const kfs = isMobile ? MOBILE_CAMERA_KEYFRAMES : CAMERA_KEYFRAMES;
    let idx = 0;
    for (let i = 0; i < kfs.length - 1; i++) {
      if (p >= kfs[i].p) idx = i;
    }
    const kA = kfs[idx];
    const kB = kfs[Math.min(kfs.length - 1, idx + 1)];
    const span = Math.max(0.0001, kB.p - kA.p);
    const rawT = THREE.MathUtils.clamp((p - kA.p) / span, 0, 1);
    const easedT = rawT * rawT * (3 - 2 * rawT);

    _pA.set(...kA.pos);
    _pB.set(...kB.pos);
    _tA.set(...kA.look);
    _tB.set(...kB.look);

    _camGoalPos.lerpVectors(_pA, _pB, easedT);
    _camGoalLook.lerpVectors(_tA, _tB, easedT);

    // Subtle pointer / touch parallax perspective shift
    const ptr = getCreatorPointer();
    const parallaxAmp = reducedMotion ? 0 : isMobile ? 0.65 : 1.15;
    _camGoalPos.x += ptr.x * parallaxAmp;
    _camGoalPos.y -= ptr.y * (parallaxAmp * 0.55);

    const dampK = reducedMotion ? 16 : 4.2;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, dampK, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, dampK, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, dampK, dt);

    _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _camGoalLook.x, dampK, dt);
    _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _camGoalLook.y, dampK, dt);
    _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _camGoalLook.z, dampK, dt);
    camera.lookAt(_currentLook);

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = THREE.MathUtils.lerp(kA.fov, kB.fov, easedT);
      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 4.5, dt);
        camera.updateProjectionMatrix();
      }
    }
  });

  // Distant floating polyhedral astronomical artifacts
  const artifacts = useMemo(
    () => [
      { pos: [-11.5, 4.2, -10.5] as [number, number, number], scale: 0.9, color: '#39CFFF' },
      { pos: [12.0, -3.5, -12.0] as [number, number, number], scale: 1.15, color: '#8057FF' },
      { pos: [-9.0, -5.2, -8.5] as [number, number, number], scale: 0.65, color: '#EC4899' },
      { pos: [10.4, 5.4, -14.2] as [number, number, number], scale: 0.85, color: '#38D9C8' },
      { pos: [0.6, 7.2, -16.0] as [number, number, number], scale: 0.75, color: '#FFD166' },
    ],
    [],
  );

  return (
    <group>
      {/* Atmospheric fog matching ORBITAL void */}
      <fogExp2 attach="fog" args={['#03040A', 0.011]} />

      {/* Warm/cool balanced observatory lighting rig */}
      <hemisphereLight args={['#8AB8FF', '#120826', 0.85]} />
      <directionalLight position={[14, 18, 12]} intensity={1.85} color="#CFE8FF" />
      <directionalLight position={[-12, -8, -10]} intensity={1.25} color="#8057FF" />
      <pointLight position={[0, 0.5, 2]} intensity={2.4} distance={24} color="#39CFFF" />
      <pointLight position={[0, -5, 0]} intensity={1.4} distance={18} color="#EC4899" />

      {/* Reused ORBITAL cosmic backdrop & multi-depth starfield */}
      <DeepSpaceSky />
      <Starfield count={Math.min(qualityProfile.starCount, isMobile ? 2200 : 4200)} spread={165} />

      {/* Volumetric-inspired layered nebula haze clouds */}
      <group position={[0, 0, -24]}>
        <sprite position={[-12, 5, -4]} scale={[34, 24, 1]}>
          <spriteMaterial
            map={nebulaCloudA}
            transparent
            opacity={0.34}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <sprite position={[13, -3, -8]} scale={[38, 28, 1]}>
          <spriteMaterial
            map={nebulaCloudB}
            transparent
            opacity={0.32}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <sprite position={[2, 8, -14]} scale={[30, 22, 1]}>
          <spriteMaterial
            map={nebulaCloudC}
            transparent
            opacity={0.22}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      </group>

      {/* ================= MASSIVE ROTATING OBSERVATORY MEGASTRUCTURE ================= */}
      <group ref={observatoryGroupRef} position={[0, 0, -4.0]}>
        {/* Outer brushed titanium astrolabe ring A */}
        <mesh ref={outerRingARef} rotation={[0.18, 0.08, 0]}>
          <torusGeometry args={[9.4, 0.075, 16, 128]} />
          <meshStandardMaterial
            color="#2B3D6B"
            metalness={0.92}
            roughness={0.22}
            emissive="#102B55"
            emissiveIntensity={0.45}
          />
        </mesh>

        {/* Precision degree ticks around Ring A */}
        <instancedMesh ref={tickInstancedRef} args={[undefined, undefined, 48]} rotation={[0.18, 0.08, 0]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.78} />
        </instancedMesh>

        {/* Tilted meridian gimbal ring B */}
        <mesh ref={outerRingBRef} rotation={[Math.PI * 0.42, 0.2, 0]}>
          <torusGeometry args={[11.2, 0.06, 14, 120]} />
          <meshStandardMaterial
            color="#3B2F70"
            metalness={0.88}
            roughness={0.28}
            emissive="#8057FF"
            emissiveIntensity={0.32}
          />
        </mesh>

        {/* Equatorial wide cyan energy horizon ring C */}
        <mesh ref={outerRingCRef} rotation={[Math.PI / 2, 0, 0]} position={[0, -3.6, 0]}>
          <torusGeometry args={[13.5, 0.045, 12, 128]} />
          <meshBasicMaterial color="#39CFFF" transparent opacity={0.24} />
        </mesh>
      </group>

      {/* Floating distant astronomical polyhedra */}
      <group ref={artifactGroupRef}>
        {artifacts.map((art, i) => (
          <group key={i} position={art.pos} scale={art.scale}>
            <mesh rotation={[i * 0.7, i * 0.9, 0]}>
              <octahedronGeometry args={[0.45, 0]} />
              <meshStandardMaterial
                color="#0C1736"
                metalness={0.85}
                roughness={0.28}
                emissive={art.color}
                emissiveIntensity={0.35}
              />
            </mesh>
            <mesh rotation={[i * 0.7, i * 0.9, 0]}>
              <icosahedronGeometry args={[0.78, 0]} />
              <meshBasicMaterial
                color={art.color}
                wireframe
                transparent
                opacity={0.24}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================= INTERACTIVE 3D HOLOGRAPHIC PLANETARY CORE ================= */}
      <group ref={coreGroupRef} position={[0, 0, 0]}>
        {/* Ascending holographic light beam during intro reveal */}
        <mesh position={[0, -0.4, 0]} material={beamShaderMat}>
          <cylinderGeometry args={[1.35, 3.4, 15.0, 48, 1, true]} />
        </mesh>

        {/* Subtle gravitational distortion lensing billboard */}
        <mesh ref={lensBillboardRef} material={lensShaderMat}>
          <planeGeometry args={[6.8, 6.8]} />
        </mesh>

        {/* Click/tap expanding energy pulse wave */}
        <mesh ref={pulseRingRef} visible={false}>
          <ringGeometry args={[0.92, 1.0, 64]} />
          <meshBasicMaterial
            color="#39CFFF"
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Soft atmospheric inner core halo sprite */}
        <sprite scale={[5.6, 5.6, 1]}>
          <spriteMaterial
            map={softGlowTex}
            color="#39CFFF"
            transparent
            opacity={0.36}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>

        {/* Central glowing GLSL plasma sphere */}
        <mesh material={coreShaderMat}>
          <sphereGeometry args={[1.28, 64, 64]} />
        </mesh>

        {/* Inner counter-rotating geodesic wireframe cage */}
        <mesh ref={innerCageRef}>
          <icosahedronGeometry args={[1.56, 1]} />
          <meshBasicMaterial
            color="#8057FF"
            wireframe
            transparent
            opacity={0.36}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Orbital Ring 1: Precision electric-cyan metallic torus + beacon */}
        <group ref={coreRing1Ref} rotation={[Math.PI * 0.36, 0.25, 0]}>
          <mesh>
            <torusGeometry args={[2.22, 0.032, 16, 100]} />
            <meshStandardMaterial
              color="#7DD3FC"
              metalness={0.94}
              roughness={0.18}
              emissive="#39CFFF"
              emissiveIntensity={0.62}
            />
          </mesh>
          <mesh position={[2.22, 0, 0]}>
            <sphereGeometry args={[0.09, 16, 16]} />
            <meshBasicMaterial color="#EAF2FF" />
          </mesh>
        </group>

        {/* Orbital Ring 2: Tilted violet energy arc */}
        <group ref={coreRing2Ref} rotation={[Math.PI * 0.62, -0.45, 0.2]}>
          <mesh>
            <torusGeometry args={[2.75, 0.028, 16, 112]} />
            <meshStandardMaterial
              color="#C4B5FD"
              metalness={0.9}
              roughness={0.22}
              emissive="#8057FF"
              emissiveIntensity={0.58}
            />
          </mesh>
          <mesh position={[-2.75, 0, 0]}>
            <octahedronGeometry args={[0.11, 0]} />
            <meshBasicMaterial color="#EC4899" />
          </mesh>
        </group>

        {/* Orbital Ring 3: Delicate wide magenta-cyan dashed outer ring */}
        <group ref={coreRing3Ref} rotation={[Math.PI * 0.24, 0.78, -0.3]}>
          <mesh>
            <torusGeometry args={[3.35, 0.018, 12, 120]} />
            <meshBasicMaterial color="#EC4899" transparent opacity={0.48} />
          </mesh>
          <mesh position={[0, 3.35, 0]}>
            <sphereGeometry args={[0.065, 12, 12]} />
            <meshBasicMaterial color="#38D9C8" />
          </mesh>
        </group>

        {/* Revolving luminous core particles */}
        <points ref={coreParticlesRef} geometry={coreParticleData.geo}>
          <pointsMaterial
            map={softGlowTex}
            vertexColors
            size={0.095}
            transparent
            opacity={0.68}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            sizeAttenuation
          />
        </points>

        {/* Generous invisible hit sphere for effortless hover/touch interaction */}
        <mesh ref={coreHitRef} userData={{ kind: 'core' }}>
          <sphereGeometry args={[2.7, 16, 16]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      {/* ================= STAGE 3: INTERACTIVE 3D TECHNOLOGY CONSTELLATION ================= */}
      <group ref={constellationGroupRef}>
        {/* Curved luminous connection lines */}
        {techEdges.map((edge) => (
          <primitive key={`${edge.aId}-${edge.bId}`} object={edge.line} />
        ))}

        {/* Traveling energy particles gliding along connections */}
        <points ref={techTravelPointsRef} geometry={travelParticles.geo}>
          <pointsMaterial
            map={softGlowTex}
            vertexColors
            size={0.22}
            transparent
            opacity={0.7}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            sizeAttenuation
          />
        </points>

        {/* 9 Composite holographic technology nodes */}
        {CREATOR_TECH_NODES.map((node, i) => (
          <group
            key={node.id}
            ref={(el) => {
              techNodeRefs.current[i] = el;
            }}
            position={node.position}
          >
            {/* Soft aura sprite */}
            <sprite
              ref={(el) => {
                techHaloRefs.current[i] = el;
              }}
              scale={[1.25, 1.25, 1]}
            >
              <spriteMaterial
                map={softGlowTex}
                color={node.accentColor}
                transparent
                opacity={0.48}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>

            {/* Primary glowing crystal core */}
            <mesh>
              <octahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial
                color="#09132B"
                emissive={node.accentColor}
                emissiveIntensity={0.85}
                metalness={0.82}
                roughness={0.18}
              />
            </mesh>

            {/* Tilted orbital halo ring */}
            <mesh rotation={[Math.PI * 0.42, i * 0.5, 0]}>
              <torusGeometry args={[0.42, 0.016, 10, 48]} />
              <meshBasicMaterial color={node.accentColor} transparent opacity={0.78} />
            </mesh>

            {/* Generous touch/hover proxy sphere */}
            <mesh
              ref={(el) => {
                techHitRefs.current[i] = el;
              }}
              userData={{ kind: 'tech', id: node.id }}
            >
              <sphereGeometry args={[0.72, 12, 12]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================= STAGE 4: PROJECT UNIVERSE PLANETARY BEACONS ================= */}
      <group ref={projectGroupRef} visible={false}>
        {CREATOR_PROJECTS.map((prj, i) => (
          <group
            key={prj.id}
            ref={(el) => {
              projectBeaconRefs.current[i] = el;
            }}
            position={prj.orbitPos}
          >
            <sprite scale={[2.6, 2.6, 1]}>
              <spriteMaterial
                map={softGlowTex}
                color={prj.accentColor}
                transparent
                opacity={0.42}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
            <mesh>
              <sphereGeometry args={[0.56, 32, 32]} />
              <meshStandardMaterial
                color="#0B132B"
                emissive={prj.accentColor}
                emissiveIntensity={0.55}
                metalness={0.76}
                roughness={0.26}
              />
            </mesh>
            <mesh rotation={[Math.PI * 0.38, i * 0.6, 0]}>
              <torusGeometry args={[0.92, 0.025, 12, 64]} />
              <meshBasicMaterial color={prj.accentColor} transparent opacity={0.72} />
            </mesh>
            <mesh
              ref={(el) => {
                projectHitRefs.current[i] = el;
              }}
              userData={{ kind: 'project', id: prj.id }}
            >
              <sphereGeometry args={[1.15, 12, 12]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
