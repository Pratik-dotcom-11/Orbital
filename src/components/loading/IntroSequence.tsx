import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';

export function IntroSequence() {
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const sceneReady = useOrbitalStore((s) => s.sceneReady);
  const dismissIntro = useOrbitalStore((s) => s.dismissIntro);

  const [progress, setProgress] = useState(14);
  const [fading, setFading] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    if (!introVisible) {
      clearTimers();
      return;
    }

    setProgress(14);
    setFading(false);

    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        const step = useOrbitalStore.getState().sceneReady ? 22 : 12;
        return Math.min(100, prev + step);
      });
    }, 65);

    // Hard safety cap so the intro overlay can never trap pointer input
    const hardCap = window.setTimeout(() => {
      setFading(true);
      const done = window.setTimeout(() => dismissIntro(), 520);
      timersRef.current.push(done);
    }, 2800);
    timersRef.current.push(hardCap);

    return () => {
      window.clearInterval(interval);
      clearTimers();
    };
  }, [introVisible, dismissIntro]);

  useEffect(() => {
    if (!introVisible || progress < 100 || fading) return;

    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, 120);

    const doneTimer = window.setTimeout(() => {
      dismissIntro();
    }, 760);

    timersRef.current.push(fadeTimer, doneTimer);
  }, [introVisible, progress, fading, dismissIntro]);

  // Also kick progress immediately when the scene reports ready
  useEffect(() => {
    if (introVisible && sceneReady && progress < 100) {
      setProgress((p) => Math.max(p, 82));
    }
  }, [introVisible, sceneReady, progress]);

  return (
    <AnimatePresence>
      {introVisible && (
        <motion.div
          key="orbital-intro"
          initial={{ opacity: 1 }}
          animate={{ opacity: fading ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 ${
            fading ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
          style={{
            background: fading
              ? 'radial-gradient(circle at 50% 50%, rgba(3,4,11,0.06) 0%, rgba(3,4,11,0.68) 100%)'
              : 'radial-gradient(ellipse 65% 55% at 24% 30%, rgba(16,43,85,0.46) 0%, transparent 62%), radial-gradient(ellipse 52% 48% at 76% 32%, rgba(128,87,255,0.28) 0%, transparent 58%), radial-gradient(ellipse 48% 42% at 62% 76%, rgba(236,72,153,0.18) 0%, transparent 58%), radial-gradient(ellipse 42% 38% at 34% 72%, rgba(255,179,71,0.10) 0%, transparent 56%), #03040B',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center text-center"
          >
            <h1
              className="text-4xl sm:text-5xl md:text-6xl font-light tracking-[0.34em] text-[#EAF2FF] pl-[0.34em]"
              style={{
                fontFamily: 'var(--font-display)',
                textShadow: '0 0 36px rgba(57, 207, 255, 0.28)',
              }}
            >
              ORBITAL
            </h1>
            <p className="mt-3 text-xs sm:text-sm tracking-[0.26em] text-[#C4B5FD]/82 pl-[0.26em]">
              Beyond the Known
            </p>

            <div className="mt-10 w-52 sm:w-64">
              <div className="h-[2px] w-full bg-[#EAF2FF]/14 overflow-hidden">
                <div
                  className="h-full transition-[width] duration-150 ease-out"
                  style={{
                    width: `${progress}%`,
                    background: 'linear-gradient(90deg, #39CFFF 0%, #8057FF 55%, #EC4899 100%)',
                    boxShadow: '0 0 12px rgba(57, 207, 255, 0.55)',
                  }}
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#EAF2FF]/58 font-mono tabular-nums">
                <span>{progress < 100 ? 'Preparing starfield' : 'Entering orbit'}</span>
                <span className="text-[#39CFFF]">{progress}%</span>
              </div>
            </div>
          </motion.div>

          <button
            type="button"
            onClick={() => {
              clearTimers();
              dismissIntro();
            }}
            className="mt-14 px-5 py-2 text-xs font-medium tracking-[0.12em] text-[#EAF2FF]/86 hover:text-[#39CFFF] orbital-btn cursor-pointer whitespace-nowrap"
          >
            Skip Intro
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
