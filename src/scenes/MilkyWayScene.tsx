import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { MILKY_WAY_REGIONS } from '@/src/data/galaxyData';
import { getSoftGlowTexture } from '@/src/utils/proceduralTextures';
import { Starfield } from '@/src/objects/Starfield';
import { DeepSpaceSky } from '@/src/objects/DeepSpaceSky';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { playSubtleTone } from '@/src/systems/AudioSystem';
import type { getQualitySettings } from '@/src/utils/webgl';

const noopRaycast = () => null;

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface MilkyWaySceneProps {
  qualityProfile: ReturnType<typeof getQualitySettings>;
}

/**
 * Large-scale scientific 3D visualization of the Milky Way barred spiral galaxy (SBbc).
 * Includes central galactic bar, asymmetric 4-arm logarithmic spiral + Orion Spur,
 * embedded pinkish H-II star-forming knots, dark dust haze, and a clickable
 * Solar System location beacon (~26,670 ly from Sagittarius A*).
 */
export function MilkyWayScene({ qualityProfile }: MilkyWaySceneProps) {
  const activeRegionId = useOrbitalStore((s) => s.activeMilkyWayRegionId);
  const setActiveRegion = useOrbitalStore((s) => s.setActiveMilkyWayRegion);
  const showLabels = useOrbitalStore((s) => s.showLabels);

  const galaxyRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  const { starGeo, starMat, hiiGeo, hiiMat } = useMemo(() => {
    const count = Math.max(7000, Math.floor(qualityProfile.starCount * 2.2));
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const coreCol = new THREE.Color('#FFE8C4');
    const barCol = new THREE.Color('#F5CE9E');
    const armInner = new THREE.Color('#9EC5FF');
    const armOuter = new THREE.Color('#5A449E');
    const dustHaze = new THREE.Color('#304E8A');
    const tmp = new THREE.Color();

    const branches = 4; // Scutum-Centaurus, Perseus, Sagittarius, Norma-Outer
    const maxR = 44;

    for (let i = 0; i < count; i++) {
      const r1 = seeded(i * 1.13 + 1);
      const r2 = seeded(i * 2.39 + 7);
      const r3 = seeded(i * 3.77 + 13);
      const r4 = seeded(i * 5.91 + 19);
      const r5 = seeded(i * 7.13 + 29);

      if (i < count * 0.16) {
        // Central barred galactic bulge (elongated bar tilted ~27 deg)
        const bx = (r1 - 0.5) * 14.5 * Math.pow(r2, 0.55);
        const bz = (r3 - 0.5) * 5.8 * Math.pow(r4, 0.55);
        const by = (r5 - 0.5) * (3.6 * Math.exp(-(bx * bx + bz * bz) / 28) + 0.5);
        const barAng = 0.45;
        positions[i * 3] = bx * Math.cos(barAng) - bz * Math.sin(barAng);
        positions[i * 3 + 1] = by;
        positions[i * 3 + 2] = bx * Math.sin(barAng) + bz * Math.cos(barAng);
        tmp.copy(coreCol).lerp(barCol, Math.min(1, Math.abs(bx) / 7.5));
        const br = 0.8 + r2 * 0.25;
        colors[i * 3] = tmp.r * br;
        colors[i * 3 + 1] = tmp.g * br;
        colors[i * 3 + 2] = tmp.b * br;
      } else {
        // Asymmetric logarithmic spiral arms + local Orion Spur
        const isSpur = i > count * 0.88 && i < count * 0.94;
        const armIdx = i % branches;
        const armWeight = armIdx % 2 === 0 ? 1.0 : 0.92; // primary arms denser
        const radius = isSpur ? 16.5 + r1 * 8.5 : 4.2 + Math.pow(r1, 0.92) * maxR * armWeight;
        const baseAngle = isSpur
          ? Math.PI * 0.45 + (radius - 16.5) * 0.14
          : (armIdx / branches) * Math.PI * 2 + Math.log(radius * 0.35 + 1) * 1.95;

        const scatter = isSpur ? 1.8 : 1.4 + (radius / maxR) * 4.4;
        const ox = Math.pow(r2, 1.8) * (r4 > 0.5 ? 1 : -1) * scatter;
        const oz = Math.pow(seeded(i * 9.3), 1.8) * (seeded(i * 11.1) > 0.5 ? 1 : -1) * scatter;
        const oy = (r3 - 0.5) * (0.85 + Math.exp(-radius * 0.12) * 3.1);

        positions[i * 3] = Math.cos(baseAngle) * radius + ox;
        positions[i * 3 + 1] = oy;
        positions[i * 3 + 2] = Math.sin(baseAngle) * radius + oz;

        const t = Math.min(1, radius / maxR);
        if (t < 0.25) {
          tmp.copy(coreCol).lerp(armInner, t / 0.25);
        } else if (t < 0.68) {
          tmp.copy(armInner).lerp(armOuter, (t - 0.25) / 0.43);
        } else {
          tmp.copy(armOuter).lerp(dustHaze, (t - 0.68) / 0.32);
        }
        const br = 0.48 + r5 * 0.52;
        colors[i * 3] = tmp.r * br;
        colors[i * 3 + 1] = tmp.g * br;
        colors[i * 3 + 2] = tmp.b * br;
      }
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const sMat = new THREE.PointsMaterial({
      size: 0.48,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    // Pinkish H-II star-forming knots scattered along spiral arms
    const hiiCount = 180;
    const hPos = new Float32Array(hiiCount * 3);
    const hCol = new Float32Array(hiiCount * 3);
    const pink = new THREE.Color('#E86CA0');
    const cyan = new THREE.Color('#66CEFF');
    for (let i = 0; i < hiiCount; i++) {
      const a1 = seeded(i * 4.3 + 77);
      const a2 = seeded(i * 6.9 + 88);
      const armIdx = i % branches;
      const rad = 8 + a1 * 31;
      const ang = (armIdx / branches) * Math.PI * 2 + Math.log(rad * 0.35 + 1) * 1.95 + (a2 - 0.5) * 0.22;
      hPos[i * 3] = Math.cos(ang) * rad;
      hPos[i * 3 + 1] = (seeded(i * 8.1) - 0.5) * 0.9;
      hPos[i * 3 + 2] = Math.sin(ang) * rad;
      const col = i % 3 === 0 ? cyan : pink;
      hCol[i * 3] = col.r;
      hCol[i * 3 + 1] = col.g;
      hCol[i * 3 + 2] = col.b;
    }

    const hGeo = new THREE.BufferGeometry();
    hGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
    hGeo.setAttribute('color', new THREE.BufferAttribute(hCol, 3));
    const hMat = new THREE.PointsMaterial({
      size: 2.2,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    return { starGeo: sGeo, starMat: sMat, hiiGeo: hGeo, hiiMat: hMat };
  }, [qualityProfile.starCount, glowTex]);

  useEffect(() => {
    return () => {
      starGeo.dispose();
      starMat.dispose();
      hiiGeo.dispose();
      hiiMat.dispose();
    };
  }, [starGeo, starMat, hiiGeo, hiiMat]);

  useFrame((state) => {
    if (beaconRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 3.0) * 0.16;
      beaconRef.current.scale.set(s, s, s);
    }
  });

  const solarMarker = MILKY_WAY_REGIONS.find((r) => r.id === 'solar-system-loc')!;

  return (
    <group>
      <DeepSpaceSky />
      <Starfield count={Math.min(4200, qualityProfile.starCount)} spread={280} />

      <group ref={galaxyRef}>
        <points geometry={starGeo} material={starMat} raycast={noopRaycast} />
        <points geometry={hiiGeo} material={hiiMat} raycast={noopRaycast} />

        {/* Luminous Sagittarius A* Galactic Core glow */}
        <sprite scale={[22, 12, 1]} raycast={noopRaycast}>
          <spriteMaterial
            map={glowTex}
            color="#FFE2B8"
            transparent
            opacity={0.56}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <sprite scale={[44, 24, 1]} raycast={noopRaycast}>
          <spriteMaterial
            map={glowTex}
            color="#5C7EC2"
            transparent
            opacity={0.18}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>

        {/* Highlighted Solar System Location Marker in the Orion Spur */}
        <group position={solarMarker.position}>
          <mesh
            ref={beaconRef}
            onClick={(e) => {
              if (e.delta > 5) return;
              e.stopPropagation();
              playSubtleTone(640, 0.08);
              setActiveRegion('solar-system-loc');
            }}
          >
            <ringGeometry args={[0.75, 1.05, 32]} />
            <meshBasicMaterial color="#55C7FF" side={THREE.DoubleSide} transparent opacity={0.9} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} raycast={noopRaycast}>
            <ringGeometry args={[0.75, 1.05, 32]} />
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
                backgroundColor: 'rgba(3, 4, 10, 0.78)',
                border: '1px solid rgba(85, 199, 255, 0.55)',
              }}
            >
              You Are Here · Solar System
            </div>
          </Html>
        </group>

        {/* Clickable spiral arm markers */}
        {MILKY_WAY_REGIONS.filter((r) => r.id !== 'mw-overview' && r.id !== 'solar-system-loc').map((reg) => {
          const isActive = activeRegionId === reg.id;
          return (
            <group key={reg.id} position={reg.position}>
              <mesh
                onClick={(e) => {
                  if (e.delta > 5) return;
                  e.stopPropagation();
                  playSubtleTone(540, 0.07);
                  setActiveRegion(reg.id);
                }}
              >
                <sphereGeometry args={[isActive ? 0.68 : 0.45, 16, 16]} />
                <meshBasicMaterial color={reg.accentColor} transparent opacity={isActive ? 0.92 : 0.55} />
              </mesh>
              {(showLabels || isActive) && (
                <Html position={[0, 1.8, 0]} center style={{ pointerEvents: 'none' }}>
                  <div
                    className="whitespace-nowrap px-1.5 py-0.5 text-[10px] font-medium tracking-[0.06em]"
                    style={{
                      color: isActive ? reg.accentColor : 'rgba(234,243,255,0.72)',
                      backgroundColor: 'rgba(3, 4, 10, 0.65)',
                      border: `1px solid ${isActive ? reg.accentColor : 'rgba(234,243,255,0.14)'}`,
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
    </group>
  );
}
