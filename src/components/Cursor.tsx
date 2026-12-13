import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useFinePointer, useReducedMotion } from '../hooks/useMedia';
import { lerp } from '../lib/utils';

/**
 * Refined cursor: a small precise dot plus a thin ring that follows with slight inertia.
 * The ring is gently pulled toward links and buttons (magnetic), and changes character by context:
 * link, button, project card, robot and drawing surface (data-cursor-state), with an optional short label (data-cursor-label).
 * Off on touch devices and with reduced motion, where the native cursor is used.
 */
export function Cursor() {
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const enabled = fine && !reduced;

  useEffect(() => {
    const c = ring.current, d = dot.current, l = label.current;
    if (!enabled || !c || !d || !l) return;
    let cx = 0, cy = 0, tx = 0, ty = 0, on = false, raf = 0;
    let mag: Element | null = null;
    const STATES = ['s-link', 's-button', 's-card', 's-robot', 's-draw', 's-text'];
    const move = (e: PointerEvent) => {
      tx = e.clientX; ty = e.clientY;
      if (!on) { on = true; c.classList.add('is-on'); d.style.opacity = '1'; cx = tx; cy = ty; }
      d.style.transform = `translate(${tx}px,${ty}px)`;
    };
    const out = () => { on = false; c.classList.remove('is-on'); d.style.opacity = '0'; };
    const over = (e: PointerEvent) => {
      const el = e.target as Element | null;
      const t = el?.closest?.('a,button,input,textarea,[data-cursor-label],[data-cursor-state]') ?? null;
      const text = t?.closest('[data-cursor-label]')?.getAttribute('data-cursor-label') ?? '';
      let state = t?.closest('[data-cursor-state]')?.getAttribute('data-cursor-state') ?? '';
      if (!state && t) {
        state = t.matches('input,textarea') ? 'text' : t.closest('.btn,.mini,.cf-link,.menu-btn,.tg') ? 'button' : 'link';
      }
      STATES.forEach((x) => c.classList.remove(x));
      if (state) c.classList.add(`s-${state}`);
      c.classList.toggle('has-label', !!text);
      l.textContent = text;
      d.style.scale = text || state === 'button' || state === 'card' ? '0' : '1';
      // magnetic pull only toward small controls, never toward big surfaces like cards or the drawing canvas
      mag = state === 'link' || state === 'button' ? t : null;
    };
    const down = () => c.classList.add('is-down');
    const up = () => c.classList.remove('is-down');
    const loop = () => {
      let gx = tx, gy = ty;
      if (mag && mag.isConnected) {
        const r = mag.getBoundingClientRect();
        if (tx >= r.left - 8 && tx <= r.right + 8 && ty >= r.top - 8 && ty <= r.bottom + 8) {
          gx = tx + (r.left + r.width / 2 - tx) * 0.28; gy = ty + (r.top + r.height / 2 - ty) * 0.28;
        }
      }
      cx = lerp(cx, gx, 0.2); cy = lerp(cy, gy, 0.2); c.style.transform = `translate(${cx}px,${cy}px)`; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    document.documentElement.addEventListener('mouseleave', out);
    document.addEventListener('pointerover', over);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      document.documentElement.removeEventListener('mouseleave', out);
      document.removeEventListener('pointerover', over);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add('has-cursor');
    return () => document.documentElement.classList.remove('has-cursor');
  }, [enabled]);

  if (!enabled) return null;
  return createPortal(
    <>
      <div ref={ring} className="cursor" aria-hidden="true"><span ref={label} className="cursor-label" /></div>
      <div ref={dot} className="cursor-dot" aria-hidden="true" />
    </>,
    document.body,
  );
}
