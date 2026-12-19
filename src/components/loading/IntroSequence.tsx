import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useOrbitalStore } from '@/src/store/useOrbitalStore';

export function IntroSequence() {
  const introVisible = useOrbitalStore((s) => s.introVisible);
  const sceneReady = useOrbitalStore((s) => s.sceneReady);
  const dismissIntro = useOrbitalStore((s) => s.dismissIntro);

  const [progress, setProgress] = useState(12);
  const [phase, setPhase] = useState<'loading' | 'reveal' | 'done'>('loading');

  useEffect(() => {
    if (!introVisible) return;
    setProgress(12);
    setPhase('loading');

    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        const step = sceneReady ? 18 : 7;
        return Math.min(100, prev + step);
      });
    }, 90);

    return () => window.clearInterval(interval);
  }, [introVisible, sceneReady]);

  useEffect(() => {
    if (!introVisible) return;
    if (progress >= 100 && phase === 'loading') {
      const t1 = window.setTimeout(() => setPhase('reveal'), 220);
      const t2 = window.setTimeout(() => {
        setPhase('done');
        dismissIntro();
      }, 1550);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, [progress, phase, introVisible, dismissIntro]);

  return (
    <AnimatePresence>
      {introVisible && (
        <motion.div
          key="orbital-intro"
          initial={{ opacity: 1 }}
          animate={{ opacity: phase === 'reveal' ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6"
          style={{
            background:
              phase === 'reveal'
                ? 'radial-gradient(circle at 50% 50%, rgba(3,4,10,0.08) 0%, rgba(3,4,10,0.72) 100%)'
                : 'radial-gradient(circle at 50% 48%, rgba(23,59,117,0.22) 0%, rgba(3,4,10,0.96) 62%, #03040A 100%)',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center text-center"
          >
            <h1
              className="text-4xl sm:text-5xl md:text-6xl font-light tracking-[0.34em] text-[#EAF3FF] pl-[0.34em]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              ORBITAL
            </h1>
            <p className="mt-3 text-xs sm:text-sm tracking-[0.26em] text-[#EAF3FF]/60 pl-[0.26em]">
              Beyond the Known
            </p>

            {/* Minimal precision progress bar */}
            <div className="mt-10 w-52 sm:w-64">
              <div className="h-[1px] w-full bg-[#EAF3FF]/15 overflow-hidden">
                <motion.div
                  className="h-full bg-[#55C7FF]"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#EAF3FF]/45 font-mono tabular-nums">
                <span>{progress < 100 ? 'Preparing starfield' : 'Entering orbit'}</span>
                <span>{progress}%</span>
              </div>
            </div>
          </motion.div>

          <button
            type="button"
            onClick={dismissIntro}
            className="mt-14 px-5 py-2 text-xs font-medium tracking-[0.12em] text-[#EAF3FF]/70 hover:text-[#EAF3FF] border border-[#EAF3FF]/18 hover:border-[#55C7FF]/55 transition-colors cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'rgba(8, 13, 32, 0.65)' }}
          >
            Skip Intro
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
