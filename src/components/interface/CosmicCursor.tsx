import { useEffect, useRef, useState } from 'react';
import { getCursorState, subscribeHomeHover } from '@/src/utils/homeScrollState';

/**
 * Custom desktop-only cosmic cursor with smoothly damped outer ring, glowing cyan center dot,
 * interactive button expansion, and contextual exploration label when hovering 3D objects.
 * Automatically disabled on touch devices and when prefers-reduced-motion is enabled.
 */
export function CosmicCursor() {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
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
    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let domHover = false;
    let rafId = 0;
    let lastLabel: string | null = null;
    let lastExpanded = false;

    const applyState = () => {
      const { label, interactive } = getCursorState();
      const expanded = domHover || interactive;

      if (dotRef.current) {
        dotRef.current.style.opacity = visible ? '1' : '0';
      }
      if (ringRef.current) {
        ringRef.current.style.opacity = visible ? '1' : '0';
        if (expanded !== lastExpanded) {
          lastExpanded = expanded;
          ringRef.current.style.width = expanded ? '46px' : '30px';
          ringRef.current.style.height = expanded ? '46px' : '30px';
          ringRef.current.style.borderColor = expanded
            ? 'rgba(57, 207, 255, 0.85)'
            : 'rgba(136, 200, 255, 0.44)';
          ringRef.current.style.backgroundColor = expanded
            ? 'rgba(57, 207, 255, 0.08)'
            : 'transparent';
        }
      }
      if (labelRef.current && label !== lastLabel) {
        lastLabel = label;
        if (label) {
          labelRef.current.textContent = label;
          labelRef.current.style.opacity = '1';
        } else {
          labelRef.current.style.opacity = '0';
        }
      }
    };

    const tick = () => {
      ringX += (targetX - ringX) * 0.16;
      ringY += (targetY - ringY) * 0.16;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      }
      if (labelRef.current) {
        labelRef.current.style.transform = `translate3d(${ringX + 26}px, ${ringY + 18}px, 0)`;
      }
      applyState();
      rafId = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        ringX = targetX;
        ringY = targetY;
        visible = true;
      }
      const target = e.target as HTMLElement | null;
      domHover = Boolean(
        target?.closest('button, a, input, select, [role="button"], [role="slider"], [data-cursor="interactive"]'),
      );
    };

    const onLeave = () => {
      visible = false;
    };

    const unsubHover = subscribeHomeHover(() => applyState());
    document.body.classList.add('orbital-custom-cursor');
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      unsubHover();
      document.body.classList.remove('orbital-custom-cursor');
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden="true">
      <div
        ref={ringRef}
        className="fixed left-0 top-0 rounded-full border transition-[width,height,border-color,background-color,opacity] duration-150 ease-out"
        style={{
          width: '30px',
          height: '30px',
          opacity: 0,
          borderColor: 'rgba(136, 200, 255, 0.44)',
          boxShadow: '0 0 18px rgba(57, 207, 255, 0.16)',
        }}
      />
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-[5px] w-[5px] rounded-full bg-[#39CFFF] transition-opacity duration-150"
        style={{
          opacity: 0,
          boxShadow: '0 0 10px rgba(57, 207, 255, 0.9), 0 0 20px rgba(128, 87, 255, 0.45)',
        }}
      />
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
