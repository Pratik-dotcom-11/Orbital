import { type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

interface MobileSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  accentColor?: string;
  maxHeightClass?: string;
  children: ReactNode;
}

/**
 * Reusable mobile-only bottom sheet (`lg:hidden`).
 * Guarantees at most one clean, dismissible drawer is open at a time on phones/tablets,
 * with zero CSS backdrop-filter over WebGL and proper safe-area bottom spacing.
 */
export function MobileSheet({
  open,
  onClose,
  title,
  subtitle,
  accentColor = '#39CFFF',
  maxHeightClass = 'max-h-[68dvh]',
  children,
}: MobileSheetProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="lg:hidden fixed inset-0 z-40 pointer-events-none" role="dialog" aria-modal="true" aria-label={title}>
          {/* Tap-outside dimmer */}
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="fixed inset-0 pointer-events-auto cursor-pointer"
            style={{ backgroundColor: 'rgba(2, 3, 11, 0.56)' }}
          />

          {/* Slide-up bottom sheet */}
          <motion.section
            initial={{ y: '100%', opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.6 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            data-nebula-ui="true"
            className={`fixed inset-x-0 bottom-0 flex flex-col pointer-events-auto orbital-panel rounded-t-2xl border-x-0 border-b-0 overflow-hidden shadow-[0_-18px_50px_rgba(2,3,12,0.82)] ${maxHeightClass}`}
            style={{ borderTopColor: `${accentColor}66` }}
          >
            {/* Accent bar & drag handle */}
            <div
              className="h-[2px] w-full shrink-0"
              style={{
                background: `linear-gradient(90deg, ${accentColor} 0%, #8057FF 58%, #EC4899 100%)`,
              }}
            />
            <div className="flex justify-center pt-2 pb-1 shrink-0" aria-hidden="true">
              <span className="h-1 w-9 rounded-full bg-[#EAF2FF]/22" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-4 pb-3 border-b border-[#EAF2FF]/10 shrink-0">
              <div className="min-w-0">
                {subtitle && (
                  <div
                    className="text-[9px] font-mono uppercase tracking-[0.12em] truncate"
                    style={{ color: accentColor }}
                  >
                    {subtitle}
                  </div>
                )}
                <h2
                  className="text-[17px] font-medium tracking-[0.02em] text-[#EAF2FF] truncate leading-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EAF2FF]/14 bg-[#EAF2FF]/5 text-[#EAF2FF]/75 active:bg-[#39CFFF]/16 active:text-[#39CFFF] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 min-h-0 overflow-y-auto orbital-scroll px-4 pt-3.5 pb-[max(1.1rem,env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}
