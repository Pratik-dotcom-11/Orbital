import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { playIntroCue } from '@/src/systems/AudioSystem';

const LETTERS = ['O', 'R', 'B', 'I', 'T', 'A', 'L'];
const INTRO_DURATION_S = 2.5;

interface StarParticle {
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
  twinklePhase: number;
  hue: 'white' | 'cyan' | 'violet' | 'gold';
}

interface OrbitDust {
  angle: number;
  radiusOffset: number;
  size: number;
  speed: number;
  alpha: number;
  color: string;
  lifeOffset: number;
}

function createStars(count: number): StarParticle[] {
  const stars: StarParticle[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    const hue: StarParticle['hue'] =
      r < 0.62 ? 'white' : r < 0.80 ? 'cyan' : r < 0.93 ? 'violet' : 'gold';
    stars.push({
      x: (Math.random() - 0.5) * 2.2,
      y: (Math.random() - 0.5) * 2.2,
      z: 0.25 + Math.random() * 0.95,
      size: 0.55 + Math.random() * 1.65,
      alpha: 0.35 + Math.random() * 0.65,
      twinklePhase: Math.random() * Math.PI * 2,
      hue,
    });
  }
  return stars;
}

function createOrbitDust(count: number): OrbitDust[] {
  const palette = ['#EAF2FF', '#39CFFF', '#8EE6FF', '#C4B5FD'];
  const list: OrbitDust[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      angle: Math.random() * Math.PI * 2,
      radiusOffset: (Math.random() - 0.5) * 26,
      size: 0.9 + Math.random() * 2.1,
      speed: 0.22 + Math.random() * 0.45,
      alpha: 0.4 + Math.random() * 0.6,
      color: palette[i % palette.length],
      lifeOffset: Math.random() * Math.PI * 2,
    });
  }
  return list;
}

function starRgb(hue: StarParticle['hue']): string {
  switch (hue) {
    case 'cyan':
      return '138, 224, 255';
    case 'violet':
      return '196, 181, 253';
    case 'gold':
      return '255, 224, 150';
    default:
      return '234, 242, 255';
  }
}

/**
 * Exact 2.5-second (2500ms) cinematic opening sequence for ORBITAL — BEYOND THE KNOWN.
 *
 * Timeline:
 *  0.00–0.40s  Entering the cosmos: stars awaken, blue-violet nebula emerges, cyan streak crosses center.
 *  0.40–1.00s  Cosmic energy formation: luminous orbital ring draws via moving light head, particles orbit, central bloom rises.
 *  1.00–1.70s  ORBITAL logo reveal: staggered letters, metallic specular sweep, "BEYOND THE KNOWN" rises underneath.
 *  1.70–2.10s  Final cinematic moment: ring completes, particles softly shimmer, wordmark holds sharp.
 *  2.10–2.50s  Seamless transition: backdrop dissolves directly into the live 3D WebGL hero with zero flash or jump.
 *
 * Uses a single lightweight 2D canvas + crisp SVG orbital vector + GSAP master timeline (zero extra WebGL context).
 */
