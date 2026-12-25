import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getEarthTextures } from '@/src/utils/earthTextures';
import { getScientificBodyTextures } from '@/src/utils/planetTextures';
import {
  getDistantGalaxyTexture,
  getNebulaCloudTexture,
  getSoftGlowTexture,
} from '@/src/utils/proceduralTextures';
import {
  accretionDiskFragmentShader,
  accretionDiskVertexShader,
  atmosphereFragmentShader,
  atmosphereVertexShader,
  nightLightsFragmentShader,
  nightLightsVertexShader,
  outerGlowFragmentShader,
  outerGlowVertexShader,
  sunChromosphereFragmentShader,
  sunCoronaFragmentShader,
  sunCoronaVertexShader,
  sunFragmentShader,
  sunVertexShader,
} from '@/src/shaders/spaceShaders';
import { SGR_A_FRAGMENT, SGR_A_VERTEX } from '@/src/milkyway/milkyWayShaders';
import { NEBULA_CATALOG } from '@/src/data/nebulaData';
import type { BodyTextureKind } from '@/src/data/solarSystemData';
import { Starfield } from '@/src/objects/Starfield';
import { DeepSpaceSky } from '@/src/objects/DeepSpaceSky';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import {
  getHomePointer,
  getHomeScrollProgress,
  setHomeHoverInfo,
} from '@/src/utils/homeScrollState';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import { isMobileViewport, type getQualitySettings } from '@/src/utils/webgl';

interface HomeHeroSceneProps {
  qualityProfile: ReturnType<typeof getQualitySettings>;
}

const noopRaycast = () => null;
const HERO_SUN_DIR = new THREE.Vector3(-0.78, 0.32, 0.54).normalize();

// Pre-allocated math helpers (zero GC inside useFrame)
const _camGoalPos = new THREE.Vector3();
const _camGoalLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0.4, 0, 0);
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _tA = new THREE.Vector3();
const _tB = new THREE.Vector3();
const _planetWorldPos = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

interface HomeTargetMeta {
  id: string;
  name: string;
  subtitle: string;
  accentColor: string;
  kind: 'planet' | 'star' | 'nebula' | 'galaxy';
}

// Camera keyframes along normalized native scroll [0..1]
const CAMERA_KEYFRAMES: Array<{
  p: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
}> = [
  // Stage 1: Enter the Universe (Hero Earth right of center)
  { p: 0.0, pos: [-0.8, 0.45, 11.4], look: [0.45, 0.0, 0.0], fov: 44 },
  { p: 0.11, pos: [1.4, 1.1, 4.8], look: [1.8, -0.1, -18.0], fov: 47 },
  // Stage 2: Solar System showcase (centered at z = -64)
  { p: 0.22, pos: [0.0, 9.8, -34.0], look: [0.0, -0.8, -64.0], fov: 46 },
  { p: 0.33, pos: [11.5, 6.2, -48.5], look: [-1.5, -0.6, -64.0], fov: 45 },
  // Stage 3: Deep-Space Nebulas (3D curved gallery centered at z = -132)
  { p: 0.44, pos: [-2.0, 1.6, -109.0], look: [0.5, 0.2, -134.0], fov: 46 },
  { p: 0.54, pos: [2.4, -0.8, -121.0], look: [-0.8, 0.2, -136.0], fov: 45 },
  // Stage 4: Milky Way Barred-Spiral Galaxy (centered at z = -208)
  { p: 0.65, pos: [0.0, 18.5, -171.0], look: [0.0, -1.5, -208.0], fov: 46 },
  { p: 0.74, pos: [10.0, 10.5, -186.0], look: [-1.2, -1.2, -208.0], fov: 45 },
  // Stage 5: Sagittarius A* Supermassive Black Hole (centered at [5.8, -0.05, -280] desktop)
  { p: 0.79, pos: [-0.6, 1.8, -259.5], look: [0.2, -0.05, -280.0], fov: 44 },
  { p: 0.88, pos: [0.4, 2.3, -261.0], look: [0.2, -0.05, -280.0], fov: 44 },
  // Stage 6: Continue Exploring (fly past Sgr A* into an unobstructed deep-space horizon)
  { p: 1.0, pos: [0.0, 7.5, -334.0], look: [0.0, 1.0, -396.0], fov: 48 },
];

// Showcase Solar System layout (ordered accurately Mercury -> Neptune)
const SHOWCASE_PLANETS: Array<{
  id: BodyTextureKind;
  name: string;
  subtitle: string;
  orbitRadius: number;
  radius: number;
  speed: number;
  phase: number;
  tilt: number;
  accent: string;
  hasRings?: boolean;
  ringInner?: number;
  ringOuter?: number;
  ringColor?: string;
}> = [
  { id: 'mercury', name: 'Mercury', subtitle: 'Innermost rocky world · 0.39 AU', orbitRadius: 5.2, radius: 0.34, speed: 0.28, phase: 0.6, tilt: 0.03, accent: '#B5A99B' },
  { id: 'venus', name: 'Venus', subtitle: 'Dense sulfuric atmosphere · 0.72 AU', orbitRadius: 7.4, radius: 0.56, speed: 0.21, phase: 2.3, tilt: 3.09, accent: '#FFD166' },
  { id: 'earth', name: 'Earth', subtitle: 'Ocean world & biosphere · 1.00 AU', orbitRadius: 9.8, radius: 0.62, speed: 0.17, phase: 4.1, tilt: 0.41, accent: '#39CFFF' },
  { id: 'mars', name: 'Mars', subtitle: 'Red iron-oxide desert · 1.52 AU', orbitRadius: 12.2, radius: 0.44, speed: 0.135, phase: 5.4, tilt: 0.44, accent: '#E66E45' },
  { id: 'jupiter', name: 'Jupiter', subtitle: 'Largest gas giant · 5.20 AU', orbitRadius: 16.0, radius: 1.38, speed: 0.08, phase: 1.35, tilt: 0.05, accent: '#E3B484' },
  { id: 'saturn', name: 'Saturn', subtitle: 'Iconic icy ring system · 9.58 AU', orbitRadius: 20.6, radius: 1.12, speed: 0.06, phase: 3.55, tilt: 0.47, accent: '#F0D594', hasRings: true, ringInner: 1.48, ringOuter: 2.75, ringColor: '#E5CFA2' },
  { id: 'uranus', name: 'Uranus', subtitle: 'Tilted ice giant · 19.2 AU', orbitRadius: 24.4, radius: 0.78, speed: 0.045, phase: 0.25, tilt: 1.71, accent: '#4FE3EE', hasRings: true, ringInner: 1.12, ringOuter: 1.42, ringColor: '#7BD8E8' },
  { id: 'neptune', name: 'Neptune', subtitle: 'Deep sapphire ice giant · 30.1 AU', orbitRadius: 27.6, radius: 0.75, speed: 0.036, phase: 2.75, tilt: 0.49, accent: '#4F96FF' },
];

