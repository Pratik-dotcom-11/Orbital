import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { MILKY_WAY_REGIONS } from '@/src/data/galaxyData';
import { getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import { getNebulaNoiseTexture } from '@/src/nebulae/nebulaEngine';
import {
  GALAXY_STAR_VERTEX,
  GALAXY_STAR_FRAGMENT,
  GALAXY_CLOUD_VERTEX,
  GALAXY_CLOUD_FRAGMENT,
  SGR_A_VERTEX,
  SGR_A_FRAGMENT,
} from '@/src/milkyway/milkyWayShaders';
import { Starfield } from '@/src/objects/Starfield';
import { DeepSpaceSky } from '@/src/objects/DeepSpaceSky';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import type { getQualitySettings } from '@/src/utils/webgl';

const noopRaycast = () => null;

const _invMat = new THREE.Matrix4();
const _camLocal = new THREE.Vector3();

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Soft radial nebular glow fragment paired with GALAXY_STAR_VERTEX so H II knots
// obey the exact same differential galactic rotation curve as stars and clouds.
const GALAXY_HII_FRAGMENT = /* glsl */ `
  precision mediump float;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    float glow = exp(-d * d * 10.5);
    float core = exp(-d * d * 32.0) * 0.45;
    float alpha = clamp((glow * 0.55 + core * 0.35) * vAlpha, 0.0, 0.65);
    gl_FragColor = vec4(vColor * (0.75 + core), alpha);
  }
`;

interface MilkyWaySceneProps {
  qualityProfile: ReturnType<typeof getQualitySettings>;
}

/**
 * Large-scale scientific 3D reconstruction of the Milky Way barred spiral galaxy (SBbc).
 *
 * Includes:
 * - Elongated central galactic bar (~27 deg tilt) and triaxial Population II bulge
 * - Four logarithmic spiral arms (Scutum-Centaurus, Perseus, Sagittarius, Norma-Outer)
 *   modeled as a scientific reconstruction rather than a directly photographed map
 * - Local Orion-Cygnus Spur hosting the clickable Solar System beacon (~26,700 ly from core)
 * - Spherical stellar halo with ~34 compact golden globular clusters
 * - Ray-marched 3D volumetric interstellar clouds & dark leading-edge dust lanes
 * - Flat differential galactic rotation curve (driven by total galactic potential)
 * - Sagittarius A* supermassive black hole with illustrative Doppler-beamed accretion disk
 *   and gravitationally lensed arches at the exact dynamical centre (0, 0, 0)
 */
export function MilkyWayScene({ qualityProfile }: MilkyWaySceneProps) {
  const activeRegionId = useOrbitalStore((s) => s.activeMilkyWayRegionId);
  const setActiveRegion = useOrbitalStore((s) => s.setActiveMilkyWayRegion);
  const showLabels = useOrbitalStore((s) => s.showLabels);
  const { gl } = useThree();

  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const cloudMeshRef = useRef<THREE.Mesh>(null);
  const sgrAMeshRef = useRef<THREE.Mesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const simTimeRef = useRef(0);
  const reducedMotionRef = useRef(false);

  // Shared GPU texture caches (do NOT dispose these locally!)
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const noiseTex = useMemo(() => getNebulaNoiseTexture(), []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.style.cursor = hoveredId ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredId]);

  const cloudSteps =
    qualityProfile.parallaxSteps >= 8
      ? 26
      : qualityProfile.parallaxSteps >= 6
        ? 22
        : qualityProfile.parallaxSteps >= 4
          ? 16
          : 12;

  const {
    starGeo,
    starMat,
    hiiGeo,
    hiiMat,
    globGeo,
    globMat,
    cloudGeo,
    cloudMat,
    sgrAGeo,
    sgrAMat,
  } = useMemo(() => {
    const pixelRatio = Math.min(gl.getPixelRatio(), 2);
    const branches = 4; // Scutum-Centaurus, Perseus, Sagittarius, Norma-Outer
    const maxR = 45;

    // -----------------------------------------------------------------------
    // 1. MULTI-POPULATION GPU STARFIELD
    // -----------------------------------------------------------------------
    const count = Math.max(16000, Math.min(48000, Math.floor(qualityProfile.starCount * 5.2)));
    const positions = new Float32Array(count * 3);
    const aRadius = new Float32Array(count);
    const aBaseAngle = new Float32Array(count);
    const aHeight = new Float32Array(count);
    const aSize = new Float32Array(count);
    const aBrightness = new Float32Array(count);
    const aPhase = new Float32Array(count);
    const aEcc = new Float32Array(count);
    const aPopKind = new Float32Array(count);
    const aColor = new Float32Array(count * 3);

    const coreHot = new THREE.Color('#FFF4D6');
    const barGold = new THREE.Color('#FFD166');
    const giantOrange = new THREE.Color('#FFB347');
    const obBlue = new THREE.Color('#7BD8FF');
    const youngWhite = new THREE.Color('#EAF2FF');
    const midWarm = new THREE.Color('#FFE8BA');
    const armViolet = new THREE.Color('#A855F7');
    const outerCool = new THREE.Color('#4E86FF');
    const haloPale = new THREE.Color('#DFCEB8');
    const tmp = new THREE.Color();

    const barCount = Math.floor(count * 0.16);
    const haloStart = Math.floor(count * 0.90);
    const spurStart = Math.floor(count * 0.84);
    const barTilt = 0.47;
    const cBar = Math.cos(barTilt);
    const sBar = Math.sin(barTilt);

    for (let i = 0; i < count; i++) {
      const r1 = seeded(i * 1.13 + 1);
      const r2 = seeded(i * 2.39 + 7);
      const r3 = seeded(i * 3.77 + 13);
      const r4 = seeded(i * 5.91 + 19);
      const r5 = seeded(i * 7.13 + 29);
      const r6 = seeded(i * 9.31 + 41);
      const r7 = seeded(i * 11.47 + 53);

      const i3 = i * 3;
      aPhase[i] = r6 * 6.283185;

      if (i < barCount) {
        // Central elongated galactic bar & triaxial bulge (aPopKind = 1)
        const bx = (r1 - 0.5) * 20.0 * Math.pow(r2, 0.58);
        const bz = (r3 - 0.5) * 7.2 * Math.pow(r4, 0.62);
        const distSq = (bx * bx) / 56.0 + (bz * bz) / 14.0;
        const bulgeH = 3.8 * Math.exp(-distSq * 0.85) + 0.55;
        const by = (r5 - 0.5) * 2.0 * bulgeH * Math.pow(r7, 0.55);

        // Store unrotated local bar coordinates in `position` for GPU bar rotation
        positions[i3] = bx;
        positions[i3 + 1] = by;
        positions[i3 + 2] = bz;

        // Keep modest clearing right inside Sgr A* shadow zone so core stays legible
        const bRad = Math.max(0.85, Math.hypot(bx, bz));
        aRadius[i] = bRad;
        aBaseAngle[i] = Math.atan2(bz, bx);
        aHeight[i] = by;
        aEcc[i] = 0.08;
        aPopKind[i] = 1.0;

        // Warm Population II giant palette
        const radialT = Math.min(1, Math.hypot(bx / 10, bz / 3.8));
        if (r6 > 0.86) {
          tmp.copy(giantOrange).lerp(barGold, r7);
        } else {
          tmp.copy(coreHot).lerp(barGold, radialT * 0.85 + r7 * 0.15);
        }

        const isBrightGiant = r7 > 0.965;
        aSize[i] = isBrightGiant ? 0.55 + r6 * 0.42 : 0.19 + r2 * 0.28;
        aBrightness[i] = isBrightGiant
          ? 0.88 + r5 * 0.12
          : (0.42 + r4 * 0.48) * (0.68 + 0.32 * (1 - radialT));

        aColor[i3] = tmp.r;
        aColor[i3 + 1] = tmp.g;
        aColor[i3 + 2] = tmp.b;
      } else if (i >= haloStart) {
        // Spherical ancient stellar halo (aPopKind = 2)
        const rad = 7.5 + Math.pow(r1, 0.78) * 44.0;
        const theta = r2 * Math.PI * 2;
        const phi = Math.acos(2 * r3 - 1);
        const h = rad * Math.cos(phi) * 0.56;
        const cylR = Math.max(2.5, rad * Math.sin(phi));

        positions[i3] = Math.cos(theta) * cylR;
        positions[i3 + 1] = h;
        positions[i3 + 2] = Math.sin(theta) * cylR;

        aRadius[i] = cylR;
        aBaseAngle[i] = theta;
        aHeight[i] = h;
        aEcc[i] = 0.25;
        aPopKind[i] = 2.0;

        tmp.copy(haloPale).lerp(r4 > 0.5 ? midWarm : outerCool, r5 * 0.45);
        aSize[i] = 0.16 + r6 * 0.26;
        aBrightness[i] = 0.24 + r7 * 0.36;

        aColor[i3] = tmp.r;
        aColor[i3 + 1] = tmp.g;
        aColor[i3 + 2] = tmp.b;
      } else {
        // Logarithmic 4-arm spiral disk + Local Orion-Cygnus Spur (aPopKind = 0)
        const isSpur = i >= spurStart;
        const armIdx = i % branches;
        // Primary arms (Scutum-Centaurus=0, Perseus=2) slightly denser/longer
        const isPrimary = armIdx % 2 === 0;
        const armReach = isPrimary ? 1.0 : 0.93;

        let radius: number;
        let baseAngle: number;
        let scatter: number;

        if (isSpur) {
          // Local Orion-Cygnus Spur sweeping past Solar System location [0, 0.25, 19.2]
          radius = 14.5 + r1 * 10.5;
          baseAngle = Math.PI * 0.5 + (radius - 19.2) * 0.09;
          scatter = 1.65;
        } else {
          // Exact logarithmic spiral equation matching GALAXY_CLOUD_FRAGMENT!
          radius = 3.6 + Math.pow(r1, 0.88) * (maxR - 3.6) * armReach;
          baseAngle =
            (armIdx / branches) * Math.PI * 2 +
            Math.log(radius * 0.35 + 1.0) * 1.95;
          // Tight young core ridge + soft feathered inter-arm disk stars
          const isInterArm = r7 > 0.82;
          scatter = isInterArm
            ? 4.6 + (radius / maxR) * 6.5
            : (isPrimary ? 1.15 : 1.45) + (radius / maxR) * 3.9;
        }

        const gaussOffset = (r2 - 0.5) * 2.0 * Math.pow(r4, 1.35) * scatter;
        const angJitter = gaussOffset / Math.max(3.5, radius);
        const finalAng = baseAngle + angJitter;

        // Subtle radial puff so arms have rich layered width
        const radPuff = (r6 - 0.5) * (isSpur ? 1.6 : 0.9 + (radius / maxR) * 2.4);
        const finalR = Math.max(2.6, radius + radPuff);

        // Young OB stars sit tight in the thin disk; older stars populate thicker envelope
        const isYoungOB = !isSpur ? r7 < 0.34 : r7 < 0.42;
        const diskScaleH = isYoungOB
          ? 0.48 + Math.exp(-finalR * 0.14) * 1.1
          : 1.15 + Math.exp(-finalR * 0.11) * 2.25;
        const h = (r3 - 0.5) * 2.0 * diskScaleH * Math.pow(r5, 0.65);

        positions[i3] = Math.cos(finalAng) * finalR;
        positions[i3 + 1] = h;
        positions[i3 + 2] = Math.sin(finalAng) * finalR;

        aRadius[i] = finalR;
        aBaseAngle[i] = finalAng;
        aHeight[i] = h;
        aEcc[i] = 0.08 + r4 * 0.24;
        aPopKind[i] = 0.0;

        // Physically grounded blackbody color temperature distribution
        const t = Math.min(1, finalR / maxR);
        if (isYoungOB) {
          tmp.copy(obBlue).lerp(youngWhite, r4 * 0.7);
        } else if (t < 0.26) {
          tmp.copy(coreHot).lerp(midWarm, t / 0.26);
        } else if (t < 0.62) {
          tmp.copy(midWarm).lerp(r4 > 0.45 ? obBlue : armViolet, (t - 0.26) / 0.36);
        } else {
          tmp.copy(armViolet).lerp(outerCool, (t - 0.62) / 0.38);
        }

        const isBeacon = r6 > 0.978;
        aSize[i] = isBeacon ? 0.68 + r5 * 0.48 : isYoungOB ? 0.24 + r5 * 0.30 : 0.17 + r5 * 0.26;
        aBrightness[i] = isBeacon
          ? 0.92
          : (0.34 + r5 * 0.56) * (isPrimary || isSpur ? 1.0 : 0.88);

        aColor[i3] = tmp.r;
        aColor[i3 + 1] = tmp.g;
        aColor[i3 + 2] = tmp.b;
      }
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    sGeo.setAttribute('aRadius', new THREE.BufferAttribute(aRadius, 1));
    sGeo.setAttribute('aBaseAngle', new THREE.BufferAttribute(aBaseAngle, 1));
    sGeo.setAttribute('aHeight', new THREE.BufferAttribute(aHeight, 1));
    sGeo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
    sGeo.setAttribute('aBrightness', new THREE.BufferAttribute(aBrightness, 1));
    sGeo.setAttribute('aPhase', new THREE.BufferAttribute(aPhase, 1));
    sGeo.setAttribute('aEcc', new THREE.BufferAttribute(aEcc, 1));
    sGeo.setAttribute('aPopKind', new THREE.BufferAttribute(aPopKind, 1));
    sGeo.setAttribute('aColor', new THREE.BufferAttribute(aColor, 3));
    sGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 62);

    const sMat = new THREE.ShaderMaterial({
      vertexShader: GALAXY_STAR_VERTEX,
      fragmentShader: GALAXY_STAR_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // -----------------------------------------------------------------------
    // 2. IONIZED H II STAR-FORMING KNOTS (differential rotation aligned!)
    // -----------------------------------------------------------------------
    const hiiCount = 220;
    const hPos = new Float32Array(hiiCount * 3);
    const hRad = new Float32Array(hiiCount);
    const hAng = new Float32Array(hiiCount);
    const hHeight = new Float32Array(hiiCount);
    const hSize = new Float32Array(hiiCount);
    const hBright = new Float32Array(hiiCount);
    const hPhase = new Float32Array(hiiCount);
    const hEcc = new Float32Array(hiiCount);
    const hPop = new Float32Array(hiiCount);
    const hCol = new Float32Array(hiiCount * 3);

    const hRose = new THREE.Color('#EC4899');
    const hCyan = new THREE.Color('#39CFFF');
    const hGold = new THREE.Color('#FFB347');

    for (let i = 0; i < hiiCount; i++) {
      const a1 = seeded(i * 4.3 + 77);
      const a2 = seeded(i * 6.9 + 88);
      const a3 = seeded(i * 8.1 + 101);
      const a4 = seeded(i * 10.7 + 115);
      const isSpurKnot = i >= hiiCount - 16;

      let rad: number;
      let ang: number;
      if (isSpurKnot) {
        rad = 15.2 + a1 * 8.8;
        ang = Math.PI * 0.5 + (rad - 19.2) * 0.09 + (a2 - 0.5) * 0.14;
      } else {
        const armIdx = i % branches;
        rad = 6.5 + Math.pow(a1, 0.92) * 33.5;
        ang =
          (armIdx / branches) * Math.PI * 2 +
          Math.log(rad * 0.35 + 1.0) * 1.95 +
          (a2 - 0.5) * 0.18;
      }

      const hy = (a3 - 0.5) * 0.75;
      hPos[i * 3] = Math.cos(ang) * rad;
      hPos[i * 3 + 1] = hy;
      hPos[i * 3 + 2] = Math.sin(ang) * rad;

      hRad[i] = rad;
      hAng[i] = ang;
      hHeight[i] = hy;
      hSize[i] = 1.65 + a4 * 2.1;
      hBright[i] = 0.28 + a3 * 0.32;
      hPhase[i] = a4 * 6.283185;
      hEcc[i] = 0.04;
      hPop[i] = 0.0;

      const c = i % 5 === 0 ? hCyan : i % 7 === 0 ? hGold : hRose;
      hCol[i * 3] = c.r;
      hCol[i * 3 + 1] = c.g;
      hCol[i * 3 + 2] = c.b;
    }

    const hGeo = new THREE.BufferGeometry();
    hGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
    hGeo.setAttribute('aRadius', new THREE.BufferAttribute(hRad, 1));
    hGeo.setAttribute('aBaseAngle', new THREE.BufferAttribute(hAng, 1));
    hGeo.setAttribute('aHeight', new THREE.BufferAttribute(hHeight, 1));
    hGeo.setAttribute('aSize', new THREE.BufferAttribute(hSize, 1));
    hGeo.setAttribute('aBrightness', new THREE.BufferAttribute(hBright, 1));
    hGeo.setAttribute('aPhase', new THREE.BufferAttribute(hPhase, 1));
    hGeo.setAttribute('aEcc', new THREE.BufferAttribute(hEcc, 1));
    hGeo.setAttribute('aPopKind', new THREE.BufferAttribute(hPop, 1));
    hGeo.setAttribute('aColor', new THREE.BufferAttribute(hCol, 3));
    hGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 52);

    const hMat = new THREE.ShaderMaterial({
      vertexShader: GALAXY_STAR_VERTEX,
      fragmentShader: GALAXY_HII_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // -----------------------------------------------------------------------
    // 3. SPHERICAL GLOBULAR CLUSTER SYSTEM (~34 ancient clusters in the halo)
    // -----------------------------------------------------------------------
    const clusterCount = 34;
    const starsPerCluster = 16;
    const totalGlob = clusterCount * starsPerCluster;
    const gPos = new Float32Array(totalGlob * 3);
    const gRad = new Float32Array(totalGlob);
    const gAng = new Float32Array(totalGlob);
    const gHeight = new Float32Array(totalGlob);
    const gSize = new Float32Array(totalGlob);
    const gBright = new Float32Array(totalGlob);
    const gPhase = new Float32Array(totalGlob);
    const gEcc = new Float32Array(totalGlob);
    const gPop = new Float32Array(totalGlob);
    const gCol = new Float32Array(totalGlob * 3);

    const gcCore = new THREE.Color('#FFF0C9');
    const gcGold = new THREE.Color('#F5C170');

    for (let c = 0; c < clusterCount; c++) {
      const cr1 = seeded(c * 13.7 + 301);
      const cr2 = seeded(c * 17.3 + 317);
      const cr3 = seeded(c * 23.1 + 337);
      const cDist = 11.5 + Math.pow(cr1, 0.85) * 32.0;
      const cTheta = cr2 * Math.PI * 2;
      const cPhi = Math.acos(2 * cr3 - 1);

      const cx = cDist * Math.sin(cPhi) * Math.cos(cTheta);
      const cy = cDist * Math.cos(cPhi) * 0.65;
      const cz = cDist * Math.sin(cPhi) * Math.sin(cTheta);

      for (let s = 0; s < starsPerCluster; s++) {
        const idx = c * starsPerCluster + s;
        const sr1 = seeded(idx * 2.9 + 503);
        const sr2 = seeded(idx * 4.7 + 521);
        const sr3 = seeded(idx * 7.1 + 547);
        const offR = s === 0 ? 0 : Math.pow(sr1, 2.1) * 0.72;
        const st = sr2 * Math.PI * 2;
        const sp = Math.acos(2 * sr3 - 1);

        const px = cx + offR * Math.sin(sp) * Math.cos(st);
        const py = cy + offR * Math.cos(sp);
        const pz = cz + offR * Math.sin(sp) * Math.sin(st);

        gPos[idx * 3] = px;
        gPos[idx * 3 + 1] = py;
        gPos[idx * 3 + 2] = pz;

        gRad[idx] = Math.max(1.5, Math.hypot(px, pz));
        gAng[idx] = Math.atan2(pz, px);
        gHeight[idx] = py;
        gSize[idx] = s === 0 ? 0.85 + cr1 * 0.35 : 0.22 + sr1 * 0.24;
        gBright[idx] = s === 0 ? 0.76 : 0.42 + sr2 * 0.4;
        gPhase[idx] = sr3 * 6.283185;
        gEcc[idx] = 0.0;
        gPop[idx] = 2.0; // slow halo orbit

        tmp.copy(gcCore).lerp(gcGold, s === 0 ? 0.12 : sr2 * 0.75);
        gCol[idx * 3] = tmp.r;
        gCol[idx * 3 + 1] = tmp.g;
        gCol[idx * 3 + 2] = tmp.b;
      }
    }

    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
    gGeo.setAttribute('aRadius', new THREE.BufferAttribute(gRad, 1));
    gGeo.setAttribute('aBaseAngle', new THREE.BufferAttribute(gAng, 1));
    gGeo.setAttribute('aHeight', new THREE.BufferAttribute(gHeight, 1));
    gGeo.setAttribute('aSize', new THREE.BufferAttribute(gSize, 1));
    gGeo.setAttribute('aBrightness', new THREE.BufferAttribute(gBright, 1));
    gGeo.setAttribute('aPhase', new THREE.BufferAttribute(gPhase, 1));
    gGeo.setAttribute('aEcc', new THREE.BufferAttribute(gEcc, 1));
    gGeo.setAttribute('aPopKind', new THREE.BufferAttribute(gPop, 1));
    gGeo.setAttribute('aColor', new THREE.BufferAttribute(gCol, 3));
    gGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 56);

    const gMat = new THREE.ShaderMaterial({
      vertexShader: GALAXY_STAR_VERTEX,
      fragmentShader: GALAXY_STAR_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // -----------------------------------------------------------------------
    // 4. VOLUMETRIC 3D RAY-MARCHED CLOUD & DUST LANE DISK
    // -----------------------------------------------------------------------
    const cGeo = new THREE.BoxGeometry(108, 12, 108);
    const cMat = new THREE.ShaderMaterial({
      vertexShader: GALAXY_CLOUD_VERTEX,
      fragmentShader: GALAXY_CLOUD_FRAGMENT,
      uniforms: {
        uNoiseTex: { value: noiseTex },
        uCamLocalPos: { value: new THREE.Vector3(0, 44, 72) },
        uBoxHalf: { value: new THREE.Vector3(54, 6, 54) },
        uTime: { value: 0 },
        uSteps: { value: cloudSteps },
      },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    // -----------------------------------------------------------------------
    // 5. SAGITTARIUS A* SUPERMASSIVE BLACK HOLE BILLBOARD
    // -----------------------------------------------------------------------
    const bhGeo = new THREE.PlaneGeometry(2.8, 2.8);
    const bhMat = new THREE.ShaderMaterial({
      vertexShader: SGR_A_VERTEX,
      fragmentShader: SGR_A_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    // Keep reference to cBar/sBar unused guard removed (bar rotation done on GPU)
    void cBar;
    void sBar;

    return {
      starGeo: sGeo,
      starMat: sMat,
      hiiGeo: hGeo,
      hiiMat: hMat,
      globGeo: gGeo,
      globMat: gMat,
      cloudGeo: cGeo,
      cloudMat: cMat,
      sgrAGeo: bhGeo,
      sgrAMat: bhMat,
    };
  }, [qualityProfile.starCount, cloudSteps, gl, noiseTex]);

  useEffect(() => {
    return () => {
      starGeo.dispose();
      starMat.dispose();
      hiiGeo.dispose();
      hiiMat.dispose();
      globGeo.dispose();
      globMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      sgrAGeo.dispose();
      sgrAMat.dispose();
    };
  }, [starGeo, starMat, hiiGeo, hiiMat, globGeo, globMat, cloudGeo, cloudMat, sgrAGeo, sgrAMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const speedMult = reducedMotionRef.current ? 0.15 : 1.0;
    simTimeRef.current += dt * speedMult;
    const t = simTimeRef.current;

    starMat.uniforms.uTime.value = t;
    hiiMat.uniforms.uTime.value = t;
    globMat.uniforms.uTime.value = t;
    cloudMat.uniforms.uTime.value = t;
    sgrAMat.uniforms.uTime.value = t;

    // Update ray-march camera position in cloud box's local space
    if (cloudMeshRef.current) {
      cloudMeshRef.current.updateMatrixWorld();
      _invMat.copy(cloudMeshRef.current.matrixWorld).invert();
      _camLocal.copy(state.camera.position).applyMatrix4(_invMat);
      cloudMat.uniforms.uCamLocalPos.value.copy(_camLocal);
    }

    // Billboard Sagittarius A* quad directly toward active camera
    if (sgrAMeshRef.current) {
      sgrAMeshRef.current.quaternion.copy(state.camera.quaternion);
    }

    // Subtle pulse on the Solar System reticle beacon
    if (beaconRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 3.0) * 0.15;
      beaconRef.current.scale.set(s, s, s);
    }
  });

  const solarMarker = MILKY_WAY_REGIONS.find((r) => r.id === 'solar-system-loc')!;
  const isSgrActive = activeRegionId === 'sgr-a-star';
  const isSgrHovered = hoveredId === 'sgr-a-star';

  const selectRegion = (id: string, pitch = 540) => {
    playSubtleTone(pitch, 0.075);
    setActiveRegion(id);
  };

  return (
    <group>
      <DeepSpaceSky />
      <Starfield count={Math.min(4200, qualityProfile.starCount)} spread={280} />

      {/* Luminous Galactic Bulge Core Backdrop (restrained so Sgr A* shadow stays crisp) */}
      <sprite scale={[18, 9, 1]} renderOrder={0} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#FFE2B8"
          transparent
          opacity={0.38}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[44, 21, 1]} renderOrder={0} raycast={noopRaycast}>
        <spriteMaterial
          map={glowTex}
          color="#5070B8"
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Multi-population barred spiral starfield (flat differential galactic rotation) */}
      <points geometry={starGeo} material={starMat} renderOrder={0} raycast={noopRaycast} />

      {/* Ancient spherical globular cluster system */}
      <points geometry={globGeo} material={globMat} renderOrder={0} raycast={noopRaycast} />

      {/* Ray-marched 3D volumetric interstellar clouds & dark leading-edge dust lanes */}
      <mesh
        ref={cloudMeshRef}
        geometry={cloudGeo}
        material={cloudMat}
        renderOrder={1}
        raycast={noopRaycast}
      />

      {/* Ionized H II star-forming knots aligned to the 4 spiral arms + Orion Spur */}
      <points geometry={hiiGeo} material={hiiMat} renderOrder={2} raycast={noopRaycast} />

      {/* Sagittarius A* — Supermassive Black Hole at exact Galactic Centre (0, 0, 0) */}
      <group position={[0, 0, 0]}>
        <mesh
          ref={sgrAMeshRef}
          geometry={sgrAGeo}
          material={sgrAMat}
          renderOrder={4}
          raycast={noopRaycast}
        />
        {/* Invisible raycast proxy for crisp single-click / double-click selection */}
        <mesh
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredId('sgr-a-star');
          }}
          onPointerOut={() => setHoveredId((prev) => (prev === 'sgr-a-star' ? null : prev))}
          onClick={(e) => {
            if (e.delta > 5) return;
            e.stopPropagation();
            selectRegion('sgr-a-star', 420);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            selectRegion('sgr-a-star', 420);
          }}
        >
          <sphereGeometry args={[1.35, 16, 16]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {(isSgrActive || isSgrHovered || showLabels) && (
          <Html
            position={[0, isSgrActive ? 1.75 : 2.1, 0]}
            center
            style={{ pointerEvents: 'none' }}
          >
            <div
              className="whitespace-nowrap px-2.5 py-1.5 text-left"
              style={{
                backgroundColor: 'rgba(6, 7, 22, 0.90)',
                border: `1px solid ${isSgrActive || isSgrHovered ? 'rgba(255, 179, 71, 0.78)' : 'rgba(128, 87, 255, 0.45)'}`,
                boxShadow: 'inset 0 1px 0 rgba(128, 87, 255, 0.35)',
              }}
            >
              <div className="text-[11px] font-semibold tracking-[0.12em] text-[#FFB347]">
                SAGITTARIUS A*
              </div>
              <div className="mt-0.5 text-[9px] tracking-[0.09em] text-[#A855F7]">
                SUPERMASSIVE BLACK HOLE
              </div>
              <div className="text-[9px] tracking-[0.09em] text-[#EAF2FF]/76">
                GALACTIC CENTRE
              </div>
              {(isSgrActive || isSgrHovered) && (
                <div className="mt-1 border-t border-[#8057FF]/30 pt-1 font-mono text-[9px] leading-snug tracking-[0.04em] text-[#EAF2FF]/82">
                  <div>DISTANCE FROM EARTH: APPROXIMATELY 26,700 LIGHT-YEARS</div>
                  <div>MASS: APPROXIMATELY 4.3 MILLION SOLAR MASSES</div>
                </div>
              )}
            </div>
          </Html>
        )}
      </group>

      {/* Highlighted Solar System Location Marker in the Orion Spur */}
      <group position={solarMarker.position}>
        <mesh
          ref={beaconRef}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredId('solar-system-loc');
          }}
          onPointerOut={() => setHoveredId((prev) => (prev === 'solar-system-loc' ? null : prev))}
          onClick={(e) => {
            if (e.delta > 5) return;
            e.stopPropagation();
            selectRegion('solar-system-loc', 640);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            selectRegion('solar-system-loc', 640);
          }}
        >
          <ringGeometry args={[0.75, 1.08, 32]} />
          <meshBasicMaterial color="#55C7FF" side={THREE.DoubleSide} transparent opacity={0.92} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} raycast={noopRaycast}>
          <ringGeometry args={[0.75, 1.08, 32]} />
          <meshBasicMaterial color="#55C7FF" side={THREE.DoubleSide} transparent opacity={0.75} />
        </mesh>
        <sprite scale={[3.4, 3.4, 1]} raycast={noopRaycast}>
          <spriteMaterial
            map={glowTex}
            color="#55C7FF"
            transparent
            opacity={0.85}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <Html position={[0, 2.2, 0]} center style={{ pointerEvents: 'none' }}>
          <div
            className="whitespace-nowrap px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] uppercase text-[#55C7FF]"
            style={{
              backgroundColor: 'rgba(3, 4, 10, 0.85)',
              border: '1px solid rgba(85, 199, 255, 0.55)',
            }}
          >
            You Are Here · Solar System
          </div>
        </Html>
      </group>

      {/* Selectable galactic structure markers */}
      {MILKY_WAY_REGIONS.filter(
        (r) => r.id !== 'mw-overview' && r.id !== 'solar-system-loc' && r.id !== 'sgr-a-star',
      ).map((reg) => {
        const isActive = activeRegionId === reg.id;
        const isHovered = hoveredId === reg.id;
        return (
          <group key={reg.id} position={reg.position}>
            <mesh
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredId(reg.id);
              }}
              onPointerOut={() => setHoveredId((prev) => (prev === reg.id ? null : prev))}
              onClick={(e) => {
                if (e.delta > 5) return;
                e.stopPropagation();
                selectRegion(reg.id, 540);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                selectRegion(reg.id, 540);
              }}
            >
              <sphereGeometry args={[isActive ? 0.65 : isHovered ? 0.56 : 0.42, 16, 16]} />
              <meshBasicMaterial
                color={reg.accentColor}
                transparent
                opacity={isActive ? 0.94 : isHovered ? 0.8 : 0.52}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} raycast={noopRaycast}>
              <ringGeometry
                args={[isActive || isHovered ? 0.86 : 0.62, isActive || isHovered ? 1.05 : 0.72, 24]}
              />
              <meshBasicMaterial
                color={reg.accentColor}
                side={THREE.DoubleSide}
                transparent
                opacity={isActive ? 0.85 : isHovered ? 0.62 : 0.32}
              />
            </mesh>
            {(showLabels || isActive || isHovered) && (
              <Html position={[0, 1.85, 0]} center style={{ pointerEvents: 'none' }}>
                <div
                  className="whitespace-nowrap px-1.5 py-0.5 text-[10px] font-medium tracking-[0.06em]"
                  style={{
                    color: isActive || isHovered ? reg.accentColor : 'rgba(234,243,255,0.78)',
                    backgroundColor: 'rgba(3, 4, 10, 0.84)',
                    border: `1px solid ${isActive || isHovered ? reg.accentColor : 'rgba(234,243,255,0.16)'}`,
                  }}
                >
                  {reg.name}
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}
