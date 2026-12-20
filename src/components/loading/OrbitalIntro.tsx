import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';
import { playIntroCue } from '@/src/systems/AudioSystem';

const LETTERS = ['O', 'R', 'B', 'I', 'T', 'A', 'L'];
const INTRO_DURATION_S = 2.5;

// Lightweight pub/sub so OrbitalCanvas wakes WebGL right before the dissolve with zero store churn
const dissolveListeners = new Set<() => void>();
let introDissolveFired = false;

export function subscribeIntroDissolve(listener: () => void): () => void {
  if (introDissolveFired) {
    listener();
    return () => {};
  }
  dissolveListeners.add(listener);
  return () => {
    dissolveListeners.delete(listener);
  };
}

function notifyIntroDissolve() {
  if (introDissolveFired) return;
  introDissolveFired = true;
  dissolveListeners.forEach((cb) => cb());
}

interface StarParticle {
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
  twinklePhase: number;
  spriteIdx: number;
}

interface OrbitDust {
  angle: number;
  radiusOffset: number;
  size: number;
  speed: number;
  alpha: number;
  spriteIdx: number;
  lifeOffset: number;
}

interface IntroSpriteCache {
  starSprites: HTMLCanvasElement[];
  dustSprites: HTMLCanvasElement[];
  cometSprite: HTMLCanvasElement;
  nebulaCyan: HTMLCanvasElement;
  nebulaViolet: HTMLCanvasElement;
}

let cachedIntroSprites: IntroSpriteCache | null = null;

function createGlowSprite(innerRgba: string, midRgba: string, size = 64): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const r = size * 0.5;
    const g = ctx.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, innerRgba);
    g.addColorStop(0.36, midRgba);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  return c;
}

function getIntroSprites(): IntroSpriteCache {
  if (cachedIntroSprites) return cachedIntroSprites;
  cachedIntroSprites = {
    starSprites: [
      createGlowSprite('rgba(234, 242, 255, 1)', 'rgba(234, 242, 255, 0.34)', 32),
      createGlowSprite('rgba(195, 240, 255, 1)', 'rgba(57, 207, 255, 0.38)', 32),
      createGlowSprite('rgba(220, 208, 255, 1)', 'rgba(128, 87, 255, 0.36)', 32),
      createGlowSprite('rgba(255, 236, 185, 1)', 'rgba(255, 210, 120, 0.32)', 32),
    ],
    dustSprites: [
      createGlowSprite('rgba(255, 255, 255, 1)', 'rgba(234, 242, 255, 0.42)', 32),
      createGlowSprite('rgba(220, 248, 255, 1)', 'rgba(57, 207, 255, 0.48)', 32),
      createGlowSprite('rgba(235, 250, 255, 1)', 'rgba(142, 230, 255, 0.42)', 32),
      createGlowSprite('rgba(235, 224, 255, 1)', 'rgba(196, 181, 253, 0.45)', 32),
    ],
    cometSprite: createGlowSprite('rgba(255, 255, 255, 1)', 'rgba(57, 207, 255, 0.72)', 64),
    nebulaCyan: createGlowSprite('rgba(22, 62, 128, 0.42)', 'rgba(57, 207, 255, 0.09)', 128),
    nebulaViolet: createGlowSprite('rgba(116, 76, 255, 0.32)', 'rgba(168, 85, 247, 0.10)', 128),
  };
  return cachedIntroSprites;
}

function createStars(count: number): StarParticle[] {
  const stars: StarParticle[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    const spriteIdx = r < 0.62 ? 0 : r < 0.80 ? 1 : r < 0.93 ? 2 : 3;
    stars.push({
      x: (Math.random() - 0.5) * 2.2,
      y: (Math.random() - 0.5) * 2.2,
      z: 0.25 + Math.random() * 0.95,
      size: 0.65 + Math.random() * 1.65,
      alpha: 0.35 + Math.random() * 0.65,
      twinklePhase: Math.random() * Math.PI * 2,
      spriteIdx,
    });
  }
  return stars;
}