// Soft-feathered radial GLSL mask for genuine NASA/ESA nebula photographs in Stage 3
const NEBULA_PLATE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const NEBULA_PLATE_FRAG = /* glsl */ `
  precision mediump float;
  uniform sampler2D uMap;
  uniform float uHover;
  uniform float uOpacity;
  uniform vec3 uTint;
  varying vec2 vUv;

  void main() {
    vec2 centered = vUv - 0.5;
    float dist = length(centered * vec2(1.0, 1.08));
    // Smooth elliptical edge feather so zero hard rectangular corners ever show
    float edgeMask = 1.0 - smoothstep(0.24, 0.52, dist);
    edgeMask = pow(max(edgeMask, 0.0), 1.45);

    vec4 tex = texture2D(uMap, vUv);
    vec3 col = tex.rgb * (0.94 + uHover * 0.28);
    // Gentle rim luminescence on hover
    float rim = smoothstep(0.20, 0.42, dist) * (1.0 - smoothstep(0.42, 0.52, dist));
    col += uTint * rim * (0.14 + uHover * 0.42);

    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    float alpha = edgeMask * clamp(smoothstep(0.03, 0.36, lum) * 0.92 + 0.12, 0.0, 0.96) * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Smooth cubic Hermite interpolation across the 5-stage scroll camera spline.
 *  When aspect < 1 (portrait phones/tablets), smoothly pulls camera back and widens
 *  vertical FOV so Earth, planets, all 8 nebulae, and the Milky Way fit comfortably
 *  with zero clipping. On desktop (aspect >= 1), returns the exact original keyframes. */
function sampleCameraKeyframe(progress: number, aspect: number) {
  const p = Math.max(0, Math.min(1, progress));
  let i = 0;
  while (i < CAMERA_KEYFRAMES.length - 2 && p > CAMERA_KEYFRAMES[i + 1].p) {
    i++;
  }
  const a = CAMERA_KEYFRAMES[i];
  const b = CAMERA_KEYFRAMES[i + 1];
  const span = Math.max(0.0001, b.p - a.p);
  const raw = Math.max(0, Math.min(1, (p - a.p) / span));
  const t = raw * raw * (3 - 2 * raw);

  _pA.set(...a.pos);
  _pB.set(...b.pos);
  _tA.set(...a.look);
  _tB.set(...b.look);
  _camGoalPos.lerpVectors(_pA, _pB, t);
  _camGoalLook.lerpVectors(_tA, _tB, t);
  let fov = a.fov + (b.fov - a.fov) * t;

  if (aspect < 1.0) {
    // Smoothly 0 at square/desktop, 1.0 on tall portrait phone (~9:19.5)
    const pm = THREE.MathUtils.clamp((1.0 - aspect) / 0.54, 0, 1);

    // Stage-weighted pullback & vertical lift so every scene fills width generously
    const s1 = 1 - THREE.MathUtils.smoothstep(p, 0.06, 0.18);
    const s2 = THREE.MathUtils.smoothstep(p, 0.12, 0.22) * (1 - THREE.MathUtils.smoothstep(p, 0.32, 0.42));
    const s3 = THREE.MathUtils.smoothstep(p, 0.34, 0.44) * (1 - THREE.MathUtils.smoothstep(p, 0.53, 0.62));
    const s4 = THREE.MathUtils.smoothstep(p, 0.55, 0.65) * (1 - THREE.MathUtils.smoothstep(p, 0.70, 0.77));
    const s5 = THREE.MathUtils.smoothstep(p, 0.72, 0.79) * (1 - THREE.MathUtils.smoothstep(p, 0.88, 0.97));
    const s6 = THREE.MathUtils.smoothstep(p, 0.90, 1.0);

    // Center X gently on portrait so nothing pushes off the side edges
    _camGoalPos.x = THREE.MathUtils.lerp(_camGoalPos.x, _camGoalPos.x * 0.22, pm);
    _camGoalLook.x = THREE.MathUtils.lerp(_camGoalLook.x, 0.0, pm);

    // Stage 1: Frame Earth + Moon cleanly in the upper-center above the hero headline
    _camGoalPos.z += s1 * pm * 7.8;
    _camGoalPos.y += s1 * pm * 0.65;
    _camGoalLook.y += s1 * pm * 0.3;

    // Stage 2: Pull back so Mercury → Neptune + full orbital rings fit edge-to-edge
    _camGoalPos.z += s2 * pm * 38.0;
    _camGoalPos.y += s2 * pm * 22.0;
    _camGoalLook.y -= s2 * pm * 1.4;

    // Stage 3: Frame the entire 8-nebula depth constellation with generous margins
    _camGoalPos.z += s3 * pm * 24.0;
    _camGoalPos.y += s3 * pm * 1.8;

    // Stage 4: Pull high and wide so all 4 spiral arms & galactic bar stay unclipped
    _camGoalPos.z += s4 * pm * 44.0;
    _camGoalPos.y += s4 * pm * 28.0;
    _camGoalLook.y -= s4 * pm * 1.5;

    // Stage 5: Close, centered Sagittarius A* framed cleanly in open sky above mobile copy
    _camGoalPos.z += s5 * pm * 2.5;
    _camGoalPos.y += s5 * pm * 2.2;
    _camGoalLook.y -= s5 * pm * 2.6;

    // Stage 6: Unobstructed panoramic finale beyond Sagittarius A*
    _camGoalPos.z += s6 * pm * 12.0;
    _camGoalPos.y += s6 * pm * 5.0;

    // Widen vertical FOV modestly on portrait so horizontal view expands cleanly
    fov = Math.min(64, fov + pm * 15.5);
  }

  return fov;
}

/** Hero floating cosmic dust stream with smooth mouse parallax drift. */
function InteractiveCosmicDust({ count }: { count: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#39CFFF'),
      new THREE.Color('#A855F7'),
      new THREE.Color('#EAF2FF'),
      new THREE.Color('#FFD166'),
      new THREE.Color('#EC4899'),
    ];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (seeded(i * 1.17) - 0.5) * 62;
      positions[i * 3 + 1] = (seeded(i * 2.31) - 0.5) * 32;
      // Spread continuously across all 6 scroll depth stages including Stage 6 horizon
      positions[i * 3 + 2] = 16 - seeded(i * 3.73) * 430;
      const c = palette[Math.floor(seeded(i * 5.09) * palette.length)];
      const dim = 0.45 + seeded(i * 7.13) * 0.55;
      colors[i * 3] = c.r * dim;
      colors[i * 3 + 1] = c.g * dim;
      colors[i * 3 + 2] = c.b * dim;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.22,
      map: getSoftGlowTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    return { geometry: geo, material: mat };
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!pointsRef.current) return;
    const ptr = getHomePointer();
    pointsRef.current.position.x = THREE.MathUtils.damp(pointsRef.current.position.x, ptr.x * -1.4, 2.0, dt);
    pointsRef.current.position.y = THREE.MathUtils.damp(pointsRef.current.position.y, ptr.y * 0.9, 2.0, dt);
    pointsRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.04) * 0.025;
  });

  return <points ref={pointsRef} geometry={geometry} material={material} raycast={noopRaycast} />;
}

/** Layered volumetric nebula billboards and distant spiral galaxies providing true Z parallax. */
function AtmosphericBackdrops() {
  const texBlue = useMemo(() => getNebulaCloudTexture('#102B55', '#39CFFF', 1.7), []);
  const texViolet = useMemo(() => getNebulaCloudTexture('#3B1D8C', '#8057FF', 3.4), []);
  const texMagenta = useMemo(() => getNebulaCloudTexture('#6B1B68', '#EC4899', 5.2), []);
  const texCyan = useMemo(() => getNebulaCloudTexture('#0C4D6E', '#38D9C8', 7.9), []);
  const galaxyTex = useMemo(() => getDistantGalaxyTexture(), []);

  const clouds = useMemo(
    () => [
      { pos: [-14, 5, -24] as [number, number, number], scale: 36, tex: texBlue, opacity: 0.26, rot: 0.4 },
      { pos: [16, -4, -30] as [number, number, number], scale: 34, tex: texViolet, opacity: 0.24, rot: 1.8 },
      { pos: [-10, -6, -92] as [number, number, number], scale: 48, tex: texMagenta, opacity: 0.20, rot: 0.9 },
      { pos: [18, 8, -104] as [number, number, number], scale: 52, tex: texCyan, opacity: 0.18, rot: 2.4 },
      { pos: [-22, 6, -168] as [number, number, number], scale: 58, tex: texViolet, opacity: 0.22, rot: 1.2 },
      { pos: [20, -5, -182] as [number, number, number], scale: 56, tex: texBlue, opacity: 0.22, rot: 3.1 },
      { pos: [-24, 9, -372] as [number, number, number], scale: 62, tex: texBlue, opacity: 0.20, rot: 0.7 },
      { pos: [26, -8, -388] as [number, number, number], scale: 58, tex: texViolet, opacity: 0.19, rot: 2.2 },
    ],
    [texBlue, texViolet, texMagenta, texCyan],
  );

  const galaxies = useMemo(
    () => [
      { pos: [-15, 7.2, -32] as [number, number, number], scale: 6.5, rot: 0.42, opacity: 0.42 },
      { pos: [18, 9.4, -76] as [number, number, number], scale: 9.2, rot: -0.65, opacity: 0.36 },
      { pos: [-24, -8.5, -155] as [number, number, number], scale: 12.0, rot: 0.28, opacity: 0.34 },
      { pos: [28, 12.0, -238] as [number, number, number], scale: 15.0, rot: -0.35, opacity: 0.38 },
      { pos: [-18, 6.0, -312] as [number, number, number], scale: 14.0, rot: 0.55, opacity: 0.34 },
      { pos: [19, 8.5, -386] as [number, number, number], scale: 15.0, rot: -0.42, opacity: 0.34 },
    ],
    [],
  );

  return (
    <group raycast={noopRaycast}>
      {clouds.map((c, i) => (
        <sprite key={`cloud-${i}`} position={c.pos} scale={[c.scale, c.scale * 0.72, 1]}>
          <spriteMaterial
            map={c.tex}
            transparent
            opacity={c.opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            rotation={c.rot}
          />
        </sprite>
      ))}
      {galaxies.map((g, i) => (
        <sprite key={`gal-${i}`} position={g.pos} scale={[g.scale, g.scale * 0.56, 1]}>
          <spriteMaterial
            map={galaxyTex}
            transparent
            opacity={g.opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            rotation={g.rot}
          />
        </sprite>
      ))}
    </group>
  );
}

/** Stage 1 Hero rotating Earth + Moon + atmospheric scattering + interactive hover/click. */
function HeroPlanet({
  anisotropy,
  texSize,
  segments,
  onSelectObject,
}: {
  anisotropy: number;
  texSize: number;
  segments: number;
  onSelectObject: (id: string) => void;
}) {
  const earthGroupRef = useRef<THREE.Group>(null);
  const globeRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const moonRef = useRef<THREE.Mesh>(null);
  const hoverBoostRef = useRef(0);
  const isHoveredRef = useRef(false);

  const earthTex = useMemo(() => getEarthTextures(texSize, anisotropy), [texSize, anisotropy]);
  const moonTex = useMemo(() => getScientificBodyTextures('moon', anisotropy), [anisotropy]);

  const { sphereGeo, cloudGeo, atmosGeo, haloGeo, moonGeo, atmosMat, haloMat, nightMat } = useMemo(() => {
    const r = 3.15;
    const sGeo = new THREE.SphereGeometry(r, segments, segments);
    const cGeo = new THREE.SphereGeometry(r * 1.016, segments, segments);
    const aGeo = new THREE.SphereGeometry(r * 1.036, segments, segments);
    const hGeo = new THREE.SphereGeometry(r * 1.24, 36, 36);
    const mGeo = new THREE.SphereGeometry(0.56, 32, 32);

    const aMat = new THREE.ShaderMaterial({
      vertexShader: atmosphereVertexShader,
      fragmentShader: atmosphereFragmentShader,
      uniforms: {
        uColor: { value: new THREE.Color('#39CFFF') },
        uSunDirection: { value: HERO_SUN_DIR.clone() },
        uIntensity: { value: 1.15 },
        uPower: { value: 2.9 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const hMat = new THREE.ShaderMaterial({
      vertexShader: outerGlowVertexShader,
      fragmentShader: outerGlowFragmentShader,
      uniforms: {
        uColor: { value: new THREE.Color('#4B9BFF') },
        uSunDirection: { value: HERO_SUN_DIR.clone() },
        uIntensity: { value: 1.0 },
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
        uSunDirection: { value: HERO_SUN_DIR.clone() },
        uOpacity: { value: 0.95 },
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
  }, [segments, earthTex.lightsMap]);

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

  const { size } = useThree();
  const isPortrait = size.width / Math.max(1, size.height) < 1.0;

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    if (globeRef.current) globeRef.current.rotation.y += dt * 0.055;
    if (cloudsRef.current) cloudsRef.current.rotation.y += dt * 0.072;
    if (moonRef.current) {
      const a = t * 0.14 + 0.55;
      moonRef.current.position.set(Math.cos(a) * 6.2, Math.sin(a * 0.7) * 1.15, Math.sin(a) * 5.8 - 1.2);
      moonRef.current.rotation.y = -a;
    }
    const targetBoost = isHoveredRef.current ? 1 : 0;
    hoverBoostRef.current = THREE.MathUtils.damp(hoverBoostRef.current, targetBoost, 5.5, dt);
    atmosMat.uniforms.uIntensity.value = 1.15 + hoverBoostRef.current * 0.42;
    haloMat.uniforms.uIntensity.value = 1.0 + hoverBoostRef.current * 0.52;
  });

  // Desktop keeps exact [3.35, -0.35, 0.0] scale 1; portrait mobile centers Earth gracefully above the headline
  const heroPos: [number, number, number] = isPortrait ? [0.0, 2.75, -0.6] : [3.35, -0.35, 0.0];
  const heroScale = isPortrait ? 0.72 : 1.0;

  return (
    <group ref={earthGroupRef} position={heroPos} scale={heroScale} rotation={[0.08, -0.5, 0.409]}>
      <mesh
        ref={globeRef}
        geometry={sphereGeo}
        userData={{
          homeTarget: {
            id: 'earth',
            name: 'Earth',
            subtitle: 'Home world · Click to inspect',
            accentColor: '#39CFFF',
            kind: 'planet',
          } as HomeTargetMeta,
          onHover: (active: boolean) => {
            isHoveredRef.current = active;
          },
          onSelect: () => onSelectObject('earth'),
        }}
      >
        <meshStandardMaterial
          map={earthTex.dayMap}
          bumpMap={earthTex.bumpMap}
          bumpScale={0.075}
          roughnessMap={earthTex.roughnessMap}
          roughness={0.78}
          metalness={0.08}
        />
      </mesh>
      <mesh geometry={sphereGeo} material={nightMat} scale={1.002} raycast={noopRaycast} />
      <mesh ref={cloudsRef} geometry={cloudGeo} raycast={noopRaycast}>
        <meshStandardMaterial
          map={earthTex.cloudsMap}
          transparent
          opacity={0.78}
          depthWrite={false}
          roughness={0.9}
        />
      </mesh>
      <mesh geometry={atmosGeo} material={atmosMat} raycast={noopRaycast} />
      <mesh geometry={haloGeo} material={haloMat} raycast={noopRaycast} />

      {/* Orbiting Cratered Moon */}
      <mesh
        ref={moonRef}
        geometry={moonGeo}
        userData={{
          homeTarget: {
            id: 'moon',
            name: 'The Moon',
            subtitle: '384,400 km from Earth · Click to inspect',
            accentColor: '#C8D6E8',
            kind: 'planet',
          } as HomeTargetMeta,
          onSelect: () => onSelectObject('moon'),
        }}
      >
        <meshStandardMaterial
          map={moonTex.map}
          bumpMap={moonTex.bumpMap}
          bumpScale={0.04}
          roughness={0.92}
          metalness={0.0}
        />
      </mesh>
    </group>
  );
}

/** Stage 2: Interactive 9-body Solar System orbital showcase centered at [0, -0.6, -64]. */
function ShowcaseSolarSystem({
  anisotropy,
  onSelectObject,
}: {
  anisotropy: number;
  onSelectObject: (id: string) => void;
}) {
  const planetRefs = useRef<Array<THREE.Group | null>>([]);
  const haloRefs = useRef<Array<THREE.Mesh | null>>([]);
  const sunGroupRef = useRef<THREE.Group>(null);
  const coronaRef = useRef<THREE.Mesh>(null);
  const hoveredIdRef = useRef<string | null>(null);

  const sunAssets = useMemo(() => {
    const r = 2.8;
    const photosphereGeo = new THREE.SphereGeometry(r, 64, 64);
    const photosphereMat = new THREE.ShaderMaterial({
      vertexShader: sunVertexShader,
      fragmentShader: sunFragmentShader,
      uniforms: { uTime: { value: 0 } },
    });

    const chromosphereGeo = new THREE.SphereGeometry(r * 1.045, 48, 48);
    const chromosphereMat = new THREE.ShaderMaterial({
      vertexShader: sunVertexShader,
      fragmentShader: sunChromosphereFragmentShader,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const coronaGeo = new THREE.PlaneGeometry(r * 6.4, r * 6.4);
    const coronaMat = new THREE.ShaderMaterial({
      vertexShader: sunCoronaVertexShader,
      fragmentShader: sunCoronaFragmentShader,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const promAnchors = [
      { lat: 0.24, lon: 0.4, h: 1.24, span: 0.28 },
      { lat: -0.2, lon: 1.9, h: 1.19, span: 0.22 },
      { lat: 0.34, lon: 3.1, h: 1.22, span: 0.25 },
      { lat: -0.28, lon: 4.5, h: 1.17, span: 0.2 },
      { lat: 0.14, lon: 5.7, h: 1.26, span: 0.26 },
    ];
    const promGeos = promAnchors.map((a) => {
      const p0 = new THREE.Vector3().setFromSphericalCoords(r * 0.985, Math.PI / 2 - a.lat, a.lon - a.span / 2);
      const p1 = new THREE.Vector3().setFromSphericalCoords(r * a.h, Math.PI / 2 - a.lat + 0.04, a.lon - a.span * 0.18);
      const p2 = new THREE.Vector3().setFromSphericalCoords(r * a.h, Math.PI / 2 - a.lat - 0.03, a.lon + a.span * 0.18);
      const p3 = new THREE.Vector3().setFromSphericalCoords(r * 0.985, Math.PI / 2 - a.lat, a.lon + a.span / 2);
      const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
      return new THREE.TubeGeometry(curve, 22, r * 0.017, 7, false);
    });
    const promMat = new THREE.MeshBasicMaterial({
      color: '#FF6B24',
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return {
      photosphereGeo,
      photosphereMat,
      chromosphereGeo,
      chromosphereMat,
      coronaGeo,
      coronaMat,
      promGeos,
      promMat,
    };
  }, []);

  const bodyTexMap = useMemo(() => {
    const out: Record<string, ReturnType<typeof getScientificBodyTextures>> = {};
    SHOWCASE_PLANETS.forEach((p) => {
      out[p.id] = getScientificBodyTextures(p.id, anisotropy);
    });
    return out;
  }, [anisotropy]);

  const orbitLines = useMemo(() => {
    return SHOWCASE_PLANETS.map((p) => {
      const pts: THREE.Vector3[] = [];
      const segs = 128;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * p.orbitRadius, 0, Math.sin(a) * p.orbitRadius));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: p.accent,
        transparent: true,
        opacity: 0.2,
      });
      return { id: p.id, line: new THREE.Line(geo, mat), geo, mat };
    });
  }, []);

  useEffect(() => {
    return () => {
      orbitLines.forEach((o) => {
        o.geo.dispose();
        o.mat.dispose();
      });
      sunAssets.photosphereGeo.dispose();
      sunAssets.photosphereMat.dispose();
      sunAssets.chromosphereGeo.dispose();
      sunAssets.chromosphereMat.dispose();
      sunAssets.coronaGeo.dispose();
      sunAssets.coronaMat.dispose();
      sunAssets.promGeos.forEach((g) => g.dispose());
      sunAssets.promMat.dispose();
    };
  }, [orbitLines, sunAssets]);

  useFrame(({ clock, camera }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    sunAssets.photosphereMat.uniforms.uTime.value = t;
    sunAssets.chromosphereMat.uniforms.uTime.value = t;
    sunAssets.coronaMat.uniforms.uTime.value = t;
    sunAssets.promMat.opacity = 0.58 + Math.sin(t * 1.4) * 0.1;
    if (sunGroupRef.current) {
      sunGroupRef.current.rotation.y += dt * 0.045;
    }
    if (coronaRef.current) {
      coronaRef.current.lookAt(camera.position);
    }
    SHOWCASE_PLANETS.forEach((p, i) => {
      const grp = planetRefs.current[i];
      if (!grp) return;
      const angle = p.phase + t * p.speed;
      grp.position.set(Math.cos(angle) * p.orbitRadius, 0, Math.sin(angle) * p.orbitRadius);
      grp.rotation.y += dt * (p.id === 'jupiter' || p.id === 'saturn' ? 0.35 : 0.16);
      const halo = haloRefs.current[i];
      if (halo) {
        const active = hoveredIdRef.current === p.id ? 0.55 : 0.0;
        const m = halo.material as THREE.MeshBasicMaterial;
        m.opacity = THREE.MathUtils.damp(m.opacity, active, 6, dt);
      }
    });
  });

  return (
    <group position={[0, -0.6, -64]} rotation={[0.09, 0, 0.03]}>
      <pointLight intensity={125} decay={1.25} distance={95} color="#FFE0A6" />

      {/* Central Sun — boiling GLSL photosphere, chromosphere rim, magnetic prominences, animated corona */}
      <group ref={sunGroupRef}>
        <mesh
          geometry={sunAssets.photosphereGeo}
          material={sunAssets.photosphereMat}
          userData={{
            homeTarget: {
              id: 'sun',
              name: 'The Sun',
              subtitle: 'G-type main-sequence star · 1.00 AU',
              accentColor: '#FFD166',
              kind: 'star',
            } as HomeTargetMeta,
            onHover: (active: boolean) => {
              hoveredIdRef.current = active ? 'sun' : null;
            },
            onSelect: () => onSelectObject('sun'),
          }}
        />
        <mesh
          geometry={sunAssets.chromosphereGeo}
          material={sunAssets.chromosphereMat}
          raycast={noopRaycast}
        />
        {sunAssets.promGeos.map((g, idx) => (
          <mesh key={idx} geometry={g} material={sunAssets.promMat} raycast={noopRaycast} />
        ))}
      </group>
      <mesh
        ref={coronaRef}
        geometry={sunAssets.coronaGeo}
        material={sunAssets.coronaMat}
        raycast={noopRaycast}
      />

      {/* Elliptical Orbital Paths */}
      {orbitLines.map((o) => (
        <primitive key={o.id} object={o.line} raycast={noopRaycast} />
      ))}

      {/* All 8 Planets (Mercury → Neptune) */}
      {SHOWCASE_PLANETS.map((p, idx) => {
        const tex = bodyTexMap[p.id];
        return (
          <group
            key={p.id}
            ref={(el) => {
              planetRefs.current[idx] = el;
            }}
            rotation={[0, 0, p.tilt]}
          >
            <mesh
              userData={{
                homeTarget: {
                  id: p.id,
                  name: p.name,
                  subtitle: p.subtitle,
                  accentColor: p.accent,
                  kind: 'planet',
                } as HomeTargetMeta,
                onHover: (active: boolean) => {
                  hoveredIdRef.current = active ? p.id : null;
                },
                onSelect: () => onSelectObject(p.id),
              }}
            >
              <sphereGeometry args={[p.radius, 32, 32]} />
              <meshStandardMaterial
                map={tex.map}
                bumpMap={tex.bumpMap}
                bumpScale={p.id === 'jupiter' || p.id === 'saturn' ? 0.01 : 0.035}
                roughness={p.id === 'earth' ? 0.72 : 0.85}
                metalness={0.04}
              />
            </mesh>
            {/* Hover Atmospheric Glow Halo */}
            <mesh
              ref={(el) => {
                haloRefs.current[idx] = el;
              }}
              raycast={noopRaycast}
            >
              <sphereGeometry args={[p.radius * 1.38, 20, 20]} />
              <meshBasicMaterial
                color={p.accent}
                transparent
                opacity={0}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                side={THREE.BackSide}
              />
            </mesh>
            {p.hasRings && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={noopRaycast}>
                <ringGeometry args={[p.ringInner ?? p.radius * 1.4, p.ringOuter ?? p.radius * 2.3, 64]} />
                <meshBasicMaterial
                  color={p.ringColor ?? '#E5CFA2'}
                  side={THREE.DoubleSide}
                  transparent
                  opacity={p.id === 'saturn' ? 0.72 : 0.28}
                  depthWrite={false}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** Single volumetric-feathered plate showing a genuine NASA/ESA/Hubble/JWST nebula image. */
function NebulaGalleryPlate({
  spec,
  position,
  rotation,
  scale,
  onOpenNebula,
}: {
  spec: (typeof NEBULA_CATALOG)[number];
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number];
  onOpenNebula: (id: string) => void;
}) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const hoveredRef = useRef(false);

  const texture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(spec.imageUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [spec.imageUrl]);

  const shaderMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: NEBULA_PLATE_VERT,
      fragmentShader: NEBULA_PLATE_FRAG,
      uniforms: {
        uMap: { value: texture },
        uHover: { value: 0 },
        uOpacity: { value: 0.92 },
        uTint: { value: new THREE.Color(spec.accentColor) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }, [texture, spec.accentColor]);

  useEffect(() => {
    matRef.current = shaderMat;
    return () => {
      texture.dispose();
      shaderMat.dispose();
    };
  }, [texture, shaderMat]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (matRef.current) {
      matRef.current.uniforms.uHover.value = THREE.MathUtils.damp(
        matRef.current.uniforms.uHover.value,
        hoveredRef.current ? 1 : 0,
        5.5,
        dt,
      );
    }
    if (meshRef.current) {
      meshRef.current.position.y = position[1] + Math.sin(clock.elapsedTime * 0.35 + spec.seed) * 0.25;
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={position}
      rotation={rotation}
      scale={[scale[0], scale[1], 1]}
      material={shaderMat}
      userData={{
        homeTarget: {
          id: spec.id,
          name: spec.name,
          subtitle: `${spec.designation} · ${spec.distanceLy}`,
          accentColor: spec.accentColor,
          kind: 'nebula',
        } as HomeTargetMeta,
        onHover: (active: boolean) => {
          hoveredRef.current = active;
        },
        onSelect: () => onOpenNebula(spec.id),
      }}
    >
      <planeGeometry args={[1, 1, 1, 1]} />
    </mesh>
  );
}

/** Stage 3: Curved 3D gallery displaying all 8 real NASA/ESA/Hubble/JWST nebulae in depth space. */
function ShowcaseNebulas({ onOpenNebula }: { onOpenNebula: (id: string) => void }) {
  const { size } = useThree();
  const isPortrait = size.width / Math.max(1, size.height) < 1.0;

  const layout = useMemo(
    () =>
      isPortrait
        ? [
            // Balanced 2-column vertical constellation on portrait mobile so all 8 stay fully unclipped
            { pos: [-5.6, 8.2, -129] as [number, number, number], rot: [0, 0.16, 0] as [number, number, number], scale: [9.4, 9.4] as [number, number] },
            { pos: [5.4, 5.2, -131] as [number, number, number], rot: [0, -0.14, 0] as [number, number, number], scale: [9.6, 9.6] as [number, number] },
            { pos: [-5.2, 2.0, -134] as [number, number, number], rot: [0, 0.14, 0] as [number, number, number], scale: [10.0, 7.2] as [number, number] },
            { pos: [5.8, -1.2, -136] as [number, number, number], rot: [0, -0.16, 0] as [number, number, number], scale: [8.8, 8.8] as [number, number] },
            { pos: [-5.4, -4.4, -138] as [number, number, number], rot: [0, 0.15, 0] as [number, number, number], scale: [8.8, 8.8] as [number, number] },
            { pos: [5.2, -7.2, -141] as [number, number, number], rot: [0, -0.14, 0] as [number, number, number], scale: [8.8, 8.8] as [number, number] },
            { pos: [-4.4, -10.2, -144] as [number, number, number], rot: [0, 0.12, 0] as [number, number, number], scale: [8.6, 8.6] as [number, number] },
            { pos: [4.6, -12.6, -146] as [number, number, number], rot: [0, -0.12, 0] as [number, number, number], scale: [9.4, 7.8] as [number, number] },
          ]
        : [
            // Exact original desktop layout
            { pos: [-11.5, 2.4, -128] as [number, number, number], rot: [0, 0.28, 0] as [number, number, number], scale: [9.5, 9.5] as [number, number] },
            { pos: [-3.4, -1.5, -133] as [number, number, number], rot: [0, 0.1, 0] as [number, number, number], scale: [10.4, 10.4] as [number, number] },
            { pos: [6.4, 2.2, -131] as [number, number, number], rot: [0, -0.18, 0] as [number, number, number], scale: [10.8, 7.6] as [number, number] },
            { pos: [14.2, -2.0, -136] as [number, number, number], rot: [0, -0.32, 0] as [number, number, number], scale: [8.8, 8.8] as [number, number] },
            { pos: [-9.2, -3.2, -139] as [number, number, number], rot: [0, 0.22, 0] as [number, number, number], scale: [8.4, 8.4] as [number, number] },
            { pos: [0.6, 3.8, -142] as [number, number, number], rot: [0, -0.02, 0] as [number, number, number], scale: [8.6, 8.6] as [number, number] },
            { pos: [10.5, 3.2, -145] as [number, number, number], rot: [0, -0.25, 0] as [number, number, number], scale: [8.6, 8.6] as [number, number] },
            { pos: [-1.8, -3.4, -148] as [number, number, number], rot: [0, 0.08, 0] as [number, number, number], scale: [9.8, 8.0] as [number, number] },
          ],
    [isPortrait],
  );

  return (
    <group>
      {NEBULA_CATALOG.slice(0, 8).map((spec, idx) => (
        <NebulaGalleryPlate
          key={spec.id}
          spec={spec}
          position={layout[idx].pos}
          rotation={layout[idx].rot}
          scale={layout[idx].scale}
          onOpenNebula={onOpenNebula}
        />
      ))}
    </group>
  );
}

/** Stage 4: Scientifically inspired barred-spiral Milky Way galaxy centered at [0, -1.2, -208]. */
function ShowcaseMilkyWay({
  starBudget,
  onOpenMilkyWay,
}: {
  starBudget: number;
  onOpenMilkyWay: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const { geo, mat, hiiGeo, hiiMat } = useMemo(() => {
    const count = Math.min(14000, Math.max(5500, Math.floor(starBudget * 1.9)));
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const cCore = new THREE.Color('#FFF0C9');
    const cBar = new THREE.Color('#FFB347');
    const cArmBlue = new THREE.Color('#5AC8FF');
    const cArmViolet = new THREE.Color('#8057FF');
    const cOuter = new THREE.Color('#3C6CE6');
    const tmp = new THREE.Color();

    const arms = 4;
    const barAngle = 0.46; // ~27° tilt
    for (let i = 0; i < count; i++) {
      const r1 = seeded(i * 1.13 + 7);
      const r2 = seeded(i * 2.41 + 13);
      const r3 = seeded(i * 3.79 + 19);
      const r4 = seeded(i * 5.23 + 29);

      let x = 0;
      let y = 0;
      let z = 0;

      if (r4 < 0.20) {
        // Central triaxial bulge & elongated galactic bar
        const rad = Math.pow(r1, 1.55) * 6.8;
        const th = r2 * Math.PI * 2;
        const bx = Math.cos(th) * rad * 1.85;
        const bz = Math.sin(th) * rad * 0.58;
        x = bx * Math.cos(barAngle) - bz * Math.sin(barAngle);
        z = bx * Math.sin(barAngle) + bz * Math.cos(barAngle);
        y = (r3 - 0.5) * (2.6 / (1 + rad * 0.35));
        tmp.copy(cCore).lerp(cBar, Math.min(1, rad / 5.5));
      } else {
        // 4 logarithmic spiral arms (Scutum–Centaurus, Perseus, Sagittarius, Norma–Outer)
        const armIdx = Math.floor(r4 * arms * 10) % arms;
        const radius = 3.2 + Math.pow(r1, 0.88) * 26.0;
        const spin = radius * 0.23;
        const baseAngle = (armIdx / arms) * Math.PI * 2;
        const scatter = (r2 - 0.5) * (0.48 + radius * 0.015) * (seeded(i * 9.1) < 0.65 ? 0.55 : 1.5);
        const angle = baseAngle + spin + scatter;

        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;
        y = (r3 - 0.5) * (0.95 + Math.exp(-radius * 0.08) * 1.6);

        const normR = Math.min(1, (radius - 3.2) / 26.0);
        tmp.copy(cBar).lerp(cArmBlue, Math.min(1, normR * 1.4));
        if (normR > 0.42) tmp.lerp(cArmViolet, (normR - 0.42) * 0.65);
        if (normR > 0.72) tmp.lerp(cOuter, (normR - 0.72) * 0.9);
      }

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      const bright = 0.58 + seeded(i * 11.7) * 0.42;
      colors[i * 3] = tmp.r * bright;
      colors[i * 3 + 1] = tmp.g * bright;
      colors[i * 3 + 2] = tmp.b * bright;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const starMat = new THREE.PointsMaterial({
      size: 0.34,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    // Magenta/cyan H II star-forming knots along spiral arms
    const hCount = 260;
    const hPos = new Float32Array(hCount * 3);
    const hCol = new Float32Array(hCount * 3);
    const pink = new THREE.Color('#EC4899');
    const cyan = new THREE.Color('#39CFFF');
    for (let i = 0; i < hCount; i++) {
      const arm = i % arms;
      const rad = 6.5 + seeded(i * 4.3 + 2) * 20.0;
      const ang = (arm / arms) * Math.PI * 2 + rad * 0.23 + (seeded(i * 8.1) - 0.5) * 0.3;
      hPos[i * 3] = Math.cos(ang) * rad;
      hPos[i * 3 + 1] = (seeded(i * 6.9) - 0.5) * 0.55;
      hPos[i * 3 + 2] = Math.sin(ang) * rad;
      const c = i % 3 === 0 ? cyan : pink;
      hCol[i * 3] = c.r;
      hCol[i * 3 + 1] = c.g;
      hCol[i * 3 + 2] = c.b;
    }
    const knotGeo = new THREE.BufferGeometry();
    knotGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
    knotGeo.setAttribute('color', new THREE.BufferAttribute(hCol, 3));
    const knotMat = new THREE.PointsMaterial({
      size: 1.55,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    return { geo: starGeo, mat: starMat, hiiGeo: knotGeo, hiiMat: knotMat };
  }, [starBudget, glowTex]);

  useEffect(() => {
    return () => {
      geo.dispose();
      mat.dispose();
      hiiGeo.dispose();
      hiiMat.dispose();
    };
  }, [geo, mat, hiiGeo, hiiMat]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (groupRef.current) {
      groupRef.current.rotation.y += dt * 0.032;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[0, -1.2, -208]}
      rotation={[0.36, 0.18, -0.14]}
    >
      <mesh
        raycast={undefined}
        userData={{
          homeTarget: {
            id: 'milky-way',
            name: 'Milky Way Galaxy',
            subtitle: 'SBbc Barred Spiral · Open 3D Map',
            accentColor: '#FFD166',
            kind: 'galaxy',
          } as HomeTargetMeta,
          onSelect: () => onOpenMilkyWay(),
        }}
      >
        <cylinderGeometry args={[28, 28, 3.2, 24]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      <points geometry={geo} material={mat} raycast={noopRaycast} />
      <points geometry={hiiGeo} material={hiiMat} raycast={noopRaycast} />
      {/* Sagittarius A* luminous core halo */}
      <sprite scale={[10.5, 10.5, 1]} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#FFD166"
          transparent
          opacity={0.78}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[22.0, 22.0, 1]} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#A855F7"
          transparent
          opacity={0.28}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      {/* Orion Spur / Solar System Beacon */}
      <sprite position={[8.6, 0.18, 6.2]} scale={[1.8, 1.8, 1]} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#39CFFF"
          transparent
          opacity={0.92}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}

/** Stage 5: Interactive Sagittarius A* Supermassive Black Hole showcase centered near z = -280. */
function ShowcaseBlackHole({
  onSelectObject,
}: {
  onSelectObject: (id: string) => void;
}) {
  const { size, camera } = useThree();
  const isPortrait = size.width / Math.max(1, size.height) < 1.0;

  const rootRef = useRef<THREE.Group>(null);
  const billboardRef = useRef<THREE.Mesh>(null);
  const diskTiltRef = useRef<THREE.Group>(null);
  const swirlPointsRef = useRef<THREE.Points>(null);
  const sStarRefs = useRef<Array<THREE.Group | null>>([]);
  const hoveredRef = useRef(false);
  const hoverBoostRef = useRef(0);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  // Project's relativistic Sgr A* event horizon & lensing billboard shader
  const sgrAMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SGR_A_VERTEX,
        fragmentShader: SGR_A_FRAGMENT,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  // Project's Doppler-shifted swirling equatorial accretion disk shader
  const diskMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: accretionDiskVertexShader,
        fragmentShader: accretionDiskFragmentShader,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  // Spiraling ionized accretion plasma particles + orbiting high-velocity S-stars
  const { plasmaGeo, plasmaMat, sStars, orbitLines } = useMemo(() => {
    const pCount = 900;
    const pPos = new Float32Array(pCount * 3);
    const pCol = new Float32Array(pCount * 3);
    const cHot = new THREE.Color('#FFF0C9');
    const cAmber = new THREE.Color('#FFB347');
    const cViolet = new THREE.Color('#A855F7');
    const tmp = new THREE.Color();

    for (let i = 0; i < pCount; i++) {
      const u = seeded(i * 1.9 + 5.1);
      const v = seeded(i * 3.7 + 9.2);
      const w = seeded(i * 5.3 + 2.4);
      const rad = 1.85 + Math.pow(u, 0.85) * 5.1;
      const ang = v * Math.PI * 2;
      pPos[i * 3] = Math.cos(ang) * rad;
      pPos[i * 3 + 1] = Math.sin(ang) * rad;
      pPos[i * 3 + 2] = (w - 0.5) * (0.22 + rad * 0.04);
      const t = (rad - 1.85) / 5.1;
      tmp.copy(cHot).lerp(cAmber, Math.min(1, t * 1.4));
      if (t > 0.55) tmp.lerp(cViolet, (t - 0.55) * 0.8);
      const dim = 0.5 + w * 0.5;
      pCol[i * 3] = tmp.r * dim;
      pCol[i * 3 + 1] = tmp.g * dim;
      pCol[i * 3 + 2] = tmp.b * dim;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.22,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    // Illustrative S-star cluster orbits inspired by GRAVITY/Keck observations
    const stars = [
      { id: 'S2', a: 5.4, e: 0.52, speed: 0.62, tiltX: 0.52, tiltZ: 0.36, phase: 0.4, color: '#9BD7FF', size: 0.14 },
      { id: 'S62', a: 4.3, e: 0.45, speed: 0.88, tiltX: -0.68, tiltZ: 0.25, phase: 2.2, color: '#FFE4A6', size: 0.11 },
      { id: 'S4714', a: 6.4, e: 0.38, speed: 0.46, tiltX: 0.28, tiltZ: -0.74, phase: 4.1, color: '#C4B5FD', size: 0.12 },
      { id: 'S1', a: 7.2, e: 0.26, speed: 0.36, tiltX: -0.22, tiltZ: -0.45, phase: 5.3, color: '#7DE0FF', size: 0.10 },
    ];

    const lines = stars.map((st) => {
      const b = st.a * Math.sqrt(1 - st.e * st.e);
      const c = st.a * st.e;
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 96; k++) {
        const ang = (k / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(ang) * st.a - c, 0, Math.sin(ang) * b));
      }
      const lGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lMat = new THREE.LineBasicMaterial({
        color: st.color,
        transparent: true,
        opacity: 0.24,
      });
      return { id: st.id, line: new THREE.Line(lGeo, lMat), geo: lGeo, mat: lMat };
    });

    return { plasmaGeo: geo, plasmaMat: mat, sStars: stars, orbitLines: lines };
  }, [glowTex]);

  useEffect(() => {
    return () => {
      sgrAMat.dispose();
      diskMat.dispose();
      plasmaGeo.dispose();
      plasmaMat.dispose();
      orbitLines.forEach((o) => {
        o.geo.dispose();
        o.mat.dispose();
      });
    };
  }, [sgrAMat, diskMat, plasmaGeo, plasmaMat, orbitLines]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const ptr = getHomePointer();

    hoverBoostRef.current = THREE.MathUtils.damp(
      hoverBoostRef.current,
      hoveredRef.current ? 1 : 0,
      5.0,
      dt,
    );

    const speedBoost = 1 + hoverBoostRef.current * 0.45;
    sgrAMat.uniforms.uTime.value += dt * speedBoost;
    diskMat.uniforms.uTime.value += dt * speedBoost;

    if (diskTiltRef.current) {
      if (diskTiltRef.current.rotation.order !== 'ZXY') {
        diskTiltRef.current.rotation.order = 'ZXY';
      }
      const targetTiltX = Math.PI * 0.435 - ptr.y * (isPortrait ? 0.04 : 0.11);
      const targetTiltZ = -0.14 + ptr.x * (isPortrait ? 0.04 : 0.12);
      diskTiltRef.current.rotation.x = THREE.MathUtils.damp(diskTiltRef.current.rotation.x, targetTiltX, 3.2, dt);
      diskTiltRef.current.rotation.z = THREE.MathUtils.damp(diskTiltRef.current.rotation.z, targetTiltZ, 3.2, dt);
    }

    if (billboardRef.current) {
      billboardRef.current.quaternion.copy(camera.quaternion);
      // Match billboard roll to 3D accretion disk tilt so lensed arches and equatorial disk align seamlessly
      if (diskTiltRef.current) {
        billboardRef.current.rotateZ(diskTiltRef.current.rotation.z);
      }
      const pulse = 1 + Math.sin(t * 1.4) * 0.015 + hoverBoostRef.current * 0.06;
      billboardRef.current.scale.set(pulse, pulse, 1);
    }

    if (swirlPointsRef.current) {
      swirlPointsRef.current.rotation.z += dt * (0.18 + hoverBoostRef.current * 0.14);
    }

    sStars.forEach((st, i) => {
      const grp = sStarRefs.current[i];
      if (!grp) return;
      const b = st.a * Math.sqrt(1 - st.e * st.e);
      const c = st.a * st.e;
      const ang = t * st.speed + st.phase;
      grp.position.set(Math.cos(ang) * st.a - c, 0, Math.sin(ang) * b);
    });
  });

  // Desktop sits prominently on the right third beside copy; portrait frames larger & dead-center in upper sky
  const pos: [number, number, number] = isPortrait ? [0.0, 3.9, -280] : [5.8, -0.05, -280];
  const scale = isPortrait ? 0.98 : 1.24;

  return (
    <group ref={rootRef} position={pos} scale={scale}>
      {/* Interactive invisible click/hover sphere covering the event horizon + inner disk */}
      <mesh
        userData={{
          homeTarget: {
            id: 'sgr-a-star',
            name: 'Sagittarius A*',
            subtitle: 'Supermassive Black Hole · ~4.3M M☉',
            accentColor: '#FFB347',
            kind: 'galaxy',
          } as HomeTargetMeta,
          onHover: (active: boolean) => {
            hoveredRef.current = active;
          },
          onSelect: () => onSelectObject('sgr-a-star'),
        }}
      >
        <sphereGeometry args={[4.4, 24, 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Main relativistic billboard: pitch-black shadow + razor photon ring + lensed arches */}
      <mesh ref={billboardRef} material={sgrAMat} renderOrder={4} raycast={noopRaycast}>
        <planeGeometry args={[10.4, 10.4]} />
      </mesh>

      {/* 3D perspective Doppler-shifted accretion disk + spiraling plasma particles */}
      <group ref={diskTiltRef} rotation={[Math.PI * 0.435, 0, -0.14]}>
        <mesh material={diskMat} renderOrder={3} raycast={noopRaycast}>
          <planeGeometry args={[13.8, 13.8]} />
        </mesh>
        <points ref={swirlPointsRef} geometry={plasmaGeo} material={plasmaMat} renderOrder={2} raycast={noopRaycast} />
      </group>

      {/* Inclined fast-moving S-star orbits around the Galactic Centre singularity */}
      {sStars.map((st, idx) => (
        <group key={st.id} rotation={[st.tiltX, 0, st.tiltZ]}>
          <primitive object={orbitLines[idx].line} raycast={noopRaycast} />
          <group
            ref={(el) => {
              sStarRefs.current[idx] = el;
            }}
          >
            <mesh raycast={noopRaycast}>
              <sphereGeometry args={[st.size, 14, 14]} />
              <meshBasicMaterial color={st.color} />
            </mesh>
            <sprite scale={[st.size * 7.5, st.size * 7.5, 1]} raycast={noopRaycast}>
              <spriteMaterial
                map={glowTex}
                color={st.color}
                transparent
                opacity={0.78}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
          </group>
        </group>
      ))}

      {/* Soft outer amber-violet relativistic corona */}
      <sprite scale={[18.5, 18.5, 1]} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#FF9B52"
          transparent
          opacity={0.22}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[24.0, 24.0, 1]} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#8057FF"
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}

/**
 * Full-screen interactive 6-stage 3D cinematic landing scene driven by native scroll
 * progress + damped mouse parallax + cursor-responsive lighting.
 */
export function HomeHeroScene({ qualityProfile }: HomeHeroSceneProps) {
  const { camera, gl, scene } = useThree();
  const cursorLightRef = useRef<THREE.PointLight>(null);
  const rootGroupRef = useRef<THREE.Group>(null);
  const stage1Ref = useRef<THREE.Group>(null);
  const stage2Ref = useRef<THREE.Group>(null);
  const stage3Ref = useRef<THREE.Group>(null);
  const stage4Ref = useRef<THREE.Group>(null);
  const stage5Ref = useRef<THREE.Group>(null);
  const targetsRef = useRef<THREE.Object3D[]>([]);
  const visibleTargetsRef = useRef<THREE.Object3D[]>([]);
  const activeHoverMeshRef = useRef<THREE.Object3D | null>(null);

  const setHomeSelectedObjectId = useOrbitalStore((s) => s.setHomeSelectedObjectId);
  const setActiveNebula = useOrbitalStore((s) => s.setActiveNebula);
  const setMode = useOrbitalStore((s) => s.setMode);
  const introVisible = useOrbitalStore((s) => s.introVisible);

  // Mount only Stage 1 sky + stars on frame 0 during intro, then HeroPlanet 2 RAFs later so shader compiles never cluster
  const [heroPlanetReady, setHeroPlanetReady] = useState(
    () => !useOrbitalStore.getState().introVisible || getHomeScrollProgress() > 0.04,
  );
  const [mountedStage, setMountedStage] = useState(() =>
    getHomeScrollProgress() > 0.04 ? 5 : 1,
  );
  const forcedAllStagesRef = useRef(mountedStage >= 5);

  const isMobile = useMemo(() => isMobileViewport(), []);
  const anisotropy = useMemo(
    () => (isMobile ? 1 : Math.min(8, gl.capabilities.getMaxAnisotropy())),
    [gl, isMobile],
  );
  const earthTexSize = 512;

  useEffect(() => {
    if (heroPlanetReady) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => setHeroPlanetReady(true));
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [heroPlanetReady]);

  // Progressively mount Stages 2 → 5 in tiny idle slices after the intro finishes
  useEffect(() => {
    if (introVisible || mountedStage >= 5) return;
    const timer = window.setTimeout(() => {
      setMountedStage((prev) => Math.min(5, prev + 1));
    }, 160);
    return () => window.clearTimeout(timer);
  }, [introVisible, mountedStage]);

  // Refresh cached raycast target list whenever a new stage mounts
  useEffect(() => {
    const startP = getHomeScrollProgress();
    if (stage1Ref.current) stage1Ref.current.visible = startP < 0.22;
    if (stage2Ref.current) stage2Ref.current.visible = startP > 0.08 && startP < 0.44;
    if (stage3Ref.current) stage3Ref.current.visible = startP > 0.26 && startP < 0.64;
    if (stage4Ref.current) stage4Ref.current.visible = startP > 0.46 && startP < 0.86;
    if (stage5Ref.current) stage5Ref.current.visible = startP > 0.66;

    const cachedTargets: THREE.Object3D[] = [];
    if (rootGroupRef.current) {
      rootGroupRef.current.traverse((obj) => {
        if (obj.userData?.homeTarget) cachedTargets.push(obj);
      });
    }
    targetsRef.current = cachedTargets;
  }, [mountedStage, heroPlanetReady]);

  useEffect(() => {
    const startP = getHomeScrollProgress();

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const startFov = sampleCameraKeyframe(startP, aspect);
    camera.position.copy(_camGoalPos);
    _currentLook.copy(_camGoalLook);
    camera.lookAt(_currentLook);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = startFov;
      camera.near = 0.1;
      camera.far = 900;
      camera.updateProjectionMatrix();
    }

    const isDomInteractive = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(
        target.closest('header, button, a, input, select, aside, [data-home-ui="true"]'),
      );
    };

    const isObjectVisible = (obj: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    };

    const pickTarget = (clientX: number, clientY: number): THREE.Object3D | null => {
      const cached = targetsRef.current;
      if (cached.length === 0) return null;
      _ndc.x = (clientX / window.innerWidth) * 2 - 1;
      _ndc.y = -(clientY / window.innerHeight) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);
      const visibleTargets = visibleTargetsRef.current;
      visibleTargets.length = 0;
      for (let i = 0; i < cached.length; i++) {
        const obj = cached[i];
        if (isObjectVisible(obj)) visibleTargets.push(obj);
      }
      if (visibleTargets.length === 0) return null;
      const hits = _raycaster.intersectObjects(visibleTargets, false);
      return hits.length > 0 ? hits[0].object : null;
    };

    let lastPickTime = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (useOrbitalStore.getState().mode !== 'home') return;
      if (isDomInteractive(e.target)) {
        if (activeHoverMeshRef.current) {
          activeHoverMeshRef.current.userData?.onHover?.(false);
          activeHoverMeshRef.current = null;
          setHomeHoverInfo(null);
          document.body.style.cursor = '';
        }
        return;
      }
      const now = performance.now();
      if (now - lastPickTime < 34) return;
      lastPickTime = now;

      const hit = pickTarget(e.clientX, e.clientY);
      if (hit !== activeHoverMeshRef.current) {
        activeHoverMeshRef.current?.userData?.onHover?.(false);
        activeHoverMeshRef.current = hit;
        if (hit) {
          hit.userData?.onHover?.(true);
          setHomeHoverInfo(hit.userData.homeTarget as HomeTargetMeta);
          document.body.style.cursor = 'pointer';
        } else {
          setHomeHoverInfo(null);
          document.body.style.cursor = '';
        }
      }
    };

    const onClick = (e: MouseEvent) => {
      if (useOrbitalStore.getState().mode !== 'home') return;
      if (useOrbitalStore.getState().introVisible || useOrbitalStore.getState().activePanel !== 'none') return;
      if (isDomInteractive(e.target)) return;
      const hit = pickTarget(e.clientX, e.clientY);
      if (hit?.userData?.onSelect) {
        playSubtleTone(560, 0.07);
        hit.userData.onSelect();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('click', onClick);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('click', onClick);
      document.body.style.cursor = '';
      setHomeHoverInfo(null);
    };
  }, [camera, scene]);

  useFrame(({ size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = getHomeScrollProgress();
    if (p > 0.04 && !forcedAllStagesRef.current) {
      forcedAllStagesRef.current = true;
      setMountedStage(5);
    }
    if (stage1Ref.current) stage1Ref.current.visible = p < 0.22;
    if (stage2Ref.current) stage2Ref.current.visible = p > 0.08 && p < 0.44;
    if (stage3Ref.current) stage3Ref.current.visible = p > 0.26 && p < 0.64;
    if (stage4Ref.current) stage4Ref.current.visible = p > 0.46 && p < 0.86;
    if (stage5Ref.current) stage5Ref.current.visible = p > 0.66;
    const ptr = getHomePointer();
    const aspect = size.width / Math.max(1, size.height);
    const isPortrait = aspect < 1.0;

    const targetFov = sampleCameraKeyframe(p, aspect);

    // Smooth parallax offset scaled gently so scene feels alive without shaking
    // Reduced slightly on narrow portrait devices so touch-less drift never pushes planets near edges
    const parScale = (p < 0.25 ? 1.0 : 0.72) * (isPortrait ? 0.35 : 1.0);
    const goalX = _camGoalPos.x + ptr.x * 1.15 * parScale;
    const goalY = _camGoalPos.y - ptr.y * 0.72 * parScale;
    const goalZ = _camGoalPos.z;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, goalX, 4.2, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, goalY, 4.2, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, goalZ, 4.2, dt);

    const lookX = _camGoalLook.x + ptr.x * 0.45 * (isPortrait ? 0.3 : 1.0);
    const lookY = _camGoalLook.y - ptr.y * 0.28 * (isPortrait ? 0.3 : 1.0);
    _currentLook.x = THREE.MathUtils.damp(_currentLook.x, lookX, 4.6, dt);
    _currentLook.y = THREE.MathUtils.damp(_currentLook.y, lookY, 4.6, dt);
    _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _camGoalLook.z, 4.6, dt);
    camera.lookAt(_currentLook);

    if (camera instanceof THREE.PerspectiveCamera) {
      const nextFov = THREE.MathUtils.damp(camera.fov, targetFov, 4.0, dt);
      if (Math.abs(nextFov - camera.fov) > 0.01) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }

    if (cursorLightRef.current) {
      _planetWorldPos.set(
        camera.position.x + ptr.x * 6.5,
        camera.position.y - ptr.y * 4.5,
        camera.position.z - 8.5,
      );
      cursorLightRef.current.position.lerp(_planetWorldPos, Math.min(1, dt * 6));
    }
  });

  const handleSelectObject = (id: string) => {
    setHomeSelectedObjectId(id);
  };

  return (
    <group ref={rootGroupRef}>
      <DeepSpaceSky />
      <ambientLight intensity={0.14} color="#5D7EB8" />
      <hemisphereLight args={['#4D8DFF', '#0B0F26', 0.34]} />

      {/* Warm Sunlight Key illuminating the hero Earth terminator */}
      <directionalLight position={[-18, 7, 12]} intensity={3.2} color="#FFF3DC" />
      {/* Cool violet nebula rim light */}
      <directionalLight position={[14, -6, -12]} intensity={0.72} color="#8057FF" />
      {/* Cursor-responsive cyan accent light */}
      <pointLight ref={cursorLightRef} intensity={16} distance={28} decay={2} color="#39CFFF" />

      <Starfield count={Math.min(4800, qualityProfile.starCount)} spread={360} galacticBand />
      {!introVisible && (
        <>
          <InteractiveCosmicDust count={Math.min(1100, Math.max(260, qualityProfile.dustCount))} />
          <AtmosphericBackdrops />
        </>
      )}

      {/* Stage 1: Hero Earth & Moon (mounted once pre-cached textures are warm) */}
      <group ref={stage1Ref}>
        {heroPlanetReady && (
          <HeroPlanet
            anisotropy={anisotropy}
            texSize={earthTexSize}
            segments={Math.max(48, qualityProfile.sphereSegments)}
            onSelectObject={handleSelectObject}
          />
        )}
      </group>

      {/* Stage 2: Solar System (Mercury → Neptune) */}
      {mountedStage >= 2 && (
        <group ref={stage2Ref}>
          <ShowcaseSolarSystem anisotropy={anisotropy} onSelectObject={handleSelectObject} />
        </group>
      )}

      {/* Stage 3: Deep-Space Nebulas (all 8 real observatory photographs) */}
      {mountedStage >= 3 && (
        <group ref={stage3Ref}>
          <ShowcaseNebulas onOpenNebula={(id) => setActiveNebula(id)} />
        </group>
      )}

      {/* Stage 4: Milky Way Barred-Spiral Galaxy */}
      {mountedStage >= 4 && (
        <group ref={stage4Ref}>
          <ShowcaseMilkyWay
            starBudget={qualityProfile.starCount}
            onOpenMilkyWay={() => setMode('milky-way')}
          />
        </group>
      )}

      {/* Stage 5: Sagittarius A* Supermassive Black Hole */}
      {mountedStage >= 5 && (
        <group ref={stage5Ref}>
          <ShowcaseBlackHole onSelectObject={handleSelectObject} />
        </group>
      )}
    </group>
  );
}