export function OrbitalIntro() {
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const dismissIntro = useOrbitalStore((s) => s.dismissIntro);

  const rootRef = useRef<HTMLDivElement>(null);
  const bgLayerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streakRef = useRef<HTMLDivElement>(null);
  const bloomRef = useRef<HTMLDivElement>(null);
  const ringGroupRef = useRef<HTMLDivElement>(null);
  const primaryArcRef = useRef<SVGCircleElement>(null);
  const secondaryArcRef = useRef<SVGEllipseElement>(null);
  const cometDotRef = useRef<SVGGElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const letterRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const sheenRef = useRef<HTMLSpanElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const emblemRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!introVisible) return;
    const root = rootRef.current;
    if (!root) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Optional sound cue — strictly silent unless user already enabled & unmuted audio
    playIntroCue();

    // Respect reduced-motion accessibility settings with a short, calm fade
    if (prefersReduced) {
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({
          onComplete: () => dismissIntro(),
        });
        tl.set(letterRefs.current.filter(Boolean), { opacity: 1, y: 0, scale: 1 });
        tl.set(subtitleRef.current, { opacity: 1, y: 0 });
        tl.set(emblemRef.current, { opacity: 1, scale: 1 });
        tl.fromTo(logoWrapRef.current, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out' });
        tl.to(root, { opacity: 0, duration: 0.3, delay: 0.15, ease: 'power1.inOut' });
      }, root);
      return () => ctx.revert();
    }

    const isMobile = window.innerWidth < 768;
    const canvas = canvasRef.current;
    const ctx2d = canvas?.getContext('2d', { alpha: true }) ?? null;

    // Animation state driven directly by the single GSAP master timeline
    const state = {
      time: 0,
      starAlpha: 0,
      nebulaAlpha: 0,
      nebulaBoost: 0,
      orbitParticlesAlpha: 0,
      orbitBurst: 0,
      ringProgress: 0,
      cometOpacity: 0,
      depthScale: 1,
    };

    const stars = createStars(isMobile ? 38 : 74);
    const orbitDust = createOrbitDust(isMobile ? 14 : 28);

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (isMobile && primaryArcRef.current) {
      primaryArcRef.current.removeAttribute('filter');
    }

    const resizeCanvas = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (!canvas || !ctx2d) return;
      canvas.width = Math.max(1, Math.floor(vw * dpr));
      canvas.height = Math.max(1, Math.floor(vh * dpr));
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    const renderFrame = () => {
      if (!ctx2d) return;
      const cx = vw * 0.5;
      const cy = vh * 0.5;
      const minDim = Math.min(vw, vh);
      const ringRadius = isMobile ? Math.min(132, minDim * 0.37) : Math.min(176, minDim * 0.28);

      ctx2d.clearRect(0, 0, vw, vh);

      // Subtle emerging deep-navy & blue-violet volumetric nebula clouds
      const nebIntensity = state.nebulaAlpha * (1 + state.nebulaBoost * 0.48);
      if (nebIntensity > 0.005) {
        const g1 = ctx2d.createRadialGradient(
          cx - minDim * 0.16,
          cy - minDim * 0.08,
          minDim * 0.02,
          cx - minDim * 0.12,
          cy - minDim * 0.06,
          minDim * 0.62,
        );
        g1.addColorStop(0, `rgba(22, 62, 128, ${0.34 * nebIntensity})`);
        g1.addColorStop(0.55, `rgba(57, 207, 255, ${0.07 * nebIntensity})`);
        g1.addColorStop(1, 'rgba(3, 4, 11, 0)');
        ctx2d.fillStyle = g1;
        ctx2d.fillRect(0, 0, vw, vh);

        const g2 = ctx2d.createRadialGradient(
          cx + minDim * 0.18,
          cy + minDim * 0.07,
          minDim * 0.02,
          cx + minDim * 0.14,
          cy + minDim * 0.06,
          minDim * 0.56,
        );
        g2.addColorStop(0, `rgba(116, 76, 255, ${0.26 * nebIntensity})`);
        g2.addColorStop(0.5, `rgba(168, 85, 247, ${0.09 * nebIntensity})`);
        g2.addColorStop(1, 'rgba(3, 4, 11, 0)');
        ctx2d.fillStyle = g2;
        ctx2d.fillRect(0, 0, vw, vh);
      }

      // Distant parallax stars + fine drifting dust
      if (state.starAlpha > 0.005) {
        const t = state.time;
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const depthFactor = 1 + t * 0.045 * (1.2 - s.z);
          const sx = cx + s.x * vw * 0.52 * depthFactor * state.depthScale;
          const sy = cy + s.y * vh * 0.52 * depthFactor * state.depthScale;
          if (sx < -20 || sx > vw + 20 || sy < -20 || sy > vh + 20) continue;

          const twinkle = 0.72 + 0.28 * Math.sin(t * 2.8 + s.twinklePhase);
          const alpha = Math.min(1, s.alpha * state.starAlpha * twinkle * (1 + state.orbitBurst * 0.25));
          const rad = s.size * (0.75 + (1 - s.z) * 0.55);

          // Soft depth-of-field halo on closer stars
          if (s.z < 0.48 && !isMobile) {
            const halo = ctx2d.createRadialGradient(sx, sy, 0, sx, sy, rad * 4.2);
            halo.addColorStop(0, `rgba(${starRgb(s.hue)}, ${alpha * 0.36})`);
            halo.addColorStop(1, `rgba(${starRgb(s.hue)}, 0)`);
            ctx2d.fillStyle = halo;
            ctx2d.beginPath();
            ctx2d.arc(sx, sy, rad * 4.2, 0, Math.PI * 2);
            ctx2d.fill();
          }

          ctx2d.fillStyle = `rgba(${starRgb(s.hue)}, ${alpha})`;
          ctx2d.beginPath();
          ctx2d.arc(sx, sy, rad, 0, Math.PI * 2);
          ctx2d.fill();
        }
      }

      // Luminous dust particles gliding along the forming orbital trajectory
      if (state.orbitParticlesAlpha > 0.005) {
        const t = state.time;
        for (let i = 0; i < orbitDust.length; i++) {
          const p = orbitDust[i];
          const theta = p.angle + t * p.speed;
          const rx = (ringRadius + p.radiusOffset) * state.depthScale;
          const ry = (ringRadius * 0.96 + p.radiusOffset * 0.75) * state.depthScale;
          const px = cx + Math.cos(theta) * rx;
          const py = cy + Math.sin(theta) * ry;
          const shimmer = 0.65 + 0.35 * Math.sin(t * 4.2 + p.lifeOffset);
          const a = Math.min(1, p.alpha * state.orbitParticlesAlpha * shimmer * (1 + state.orbitBurst * 0.55));

          ctx2d.globalAlpha = a * 0.34;
          ctx2d.fillStyle = p.color;
          ctx2d.beginPath();
          ctx2d.arc(px, py, p.size * 3.1, 0, Math.PI * 2);
          ctx2d.fill();

          ctx2d.globalAlpha = a;
          ctx2d.fillStyle = '#EAF2FF';
          ctx2d.beginPath();
          ctx2d.arc(px, py, p.size * 0.78, 0, Math.PI * 2);
          ctx2d.fill();
        }
        ctx2d.globalAlpha = 1;
      }

      // Update SVG comet light head position precisely along the orbital ring stroke
      if (cometDotRef.current && primaryArcRef.current) {
        const startAngle = -Math.PI * 0.5;
        const headAngle = startAngle + state.ringProgress * Math.PI * 2;
        const hx = 200 + Math.cos(headAngle) * 168;
        const hy = 200 + Math.sin(headAngle) * 168;
        cometDotRef.current.setAttribute('transform', `translate(${hx.toFixed(2)}, ${hy.toFixed(2)})`);
        cometDotRef.current.setAttribute('opacity', state.cometOpacity.toFixed(3));
      }
    };

    let rafId = 0;
    const tick = () => {
      renderFrame();
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    // Prepare exact SVG stroke lengths for smooth drawing animation
    const primaryCircle = primaryArcRef.current;
    const secondaryEllipse = secondaryArcRef.current;
    const primaryLen = primaryCircle ? primaryCircle.getTotalLength() : 2 * Math.PI * 168;
    const secondaryLen = secondaryEllipse ? secondaryEllipse.getTotalLength() : 960;

    if (primaryCircle) {
      primaryCircle.style.strokeDasharray = `${primaryLen}`;
      primaryCircle.style.strokeDashoffset = `${primaryLen}`;
    }
    if (secondaryEllipse) {
      secondaryEllipse.style.strokeDasharray = `${secondaryLen}`;
      secondaryEllipse.style.strokeDashoffset = `${secondaryLen}`;
    }

    const letters = letterRefs.current.filter((el): el is HTMLSpanElement => Boolean(el));

    // Master GSAP context & exact 2.500-second timeline
    const gsapCtx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
          dismissIntro();
        },
      });

      // Continuous subtle time counter for star drift & twinkle across full 2.50s
      tl.to(state, { time: INTRO_DURATION_S, duration: INTRO_DURATION_S, ease: 'none' }, 0);

      // ===== PHASE 1: 0.00s – 0.40s — Entering the cosmos =====
      tl.to(state, { starAlpha: 1, duration: 0.38, ease: 'power2.out' }, 0.02);
      tl.to(state, { nebulaAlpha: 1, duration: 0.45, ease: 'power2.out' }, 0.05);

      if (streakRef.current) {
        tl.fromTo(
          streakRef.current,
          { xPercent: -120, scaleX: 0.45, opacity: 0 },
          { xPercent: 120, scaleX: 1.25, opacity: 0.95, duration: 0.42, ease: 'power2.inOut' },
          0.06,
        );
        tl.to(streakRef.current, { opacity: 0, duration: 0.14, ease: 'power1.out' }, 0.36);
      }

      // ===== PHASE 2: 0.40s – 1.00s — Cosmic energy formation =====
      tl.to(state, { orbitParticlesAlpha: 1, duration: 0.45, ease: 'power2.out' }, 0.38);
      tl.to(state, { ringProgress: 0.84, duration: 0.62, ease: 'power2.inOut' }, 0.40);
      tl.to(state, { cometOpacity: 1, duration: 0.16, ease: 'power2.out' }, 0.40);

      if (primaryCircle) {
        tl.to(
          primaryCircle,
          { strokeDashoffset: primaryLen * 0.16, duration: 0.62, ease: 'power2.inOut' },
          0.40,
        );
      }
      if (secondaryEllipse && !isMobile) {
        tl.to(
          secondaryEllipse,
          { strokeDashoffset: secondaryLen * 0.18, duration: 0.72, ease: 'power2.inOut' },
          0.48,
        );
      }

      if (bloomRef.current) {
        tl.fromTo(
          bloomRef.current,
          { scale: 0.35, opacity: 0 },
          { scale: 1.0, opacity: 0.92, duration: 0.50, ease: 'power3.out' },
          0.68,
        );
      }

      // ===== PHASE 3: 1.00s – 1.70s — ORBITAL logo reveal =====
      if (emblemRef.current) {
        tl.fromTo(
          emblemRef.current,
          { scale: 0.3, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.36, ease: 'back.out(1.7)' },
          0.98,
        );
      }

      tl.fromTo(
        letters,
        { opacity: 0, y: 12, scale: 0.93 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.46,
          stagger: 0.048,
          ease: 'power3.out',
        },
        1.00,
      );

      if (logoWrapRef.current) {
        tl.fromTo(
          logoWrapRef.current,
          {
            letterSpacing: isMobile ? '0.32em' : '0.46em',
            paddingLeft: isMobile ? '0.32em' : '0.46em',
            scale: 0.97,
          },
          {
            letterSpacing: isMobile ? '0.26em' : '0.36em',
            paddingLeft: isMobile ? '0.26em' : '0.36em',
            scale: 1,
            duration: 0.68,
            ease: 'power3.out',
          },
          1.00,
        );
      }

      // Metallic specular sheen sweeping smoothly left → right across the wordmark
      if (sheenRef.current) {
        tl.fromTo(
          sheenRef.current,
          { xPercent: -135, opacity: 0 },
          { xPercent: 145, opacity: 1, duration: 0.62, ease: 'power2.inOut' },
          1.12,
        );
        tl.to(sheenRef.current, { opacity: 0, duration: 0.14, ease: 'power1.out' }, 1.62);
      }

      if (subtitleRef.current) {
        tl.fromTo(
          subtitleRef.current,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.46, ease: 'power2.out' },
          1.26,
        );
      }

      // ===== PHASE 4: 1.70s – 2.10s — Final cinematic moment =====
      tl.to(state, { ringProgress: 1.0, duration: 0.36, ease: 'power2.out' }, 1.68);
      if (primaryCircle) {
        tl.to(primaryCircle, { strokeDashoffset: 0, duration: 0.36, ease: 'power2.out' }, 1.68);
      }
      if (secondaryEllipse && !isMobile) {
        tl.to(secondaryEllipse, { strokeDashoffset: 0, duration: 0.38, ease: 'power2.out' }, 1.68);
      }
      tl.to(state, { cometOpacity: 0, duration: 0.24, ease: 'power2.out' }, 1.84);
      tl.to(state, { orbitBurst: 1, nebulaBoost: 0.72, duration: 0.24, ease: 'power2.out' }, 1.70);
      tl.to(state, { orbitBurst: 0.25, duration: 0.20, ease: 'power2.inOut' }, 1.92);

      if (bloomRef.current) {
        tl.to(bloomRef.current, { opacity: 0.55, scale: 1.12, duration: 0.38, ease: 'power2.out' }, 1.70);
      }

      // Drop pointer blocking just as dissolve begins so interaction feels instant
      tl.call(
        () => {
          if (rootRef.current) rootRef.current.style.pointerEvents = 'none';
        },
        undefined,
        2.08,
      );

      // ===== PHASE 5: 2.10s – 2.50s — Seamless dissolve into live 3D homepage =====
      if (bgLayerRef.current) {
        tl.to(bgLayerRef.current, { opacity: 0, duration: 0.40, ease: 'power2.inOut' }, 2.10);
      }
      tl.to(state, { depthScale: 1.14, starAlpha: 0, nebulaAlpha: 0, orbitParticlesAlpha: 0, duration: 0.38, ease: 'power2.inOut' }, 2.10);

      if (ringGroupRef.current) {
        tl.to(ringGroupRef.current, { scale: 1.24, opacity: 0, duration: 0.40, ease: 'power2.inOut' }, 2.10);
      }
      if (bloomRef.current) {
        tl.to(bloomRef.current, { scale: 1.45, opacity: 0, duration: 0.40, ease: 'power2.inOut' }, 2.10);
      }
      if (logoWrapRef.current) {
        tl.to(logoWrapRef.current, { scale: 1.07, opacity: 0, duration: 0.38, ease: 'power2.in' }, 2.10);
      }
      if (subtitleRef.current) {
        tl.to(subtitleRef.current, { y: -4, opacity: 0, duration: 0.30, ease: 'power2.in' }, 2.10);
      }
      if (emblemRef.current) {
        tl.to(emblemRef.current, { scale: 0.7, opacity: 0, duration: 0.28, ease: 'power2.in' }, 2.10);
      }
      // Guarantee exact total timeline duration = 2.500s
      tl.to(root, { opacity: 0, duration: 0.12, ease: 'none' }, 2.38);
    }, root);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      gsapCtx.revert();
    };
  }, [introVisible, dismissIntro]);

  if (!introVisible) return null;

  return (
    <div
      ref={rootRef}
      role="presentation"
      aria-label="ORBITAL — Beyond the Known intro animation"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none pointer-events-auto"
    >
      {/* Solid deep-space background layer that dissolves seamlessly into the live 3D canvas */}
      <div
        ref={bgLayerRef}
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 60% at 50% 50%, #09132B 0%, #050816 54%, #03040B 100%)',
        }}
      />

      {/* Real-time 2D particle/nebula/starfield canvas (zero extra WebGL context) */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* Thin horizontal cyan light streak sweeping center (0–400ms) */}
      <div
        ref={streakRef}
        className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] opacity-0"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(57,207,255,0.22) 22%, rgba(234,242,255,0.95) 50%, rgba(128,87,255,0.35) 78%, transparent 100%)',
          boxShadow: '0 0 24px rgba(57,207,255,0.72), 0 0 8px rgba(234,242,255,0.85)',
        }}
      />

      {/* Soft volumetric energy bloom behind logo center */}
      <div
        ref={bloomRef}
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[300px] w-[300px] sm:h-[420px] sm:w-[420px] rounded-full opacity-0"
        style={{
          background:
            'radial-gradient(circle, rgba(57,207,255,0.28) 0%, rgba(128,87,255,0.16) 36%, rgba(16,43,85,0.08) 64%, transparent 78%)',
        }}
      />

      {/* Animated SVG orbital ring system drawn live by moving light head */}
      <div
        ref={ringGroupRef}
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[300px] w-[300px] sm:h-[410px] sm:w-[410px] flex items-center justify-center"
      >
        <svg viewBox="0 0 400 400" className="h-full w-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="orbitalIntroRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#39CFFF" stopOpacity="0.95" />
              <stop offset="48%" stopColor="#EAF2FF" stopOpacity="0.92" />
              <stop offset="78%" stopColor="#8057FF" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#39CFFF" stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id="orbitalIntroSubGrad" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#39CFFF" stopOpacity="0.05" />
              <stop offset="50%" stopColor="#C4B5FD" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#EC4899" stopOpacity="0.18" />
            </linearGradient>
            <radialGradient id="orbitalIntroCometGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="32%" stopColor="#39CFFF" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#39CFFF" stopOpacity="0" />
            </radialGradient>
            <filter id="orbitalRingSoftGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Secondary tilted hairline ellipse (desktop depth detail) */}
          <ellipse
            ref={secondaryArcRef}
            cx="200"
            cy="200"
            rx="184"
            ry="82"
            transform="rotate(-22 200 200)"
            fill="none"
            stroke="url(#orbitalIntroSubGrad)"
            strokeWidth="0.9"
            strokeLinecap="round"
            className="hidden sm:inline"
          />

          {/* Primary luminous orbital ring */}
          <circle
            ref={primaryArcRef}
            cx="200"
            cy="200"
            r="168"
            transform="rotate(-90 200 200)"
            fill="none"
            stroke="url(#orbitalIntroRingGrad)"
            strokeWidth="1.35"
            strokeLinecap="round"
            filter="url(#orbitalRingSoftGlow)"
          />

          {/* Traveling comet light head tracing the orbital path */}
          <g ref={cometDotRef} opacity="0">
            <circle r="15" fill="url(#orbitalIntroCometGlow)" />
            <circle r="3.1" fill="#FFFFFF" />
          </g>
        </svg>
      </div>

      {/* Centered ORBITAL Brand Wordmark + Signature Emblem + Subtitle */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 max-w-full">
        {/* Minimal signature ORBITAL luminous dot matching TopNav logo */}
        <div
          ref={emblemRef}
          className="mb-3 sm:mb-3.5 h-2 w-2 rounded-full opacity-0"
          style={{
            background: 'linear-gradient(135deg, #39CFFF, #8057FF 58%, #EC4899)',
            boxShadow: '0 0 14px rgba(57, 207, 255, 0.85), 0 0 28px rgba(128, 87, 255, 0.45)',
          }}
          aria-hidden="true"
        />

        {/* Metallic-white staggered wordmark with crisp specular light sweep */}
        <div
          ref={logoWrapRef}
          className="relative inline-flex items-center justify-center overflow-hidden font-light text-[#EAF2FF] leading-none"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(2.25rem, 10vw, 4.9rem)',
            letterSpacing: '0.36em',
            paddingLeft: '0.36em',
            textShadow: '0 0 32px rgba(57, 207, 255, 0.34), 0 2px 18px rgba(3, 4, 11, 0.72)',
          }}
        >
          {LETTERS.map((ch, idx) => (
            <span
              key={ch + idx}
              ref={(el) => {
                letterRefs.current[idx] = el;
              }}
              className="inline-block opacity-0 will-change-transform"
              style={{
                background:
                  'linear-gradient(180deg, #FFFFFF 0%, #EAF2FF 52%, #B8D4F5 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {ch}
            </span>
          ))}

          {/* Thin metallic light sweep travelling left → right across ORBITAL */}
          <span
            ref={sheenRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[44%] opacity-0"
            style={{
              background:
                'linear-gradient(108deg, transparent 0%, rgba(57,207,255,0.0) 20%, rgba(234,242,255,0.68) 48%, rgba(57,207,255,0.34) 62%, transparent 88%)',
              mixBlendMode: 'screen',
            }}
          />
        </div>

        <p
          ref={subtitleRef}
          className="mt-3 sm:mt-4 text-[10px] sm:text-xs font-medium uppercase text-[#C4B5FD]/88 opacity-0"
          style={{
            fontFamily: 'var(--font-mono)',
            letterSpacing: '0.34em',
            paddingLeft: '0.34em',
            textShadow: '0 0 18px rgba(128, 87, 255, 0.42)',
          }}
        >
          BEYOND THE KNOWN
        </p>
      </div>
    </div>
  );
}