function createOrbitDust(count: number): OrbitDust[] {
  const list: OrbitDust[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      angle: Math.random() * Math.PI * 2,
      radiusOffset: (Math.random() - 0.5) * 26,
      size: 0.95 + Math.random() * 2.0,
      speed: 0.24 + Math.random() * 0.44,
      alpha: 0.42 + Math.random() * 0.58,
      spriteIdx: i % 4,
      lifeOffset: Math.random() * Math.PI * 2,
    });
  }
  return list;
}

/**
 * Exact 2.5-second (2500ms) ultra-smooth cinematic intro sequence for ORBITAL — BEYOND THE KNOWN.
 *
 * - Pop-up aperture reveal right at frame 0 (center star core burst + shockwave ring + radial lift).
 * - Orbital ring, tilted ellipse, comet head, nebula clouds, stars, and drifting dust all render on
 *   one single cached-sprite 2D canvas locked to GSAP's ticker (zero SVG DOM mutations).
 * - Wordmark uses pure GPU transforms and opacity (no per-letter background-clip:text stalls).
 * - Signals OrbitalCanvas at t = 1.90s so WebGL wakes cleanly right before the seamless dissolve.
 */
export function OrbitalIntro() {
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const dismissIntro = useOrbitalStore((s) => s.dismissIntro);

  const rootRef = useRef<HTMLDivElement>(null);
  const bgLayerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const popCoreRef = useRef<HTMLDivElement>(null);
  const shockRingRef = useRef<HTMLDivElement>(null);
  const streakRef = useRef<HTMLDivElement>(null);
  const bloomRef = useRef<HTMLDivElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const letterRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const sheenRef = useRef<HTMLSpanElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const emblemRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!introVisible) {
      notifyIntroDissolve();
      return;
    }
    introDissolveFired = false;
    const root = rootRef.current;
    if (!root) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    playIntroCue();

    if (prefersReduced) {
      notifyIntroDissolve();
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({
          onComplete: () => dismissIntro(),
        });
        tl.set(letterRefs.current.filter(Boolean), { opacity: 1, y: 0, scale: 1 });
        tl.set(subtitleRef.current, { opacity: 1, y: 0 });
        tl.set(emblemRef.current, { opacity: 1, scale: 1 });
        tl.fromTo(
          logoWrapRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.25, ease: 'power1.out' },
        );
        tl.to(root, { opacity: 0, duration: 0.3, delay: 0.15, ease: 'power1.inOut' });
      }, root);
      return () => ctx.revert();
    }

    const isMobile = window.innerWidth < 768;
    const canvas = canvasRef.current;
    const ctx2d = canvas?.getContext('2d', { alpha: true }) ?? null;
    const { starSprites, dustSprites, cometSprite, nebulaCyan, nebulaViolet } = getIntroSprites();

    const state = {
      time: 0,
      starAlpha: 0,
      nebulaAlpha: 0,
      nebulaBoost: 0,
      orbitParticlesAlpha: 0,
      orbitBurst: 0,
      ringProgress: 0,
      ringScale: 0.54,
      ringAlpha: 0,
      ringRotation: -0.22,
      cometOpacity: 0,
      secondaryProgress: 0,
      depthScale: 1,
    };

    const stars = createStars(isMobile ? 34 : 62);
    const orbitDust = createOrbitDust(isMobile ? 14 : 24);

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    let ringGrad: CanvasGradient | null = null;

    const rebuildGradients = () => {
      if (!ctx2d) return;
      const minDim = Math.min(vw, vh);
      const r = isMobile ? Math.min(126, minDim * 0.36) : Math.min(172, minDim * 0.28);
      const g = ctx2d.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, '#39CFFF');
      g.addColorStop(0.46, '#EAF2FF');
      g.addColorStop(0.78, '#8057FF');
      g.addColorStop(1, '#39CFFF');
      ringGrad = g;
    };

    const resizeCanvas = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      if (!canvas || !ctx2d) return;
      canvas.width = Math.max(1, Math.floor(vw * dpr));
      canvas.height = Math.max(1, Math.floor(vh * dpr));
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildGradients();
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    const renderFrame = () => {
      if (!ctx2d) return;
      const cx = vw * 0.5;
      const cy = vh * 0.5;
      const minDim = Math.min(vw, vh);
      const baseRingR = isMobile ? Math.min(126, minDim * 0.36) : Math.min(172, minDim * 0.28);

      ctx2d.clearRect(0, 0, vw, vh);

      // 1. Soft emerging deep-navy & blue-violet nebula clouds
      const nebIntensity = Math.min(1, state.nebulaAlpha * (1 + state.nebulaBoost * 0.42));
      if (nebIntensity > 0.004) {
        const s1 = minDim * 1.24;
        const s2 = minDim * 1.14;
        ctx2d.globalAlpha = nebIntensity * 0.9;
        ctx2d.drawImage(nebulaCyan, cx - minDim * 0.16 - s1 * 0.5, cy - minDim * 0.08 - s1 * 0.5, s1, s1);
        ctx2d.globalAlpha = nebIntensity * 0.84;
        ctx2d.drawImage(nebulaViolet, cx + minDim * 0.18 - s2 * 0.5, cy + minDim * 0.07 - s2 * 0.5, s2, s2);
      }

      // 2. Parallax starfield (cached sprites)
      if (state.starAlpha > 0.004) {
        const t = state.time;
        const boost = 1 + state.orbitBurst * 0.22;
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const depthFactor = 1 + t * 0.052 * (1.2 - s.z);
          const sx = cx + s.x * vw * 0.52 * depthFactor * state.depthScale;
          const sy = cy + s.y * vh * 0.52 * depthFactor * state.depthScale;
          if (sx < -24 || sx > vw + 24 || sy < -24 || sy > vh + 24) continue;

          const twinkle = 0.74 + 0.26 * Math.sin(t * 2.9 + s.twinklePhase);
          const alpha = Math.min(1, s.alpha * state.starAlpha * twinkle * boost);
          const drawSize = s.size * (0.8 + (1 - s.z) * 0.55) * (s.z < 0.5 && !isMobile ? 8.2 : 5.4);

          ctx2d.globalAlpha = alpha;
          ctx2d.drawImage(starSprites[s.spriteIdx], sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
        }
      }

      // 3. Drifting luminous orbital dust particles
      if (state.orbitParticlesAlpha > 0.004) {
        const t = state.time;
        const boost = 1 + state.orbitBurst * 0.48;
        const scaleR = state.ringScale * state.depthScale;
        for (let i = 0; i < orbitDust.length; i++) {
          const p = orbitDust[i];
          const theta = p.angle + t * p.speed;
          const rx = (baseRingR + p.radiusOffset) * scaleR;
          const ry = (baseRingR * 0.96 + p.radiusOffset * 0.75) * scaleR;
          const px = cx + Math.cos(theta) * rx;
          const py = cy + Math.sin(theta) * ry;
          const shimmer = 0.68 + 0.32 * Math.sin(t * 4.4 + p.lifeOffset);
          const a = Math.min(1, p.alpha * state.orbitParticlesAlpha * shimmer * boost);
          const drawSize = p.size * 7.2;

          ctx2d.globalAlpha = a;
          ctx2d.drawImage(dustSprites[p.spriteIdx], px - drawSize * 0.5, py - drawSize * 0.5, drawSize, drawSize);
        }
      }

      // 4. Crisp animated orbital ring + aura + tilted ellipse + comet head (native canvas — zero SVG overhead)
      if (state.ringAlpha > 0.004 && state.ringProgress > 0.002 && ringGrad) {
        const startA = -Math.PI * 0.5;
        const endA = startA + state.ringProgress * Math.PI * 2;
        const effScale = state.ringScale * state.depthScale;

        ctx2d.save();
        ctx2d.translate(cx, cy);
        ctx2d.scale(effScale, effScale);
        ctx2d.rotate(state.ringRotation);
        ctx2d.lineCap = 'round';

        // Secondary tilted hairline ellipse (desktop depth accent)
        if (!isMobile && state.secondaryProgress > 0.01) {
          ctx2d.save();
          ctx2d.rotate(-0.38);
          ctx2d.globalAlpha = state.ringAlpha * 0.34;
          ctx2d.strokeStyle = '#C4B5FD';
          ctx2d.lineWidth = 0.95;
          ctx2d.beginPath();
          ctx2d.ellipse(
            0,
            0,
            baseRingR * 1.1,
            baseRingR * 0.49,
            0,
            0,
            Math.PI * 2 * state.secondaryProgress,
          );
          ctx2d.stroke();
          ctx2d.restore();
        }

        // Soft outer luminous halo stroke
        ctx2d.globalAlpha = state.ringAlpha * 0.24;
        ctx2d.strokeStyle = ringGrad;
        ctx2d.lineWidth = 5.4;
        ctx2d.beginPath();
        ctx2d.arc(0, 0, baseRingR, startA, endA);
        ctx2d.stroke();

        // Crisp primary ring stroke
        ctx2d.globalAlpha = state.ringAlpha * 0.96;
        ctx2d.strokeStyle = ringGrad;
        ctx2d.lineWidth = 1.45;
        ctx2d.beginPath();
        ctx2d.arc(0, 0, baseRingR, startA, endA);
        ctx2d.stroke();

        // Traveling luminous comet light head
        if (state.cometOpacity > 0.008) {
          const hx = Math.cos(endA) * baseRingR;
          const hy = Math.sin(endA) * baseRingR;
          const cSize = 36;
          ctx2d.globalAlpha = state.ringAlpha * state.cometOpacity;
          ctx2d.drawImage(cometSprite, hx - cSize * 0.5, hy - cSize * 0.5, cSize, cSize);
        }

        ctx2d.restore();
      }

      ctx2d.globalAlpha = 1;
    };

    const letters = letterRefs.current.filter((el): el is HTMLSpanElement => Boolean(el));

    // Lock all canvas + DOM animations to one single GSAP ticker loop
    gsap.ticker.add(renderFrame);

    const gsapCtx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
          notifyIntroDissolve();
          dismissIntro();
        },
      });

      // Continuous motion clock across full 2.50s
      tl.to(state, { time: INTRO_DURATION_S, duration: INTRO_DURATION_S, ease: 'none' }, 0);

      // ===== PHASE 1: 0.00s – 0.52s — Pop-up animated reveal opening =====
      if (bgLayerRef.current) {
        tl.fromTo(
          bgLayerRef.current,
          { scale: 0.88, opacity: 0.72 },
          { scale: 1.04, opacity: 1, duration: 0.56, ease: 'power3.out' },
          0.0,
        );
      }

      if (popCoreRef.current) {
        tl.fromTo(
          popCoreRef.current,
          { scale: 0.0, opacity: 0.0 },
          { scale: 1.18, opacity: 0.96, duration: 0.28, ease: 'back.out(2.1)' },
          0.0,
        );
        tl.to(
          popCoreRef.current,
          { scale: 2.35, opacity: 0, duration: 0.46, ease: 'power2.out' },
          0.24,
        );
      }

      if (shockRingRef.current) {
        tl.fromTo(
          shockRingRef.current,
          { scale: 0.14, opacity: 0.94 },
          { scale: 1.85, opacity: 0, duration: 0.62, ease: 'power3.out' },
          0.02,
        );
      }

      tl.to(state, { starAlpha: 1, duration: 0.38, ease: 'power2.out' }, 0.02);
      tl.to(state, { nebulaAlpha: 1, duration: 0.48, ease: 'power2.out' }, 0.04);

      if (streakRef.current) {
        tl.fromTo(
          streakRef.current,
          { scaleX: 0.08, opacity: 0.94 },
          { scaleX: 1.16, opacity: 0.9, duration: 0.38, ease: 'power3.out' },
          0.02,
        );
        tl.to(
          streakRef.current,
          { xPercent: 28, opacity: 0, duration: 0.24, ease: 'power1.out' },
          0.32,
        );
      }

      // ===== PHASE 2: Continuous orbital ring pop-up & trace (0.02s – 2.08s) =====
      tl.to(state, { orbitParticlesAlpha: 1, duration: 0.46, ease: 'power2.out' }, 0.06);
      tl.to(state, { ringAlpha: 1, ringScale: 1.0, ringRotation: -0.04, duration: 0.44, ease: 'back.out(1.45)' }, 0.02);
      tl.to(state, { ringScale: 1.08, ringRotation: 0, duration: 1.58, ease: 'none' }, 0.46);
      tl.to(state, { ringProgress: 1.0, duration: 2.04, ease: 'power1.inOut' }, 0.04);
      tl.to(state, { secondaryProgress: 1.0, duration: 1.92, ease: 'power1.inOut' }, 0.12);
      tl.to(state, { cometOpacity: 1, duration: 0.14, ease: 'power2.out' }, 0.04);
      tl.to(state, { cometOpacity: 0, duration: 0.24, ease: 'power2.out' }, 1.84);

      if (bloomRef.current) {
        tl.fromTo(
          bloomRef.current,
          { scale: 0.36, opacity: 0 },
          { scale: 1.0, opacity: 0.88, duration: 0.65, ease: 'back.out(1.4)' },
          0.10,
        );
        tl.to(bloomRef.current, { opacity: 0.56, scale: 1.12, duration: 1.24, ease: 'sine.inOut' }, 0.80);
      }

      // ===== PHASE 3: 0.86s – 1.84s — Clean GPU-only ORBITAL logo reveal =====
      if (emblemRef.current) {
        tl.fromTo(
          emblemRef.current,
          { scale: 0.25, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.38, ease: 'back.out(1.75)' },
          0.86,
        );
      }

      tl.fromTo(
        letters,
        { opacity: 0, y: 12, scale: 0.92 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.48,
          stagger: 0.048,
          ease: 'power3.out',
        },
        0.90,
      );

      if (logoWrapRef.current) {
        tl.fromTo(
          logoWrapRef.current,
          { scale: 1.06 },
          { scale: 1.0, duration: 1.14, ease: 'power2.out' },
          0.90,
        );
      }

      if (sheenRef.current) {
        tl.fromTo(
          sheenRef.current,
          { xPercent: -140, opacity: 0 },
          { xPercent: 145, opacity: 0.82, duration: 0.78, ease: 'power2.inOut' },
          1.14,
        );
        tl.to(sheenRef.current, { opacity: 0, duration: 0.16, ease: 'power1.out' }, 1.78);
      }

      if (subtitleRef.current) {
        tl.fromTo(
          subtitleRef.current,
          { opacity: 0, y: 9 },
          { opacity: 1, y: 0, duration: 0.50, ease: 'power2.out' },
          1.22,
        );
      }

      // Subtle luminosity swell leading directly into the dissolve
      tl.to(state, { orbitBurst: 0.9, nebulaBoost: 0.62, duration: 0.42, ease: 'sine.out' }, 1.62);
      tl.to(state, { orbitBurst: 0.25, duration: 0.40, ease: 'sine.in' }, 2.04);

      // Wake live 3D WebGL rendering cleanly as the dissolve glides open
      tl.call(
        () => {
          notifyIntroDissolve();
          if (rootRef.current) rootRef.current.style.pointerEvents = 'none';
        },
        undefined,
        2.06,
      );

      // ===== PHASE 4: 2.04s – 2.50s — Seamless single-motion dissolve into live 3D hero =====
      if (bgLayerRef.current) {
        tl.to(bgLayerRef.current, { opacity: 0, duration: 0.46, ease: 'power2.inOut' }, 2.04);
      }
      tl.to(
        state,
        {
          depthScale: 1.15,
          starAlpha: 0,
          nebulaAlpha: 0,
          orbitParticlesAlpha: 0,
          ringAlpha: 0,
          duration: 0.44,
          ease: 'power2.inOut',
        },
        2.04,
      );
      if (bloomRef.current) {
        tl.to(bloomRef.current, { scale: 1.44, opacity: 0, duration: 0.46, ease: 'power2.inOut' }, 2.04);
      }
      if (logoWrapRef.current) {
        tl.to(logoWrapRef.current, { scale: 1.07, opacity: 0, duration: 0.44, ease: 'power2.inOut' }, 2.04);
      }
      if (subtitleRef.current) {
        tl.to(subtitleRef.current, { y: -5, opacity: 0, duration: 0.36, ease: 'power2.in' }, 2.04);
      }
      if (emblemRef.current) {
        tl.to(emblemRef.current, { scale: 0.7, opacity: 0, duration: 0.32, ease: 'power2.in' }, 2.04);
      }
      // Guarantee exact total timeline duration = 2.500s
      tl.to(root, { opacity: 0, duration: 0.46, ease: 'power1.inOut' }, 2.04);
    }, root);

    // Paint frame 0 immediately so the pop-up starts on the very first frame
    renderFrame();

    return () => {
      gsap.ticker.remove(renderFrame);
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
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none pointer-events-auto will-change-[opacity]"
    >
      {/* Deep-space backdrop that pops open and dissolves seamlessly into the live 3D canvas */}
      <div
        ref={bgLayerRef}
        className="absolute inset-0 will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse 70% 60% at 50% 50%, #09132B 0%, #050816 54%, #03040B 100%)',
        }}
      />

      {/* Single lightweight 2D canvas for nebula, stars, dust, orbital ring, ellipse & comet */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* Expanding pop-up shockwave aperture ring revealing the scene outward (pure GPU transform/opacity) */}
      <div
        ref={shockRingRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[240px] w-[240px] sm:h-[360px] sm:w-[360px] rounded-full opacity-0 will-change-transform"
        style={{
          border: '1.5px solid rgba(114, 224, 255, 0.82)',
          background:
            'radial-gradient(circle, transparent 62%, rgba(57, 207, 255, 0.16) 72%, rgba(128, 87, 255, 0.14) 78%, transparent 86%)',
        }}
      />

      {/* Luminous center core burst that springs/pops open on frame 0 */}
      <div
        ref={popCoreRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[96px] w-[96px] sm:h-[132px] sm:w-[132px] rounded-full opacity-0 will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.96) 0%, rgba(110,225,255,0.72) 26%, rgba(128,87,255,0.28) 54%, transparent 76%)',
        }}
      />

      {/* Thin horizontal cyan light streak bursting outward from center */}
      <div
        ref={streakRef}
        className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] opacity-0 origin-center will-change-transform"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(57,207,255,0.28) 22%, rgba(234,242,255,0.96) 50%, rgba(128,87,255,0.38) 78%, transparent 100%)',
          boxShadow: '0 0 24px rgba(57,207,255,0.72), 0 0 8px rgba(234,242,255,0.85)',
        }}
      />

      {/* Soft volumetric energy bloom behind logo center */}
      <div
        ref={bloomRef}
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[300px] w-[300px] sm:h-[420px] sm:w-[420px] rounded-full opacity-0 will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(57,207,255,0.28) 0%, rgba(128,87,255,0.16) 36%, rgba(16,43,85,0.08) 64%, transparent 78%)',
        }}
      />

      {/* Centered ORBITAL Brand Wordmark + Signature Emblem + Subtitle */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 max-w-full">
        <div
          ref={emblemRef}
          className="mb-3 sm:mb-3.5 h-2 w-2 rounded-full opacity-0 will-change-transform"
          style={{
            background: 'linear-gradient(135deg, #39CFFF, #8057FF 58%, #EC4899)',
            boxShadow: '0 0 14px rgba(57, 207, 255, 0.85), 0 0 28px rgba(128, 87, 255, 0.45)',
          }}
          aria-hidden="true"
        />

        {/* Clean GPU-only staggered metallic-white wordmark (no heavy background-clip:text layers) */}
        <div
          ref={logoWrapRef}
          className="relative inline-flex items-center justify-center overflow-hidden font-light text-[#F2F7FF] leading-none tracking-[0.26em] pl-[0.26em] sm:tracking-[0.36em] sm:pl-[0.36em] will-change-transform"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(2.25rem, 10vw, 4.9rem)',
          }}
        >
          {LETTERS.map((ch, idx) => (
            <span
              key={ch + idx}
              ref={(el) => {
                letterRefs.current[idx] = el;
              }}
              className="inline-block opacity-0"
            >
              {ch}
            </span>
          ))}

          {/* Thin metallic light sweep travelling left → right */}
          <span
            ref={sheenRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[42%] opacity-0 will-change-transform"
            style={{
              background:
                'linear-gradient(108deg, transparent 0%, rgba(57,207,255,0.0) 18%, rgba(234,242,255,0.42) 48%, rgba(57,207,255,0.22) 64%, transparent 88%)',
            }}
          />
        </div>

        <p
          ref={subtitleRef}
          className="mt-3 sm:mt-4 text-[10px] sm:text-xs font-medium uppercase text-[#C4B5FD]/90 opacity-0 tracking-[0.34em] pl-[0.34em] will-change-transform"
          style={{
            fontFamily: 'var(--font-mono)',
          }}
        >
          BEYOND THE KNOWN
        </p>
      </div>
    </div>
  );
}


