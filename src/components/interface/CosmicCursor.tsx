import { useEffect, useRef, useState } from 'react';
import { getCursorState, subscribeHomeHover } from '@/src/utils/homeScrollState';

/**
 * Desktop-only contextual cursor label when hovering interactive 3D objects.
 * Uses the native OS mouse cursor directly with no dot or surrounding ring.
 * Automatically disabled on touch devices and when prefers-reduced-motion is enabled.
 */
export function CosmicCursor() {
  const [enabled, setEnabled] = useState(false);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mqFine = window.matchMedia('(pointer: fine) and (hover: hover)');
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setEnabled(mqFine.matches && !mqReduce.matches);
    sync();
    mqFine.addEventListener?.('change', sync);
    mqReduce.addEventListener?.('change', sync);
    return () => {
      mqFine.removeEventListener?.('change', sync);
      mqReduce.removeEventListener?.('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let visible = false;
    let lastLabel: string | null = null;

    const applyLabel = () => {
      if (!labelRef.current) return;
      const { label } = getCursorState();
      const next = visible ? label : null;
      if (next !== lastLabel) {
        lastLabel = next;
        if (next) {
          labelRef.current.textContent = next;
          labelRef.current.style.opacity = '1';
        } else {
          labelRef.current.style.opacity = '0';
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      visible = true;
      if (labelRef.current) {
        labelRef.current.style.transform = `translate3d(${e.clientX + 18}px, ${e.clientY + 14}px, 0)`;
      }
      applyLabel();
    };

    const onLeave = () => {
      visible = false;
      applyLabel();
    };

    const unsubHover = subscribeHomeHover(applyLabel);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      unsubHover();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
      <span
        ref={labelRef}
        className="fixed left-0 top-0 text-[10px] font-mono uppercase tracking-[0.14em] text-[#39CFFF] whitespace-nowrap transition-opacity duration-150"
        style={{
          opacity: 0,
          textShadow: '0 2px 10px rgba(3, 4, 11, 0.95)',
        }}
      />
    </div>
  );
}
